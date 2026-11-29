const assert = require('node:assert/strict');
const { after, test } = require('node:test');
const nodemailer = require('nodemailer');
const { sendVerificationEmail } = require('../src/services/emailService');

const originalCreateTransport = nodemailer.createTransport;
const originalConsoleError = console.error;
const envKeys = ['EMAIL_FROM', 'SMTP_HOST', 'SMTP_PORT', 'SMTP_SECURE', 'SMTP_USER', 'SMTP_PASS'];
const originalEnv = Object.fromEntries(envKeys.map((key) => [key, process.env[key]]));

function setSmtpEnv(overrides = {}) {
  Object.assign(process.env, {
    EMAIL_FROM: 'Green House <greenhouse@example.com>',
    SMTP_HOST: 'smtp.gmail.com',
    SMTP_PORT: '587',
    SMTP_SECURE: 'false',
    SMTP_USER: 'greenhouse@example.com',
    SMTP_PASS: 'abcdefghijklmnop',
    ...overrides,
  });
}

after(() => {
  nodemailer.createTransport = originalCreateTransport;
  console.error = originalConsoleError;
  for (const key of envKeys) {
    if (originalEnv[key] === undefined) delete process.env[key];
    else process.env[key] = originalEnv[key];
  }
});

test('verification email uses the configured SMTP host, credentials, and sender', async () => {
  setSmtpEnv({ SMTP_PASS: 'abcd efgh ijkl mnop' });

  let transportOptions;
  let message;
  let verified = false;
  nodemailer.createTransport = (options) => {
    transportOptions = options;
    return {
      verify: async () => {
        verified = true;
        return true;
      },
      sendMail: async (outgoingMessage) => {
        message = outgoingMessage;
        return { accepted: ['recipient@example.com'] };
      },
    };
  };

  await sendVerificationEmail({
    email: 'recipient@example.com',
    fullName: 'Test User',
    otp: '012345',
  });

  assert.deepEqual(transportOptions, {
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    connectionTimeout: 15000,
    greetingTimeout: 10000,
    socketTimeout: 30000,
    auth: { user: 'greenhouse@example.com', pass: 'abcdefghijklmnop' },
  });
  assert.equal(verified, true);
  assert.equal(message.from, 'Green House <greenhouse@example.com>');
  assert.equal(message.to, 'recipient@example.com');
  assert.match(message.text, /012345/);
});

test('rejects invalid Gmail SMTP host, port, secure mode, and app-password format', async () => {
  const invalidSettings = [
    { SMTP_HOST: 'smtp.example.com', message: /SMTP_HOST must be smtp.gmail.com/ },
    { SMTP_PORT: '465', message: /SMTP_PORT must be 587/ },
    { SMTP_SECURE: 'true', message: /SMTP_SECURE must be false/ },
    { SMTP_PASS: 'regular-gmail-password', message: /16-character Google App Password/ },
  ];

  const previousConsoleError = console.error;
  console.error = () => {};
  try {
    for (const { message, ...overrides } of invalidSettings) {
      setSmtpEnv(overrides);
      let transporterCreated = false;
      nodemailer.createTransport = () => {
        transporterCreated = true;
        throw new Error('Transport should not be created for invalid settings.');
      };

      await assert.rejects(
        sendVerificationEmail({ email: 'recipient@example.com', fullName: 'Test User', otp: '012345' }),
        message
      );
      assert.equal(transporterCreated, false);
    }
  } finally {
    console.error = previousConsoleError;
  }
});

test('SMTP failures log only sanitized diagnostics and remain errors', async () => {
  setSmtpEnv();
  let logArguments;
  console.error = (...args) => {
    logArguments = args;
  };
  let sendMailCalled = false;
  nodemailer.createTransport = () => ({
    verify: async () => {
      const error = new Error('do not log this message');
      error.code = 'ETIMEDOUT';
      error.command = 'CONN';
      throw error;
    },
    sendMail: async () => {
      sendMailCalled = true;
      return { accepted: ['recipient@example.com'] };
    },
  });

  await assert.rejects(
    sendVerificationEmail({ email: 'recipient@example.com', fullName: 'Test User', otp: '012345' }),
    /do not log this message/
  );
  assert.equal(sendMailCalled, false);
  assert.deepEqual(logArguments, [
    'Verification email delivery failed.',
    { code: 'ETIMEDOUT', command: 'CONN', responseCode: null },
  ]);
});

test('socket failures log safe nested connection causes without the raw error message', async () => {
  setSmtpEnv();
  let logArguments;
  console.error = (...args) => {
    logArguments = args;
  };
  nodemailer.createTransport = () => ({
    verify: async () => {
      const cause = new Error('do not log the socket message');
      cause.code = 'ECONNREFUSED';
      cause.syscall = 'connect';
      cause.address = '127.0.0.1';
      cause.port = 587;
      const error = new AggregateError([cause], 'do not log the aggregate message');
      error.code = 'ESOCKET';
      error.command = 'CONN';
      throw error;
    },
    sendMail: async () => ({ accepted: ['recipient@example.com'] }),
  });

  await assert.rejects(
    sendVerificationEmail({ email: 'recipient@example.com', fullName: 'Test User', otp: '012345' }),
    /do not log the aggregate message/
  );
  assert.deepEqual(logArguments, [
    'Verification email delivery failed.',
    {
      code: 'ESOCKET',
      command: 'CONN',
      responseCode: null,
      causes: [{
        code: 'ECONNREFUSED',
        syscall: 'connect',
        address: '127.0.0.1',
        port: 587,
      }],
    },
  ]);
});

test('does not report success when Gmail SMTP accepts no recipient', async () => {
  setSmtpEnv();
  nodemailer.createTransport = () => ({
    verify: async () => true,
    sendMail: async () => ({ accepted: [], rejected: ['recipient@example.com'] }),
  });

  await assert.rejects(
    sendVerificationEmail({ email: 'recipient@example.com', fullName: 'Test User', otp: '012345' }),
    /did not accept the verification email recipient/
  );
});

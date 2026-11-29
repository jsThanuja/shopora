const assert = require('node:assert/strict');
const { after, test } = require('node:test');
const nodemailer = require('nodemailer');
const { sendVerificationEmail } = require('../src/services/emailService');

const originalCreateTransport = nodemailer.createTransport;
const envKeys = ['EMAIL_FROM', 'SMTP_HOST', 'SMTP_PORT', 'SMTP_SECURE', 'SMTP_USER', 'SMTP_PASS'];
const originalEnv = Object.fromEntries(envKeys.map((key) => [key, process.env[key]]));

after(() => {
  nodemailer.createTransport = originalCreateTransport;
  for (const key of envKeys) {
    if (originalEnv[key] === undefined) delete process.env[key];
    else process.env[key] = originalEnv[key];
  }
});

test('verification email uses the configured SMTP host, credentials, and sender', async () => {
  Object.assign(process.env, {
    EMAIL_FROM: 'Green House <greenhouse@example.com>',
    SMTP_HOST: 'smtp.gmail.com',
    SMTP_PORT: '587',
    SMTP_SECURE: 'false',
    SMTP_USER: 'greenhouse@example.com',
    SMTP_PASS: 'test-password',
  });

  let transportOptions;
  let message;
  nodemailer.createTransport = (options) => {
    transportOptions = options;
    return {
      sendMail: async (outgoingMessage) => {
        message = outgoingMessage;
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
    auth: { user: 'greenhouse@example.com', pass: 'test-password' },
  });
  assert.equal(message.from, 'Green House <greenhouse@example.com>');
  assert.equal(message.to, 'recipient@example.com');
  assert.match(message.text, /012345/);
});

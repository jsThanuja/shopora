const assert = require('node:assert/strict');
const { after, beforeEach, test } = require('node:test');
const User = require('../src/models/User');
const emailService = require('../src/services/emailService');
const authController = require('../src/controllers/authController');

const originalFindOne = User.findOne;
const originalCreate = User.create;
const originalSendVerificationEmail = emailService.sendVerificationEmail;
const originalJwtSecret = process.env.JWT_SECRET;
const users = [];
const sentEmails = [];

function makeUser(data) {
  return {
    ...data,
    _id: `test-user-${users.length + 1}`,
    async save() {
      return this;
    },
    async deleteOne() {
      const index = users.indexOf(this);
      if (index >= 0) users.splice(index, 1);
    },
    async comparePassword(password) {
      return password === this.password;
    },
  };
}

function makeQuery(user) {
  return {
    select: async () => user,
    then: (resolve, reject) => Promise.resolve(user).then(resolve, reject),
  };
}

function makeResponse() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

async function callController(handler, body) {
  const response = makeResponse();
  await handler({ body }, response, (error) => {
    throw error;
  });
  return response;
}

async function registerTestAccount() {
  const response = await callController(authController.register, {
    fullName: 'Test User',
    email: 'test@example.com',
    phone: '+1 555 123 4567',
    password: 'StrongPass1',
    confirmPassword: 'StrongPass1',
  });
  assert.equal(response.statusCode, 201);
  return users[0];
}

beforeEach(() => {
  users.length = 0;
  sentEmails.length = 0;
  process.env.JWT_SECRET = 'test-secret-for-email-verification';
  User.findOne = (filter) => makeQuery(users.find((user) => user.email === filter.email) || null);
  User.create = async (data) => {
    const user = makeUser(data);
    users.push(user);
    return user;
  };
  emailService.sendVerificationEmail = async (message) => {
    sentEmails.push(message);
  };
});

after(() => {
  User.findOne = originalFindOne;
  User.create = originalCreate;
  emailService.sendVerificationEmail = originalSendVerificationEmail;
  if (originalJwtSecret === undefined) delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET = originalJwtSecret;
});

test('registration sends a six-digit OTP and stores only its expiring hash', async () => {
  const startedAt = Date.now();
  await registerTestAccount();

  assert.match(sentEmails[0].otp, /^\d{6}$/);
  assert.notEqual(users[0].emailVerificationOtpHash, sentEmails[0].otp);
  assert.match(users[0].emailVerificationOtpHash, /^[a-f0-9]{64}$/);
  assert.equal(users[0].emailVerified, false);
  assert.ok(users[0].emailVerificationOtpExpiresAt.getTime() >= startedAt + 5 * 60 * 1000 - 1000);
});

test('an unverified account cannot log in, then can after verifying its OTP', async () => {
  const user = await registerTestAccount();
  const loginBody = { email: user.email, password: user.password };

  const blockedLogin = await callController(authController.login, loginBody);
  assert.equal(blockedLogin.statusCode, 403);

  const wrongCode = await callController(authController.verifyEmail, { email: user.email, otp: '000000' });
  assert.equal(wrongCode.statusCode, 400);

  const verified = await callController(authController.verifyEmail, { email: user.email, otp: sentEmails[0].otp });
  assert.equal(verified.statusCode, 200);
  assert.equal(verified.body.message, 'Email Verified Successfully!');
  assert.equal(user.emailVerified, true);
  assert.equal(user.emailVerificationOtpHash, undefined);

  const allowedLogin = await callController(authController.login, loginBody);
  assert.equal(allowedLogin.statusCode, 200);
  assert.ok(allowedLogin.body.token);
});

test('expired codes are rejected and resend issues a fresh code', async () => {
  const user = await registerTestAccount();
  user.emailVerificationOtpExpiresAt = new Date(Date.now() - 1);

  const expiredCode = await callController(authController.verifyEmail, { email: user.email, otp: sentEmails[0].otp });
  assert.equal(expiredCode.statusCode, 400);

  const resent = await callController(authController.resendOtp, { email: user.email });
  assert.equal(resent.statusCode, 200);
  assert.equal(sentEmails.length, 2);

  const verified = await callController(authController.verifyEmail, { email: user.email, otp: sentEmails[1].otp });
  assert.equal(verified.statusCode, 200);
  assert.equal(user.emailVerified, true);
});

test('a failed resend preserves the previously issued code', async () => {
  const user = await registerTestAccount();
  const previousHash = user.emailVerificationOtpHash;
  const previousExpiry = user.emailVerificationOtpExpiresAt;
  emailService.sendVerificationEmail = async () => {
    throw new Error('SMTP unavailable');
  };

  const response = await callController(authController.resendOtp, { email: user.email });

  assert.equal(response.statusCode, 502);
  assert.equal(user.emailVerificationOtpHash, previousHash);
  assert.equal(user.emailVerificationOtpExpiresAt, previousExpiry);
});

test('registration removes the unverified account if email delivery fails', async () => {
  emailService.sendVerificationEmail = async () => {
    throw new Error('SMTP unavailable');
  };

  const response = await callController(authController.register, {
    fullName: 'Test User',
    email: 'test@example.com',
    phone: '+1 555 123 4567',
    password: 'StrongPass1',
    confirmPassword: 'StrongPass1',
  });

  assert.equal(response.statusCode, 502);
  assert.equal(users.length, 0);
});

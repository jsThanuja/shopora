const nodemailer = require('nodemailer');

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}

function smtpConfigurationError(code, message) {
  const error = new Error(message);
  error.code = code;
  return error;
}

function getSmtpErrorDiagnostics(error) {
  const diagnostics = {
    code: error?.code || 'UNKNOWN',
    command: error?.command || 'UNKNOWN',
    responseCode: error?.responseCode || null,
  };

  if (Array.isArray(error?.errors)) {
    diagnostics.causes = error.errors.slice(0, 3).map((cause) => ({
      code: cause?.code || 'UNKNOWN',
      syscall: cause?.syscall || null,
      address: cause?.address || null,
      port: cause?.port || null,
    }));
  }

  return diagnostics;
}

async function sendVerificationEmail({ email, fullName, otp }) {
  let transporter;

  try {
    const smtpHost = process.env.SMTP_HOST?.trim().toLowerCase();
    const smtpPort = Number(process.env.SMTP_PORT?.trim());
    const smtpSecure = process.env.SMTP_SECURE?.trim().toLowerCase();
    const smtpUser = process.env.SMTP_USER?.trim();
    const smtpPassword = process.env.SMTP_PASS?.replace(/\s/g, '');
    const from = process.env.EMAIL_FROM?.trim();

    if (smtpHost !== 'smtp.gmail.com') {
      throw smtpConfigurationError('SMTP_CONFIG_HOST', 'SMTP_HOST must be smtp.gmail.com.');
    }
    if (smtpPort !== 587) {
      throw smtpConfigurationError('SMTP_CONFIG_PORT', 'SMTP_PORT must be 587.');
    }
    if (smtpSecure !== 'false') {
      throw smtpConfigurationError('SMTP_CONFIG_SECURE', 'SMTP_SECURE must be false when using port 587.');
    }
    if (!smtpUser || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(smtpUser) || !from) {
      throw smtpConfigurationError('SMTP_CONFIG_AUTH', 'SMTP_USER and EMAIL_FROM must be configured.');
    }
    if (!smtpPassword || !/^[A-Za-z0-9]{16}$/.test(smtpPassword)) {
      throw smtpConfigurationError('SMTP_CONFIG_APP_PASSWORD', 'SMTP_PASS must be a 16-character Google App Password.');
    }

    transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: false,
      connectionTimeout: 15000,
      greetingTimeout: 10000,
      socketTimeout: 30000,
      auth: { user: smtpUser, pass: smtpPassword },
    });
    const greeting = fullName ? `Hello ${escapeHtml(fullName)},` : 'Hello,';

    const verified = await transporter.verify();
    if (verified !== true) {
      throw smtpConfigurationError('SMTP_VERIFY_FAILED', 'Gmail SMTP connection verification failed.');
    }

    const result = await transporter.sendMail({
      from,
      to: email,
      subject: 'Verify your Green House email',
      text: `Your Green House verification code is ${otp}. It expires in 5 minutes.`,
      html: `<p>${greeting}</p><p>Your Green House verification code is:</p><p style="font-size:28px;font-weight:bold;letter-spacing:8px">${otp}</p><p>This code expires in 5 minutes.</p>`,
    });
    const accepted = Array.isArray(result.accepted) ? result.accepted : [];
    const recipientAccepted = accepted.some((recipient) => {
      const address = typeof recipient === 'string' ? recipient : recipient?.address;
      return typeof address === 'string' && address.trim().toLowerCase() === email.trim().toLowerCase();
    });

    if (!recipientAccepted) {
      throw smtpConfigurationError('SMTP_RECIPIENT_NOT_ACCEPTED', 'Gmail SMTP did not accept the verification email recipient.');
    }
  } catch (error) {
    console.error('Verification email delivery failed.', getSmtpErrorDiagnostics(error));
    throw error;
  }
}

module.exports = { sendVerificationEmail };

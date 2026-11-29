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

async function sendVerificationEmail({ email, fullName, otp }) {
  const smtpHost = process.env.SMTP_HOST?.trim();
  const smtpPort = Number(process.env.SMTP_PORT);
  const smtpSecure = process.env.SMTP_SECURE?.trim().toLowerCase() === 'true';
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPassword = process.env.SMTP_PASS;
  const from = process.env.EMAIL_FROM?.trim();

  if (!smtpHost || !Number.isInteger(smtpPort) || smtpPort < 1 || smtpPort > 65535 || !smtpUser || !smtpPassword || !from) {
    throw new Error('SMTP email delivery is not configured. Check EMAIL_FROM and the SMTP settings.');
  }

  const transporter = nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: smtpSecure,
    auth: { user: smtpUser, pass: smtpPassword },
  });
  const greeting = fullName ? `Hello ${escapeHtml(fullName)},` : 'Hello,';

  await transporter.sendMail({
    from,
    to: email,
    subject: 'Verify your Green House email',
    text: `Your Green House verification code is ${otp}. It expires in 5 minutes.`,
    html: `<p>${greeting}</p><p>Your Green House verification code is:</p><p style="font-size:28px;font-weight:bold;letter-spacing:8px">${otp}</p><p>This code expires in 5 minutes.</p>`,
  });
}

module.exports = { sendVerificationEmail };

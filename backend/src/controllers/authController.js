const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const User = require('../models/User');
const PendingRegistration = require('../models/PendingRegistration');

function createToken(userId) {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not configured');
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

function publicUser(user) {
  return { id: user._id, fullName: user.fullName, email: user.email, phone: user.phone };
}

function validateRegistration(fullName, email, phone, password, confirmPassword) {
  if (!fullName?.trim() || !email?.trim() || !phone?.trim() || !password || !confirmPassword) {
    return 'Full name, email, phone number, password, and confirmation are required.';
  }
  if (fullName.trim().length < 2) return 'Enter your full name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) return 'Enter a valid email address.';

  const phoneDigits = phone.trim().replace(/\D/g, '');
  if (!/^\+?[0-9\s().-]{7,20}$/.test(phone.trim()) || phoneDigits.length < 7 || phoneDigits.length > 15) {
    return 'Enter a valid phone number (7–15 digits).';
  }
  if (password.length < 8) return 'Password must be at least 8 characters.';
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Password must include uppercase and lowercase letters and a number.';
  }
  if (password !== confirmPassword) return 'Passwords do not match.';
  return null;
}

function createMailTransport() {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    throw new Error('Email service is not configured on the server.');
  }
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
}

exports.sendRegistrationOtp = async (req, res, next) => {
  try {
    const { fullName, email, phone, password, confirmPassword } = req.body;
    const validationError = validateRegistration(fullName, email, phone, password, confirmPassword);
    if (validationError) return res.status(400).json({ success: false, message: validationError });

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedPhone = phone.trim();

    if (await User.findOne({ email: normalizedEmail })) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    if (await User.findOne({ phone: normalizedPhone })) {
      return res.status(409).json({ success: false, message: 'An account with this phone number already exists.' });
    }

    const otp = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
    const passwordHash = await bcrypt.hash(password, 12);

    await PendingRegistration.findOneAndUpdate(
      { email: normalizedEmail },
      {
        fullName: fullName.trim(),
        email: normalizedEmail,
        phone: normalizedPhone,
        passwordHash,
        otpHash: crypto.createHash('sha256').update(otp).digest('hex'),
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      },
      { upsert: true, runValidators: true }
    );

    const transporter = createMailTransport();
    await transporter.sendMail({
      from: process.env.EMAIL_FROM || process.env.SMTP_USER,
      to: normalizedEmail,
      subject: 'Your Green House verification code',
      text: `Your Green House verification code is ${otp}. It expires in 10 minutes.`,
      html: `<p>Your Green House verification code is:</p><h2>${otp}</h2><p>This code expires in 10 minutes.</p>`,
    });

    return res.status(200).json({
      success: true,
      message: 'A 6-digit verification code was sent to your email.',
    });
  } catch (error) {
    next(error);
  }
};

exports.verifyRegistrationOtp = async (req, res, next) => {
  try {
    const { email, otp } = req.body;
    if (!email?.trim() || !/^\d{6}$/.test(String(otp || ''))) {
      return res.status(400).json({ success: false, message: 'Enter the 6-digit verification code.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const pending = await PendingRegistration.findOne({ email: normalizedEmail });
    if (!pending) return res.status(400).json({ success: false, message: 'Verification code was not requested or has expired.' });
    if (pending.expiresAt.getTime() < Date.now()) {
      await PendingRegistration.deleteOne({ _id: pending._id });
      return res.status(400).json({ success: false, message: 'Verification code expired. Request a new code.' });
    }

    const otpHash = crypto.createHash('sha256').update(String(otp)).digest('hex');
    if (otpHash !== pending.otpHash) {
      return res.status(400).json({ success: false, message: 'Invalid verification code.' });
    }

    if (await User.findOne({ email: normalizedEmail })) {
      await PendingRegistration.deleteOne({ _id: pending._id });
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    const user = await User.create({
      fullName: pending.fullName,
      email: pending.email,
      phone: pending.phone,
      password: crypto.randomBytes(32).toString('hex'),
    });

    await User.updateOne({ _id: user._id }, { $set: { password: pending.passwordHash } });
    await PendingRegistration.deleteOne({ _id: pending._id });

    return res.status(201).json({
      success: true,
      message: 'Email verified and account created successfully.',
      user: publicUser(user),
    });
  } catch (error) {
    next(error);
  }
};

exports.register = async (req, res, next) => {
  try {
    const { fullName, email, phone, password, confirmPassword } = req.body;
    const validationError = validateRegistration(fullName, email, phone, password, confirmPassword);
    if (validationError) return res.status(400).json({ success: false, message: validationError });

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedPhone = phone.trim();

    if (await User.findOne({ email: normalizedEmail })) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    const user = await User.create({
      fullName: fullName.trim(),
      email: normalizedEmail,
      phone: normalizedPhone,
      password,
    });

    return res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      user: publicUser(user),
    });
  } catch (error) {
    if (error?.code === 11000) {
      const field = error.keyPattern?.email ? 'email' : error.keyPattern?.phone ? 'phone number' : 'account detail';
      return res.status(409).json({ success: false, message: `An account with this ${field} already exists.` });
    }
    next(error);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email?.trim() || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ success: false, message: 'Incorrect email or password.' });
    }

    const token = createToken(user._id);
    return res.status(200).json({ success: true, message: 'Login successful.', token, user: publicUser(user) });
  } catch (error) {
    next(error);
  }
};

const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const emailService = require('../services/emailService');

const OTP_LIFETIME_MS = 5 * 60 * 1000;

function generateOtp() {
  return crypto.randomInt(0, 1000000).toString().padStart(6, '0');
}

function hashOtp(otp) {
  return crypto.createHash('sha256').update(otp).digest('hex');
}

function otpMatches(otp, storedHash) {
  const submittedHash = Buffer.from(hashOtp(otp), 'hex');
  const expectedHash = Buffer.from(storedHash, 'hex');
  return submittedHash.length === expectedHash.length && crypto.timingSafeEqual(submittedHash, expectedHash);
}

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

    const otp = generateOtp();
    const user = await User.create({
      fullName: fullName.trim(),
      email: normalizedEmail,
      phone: normalizedPhone,
      password,
      emailVerified: false,
      emailVerificationOtpHash: hashOtp(otp),
      emailVerificationOtpExpiresAt: new Date(Date.now() + OTP_LIFETIME_MS),
    });

    try {
      await emailService.sendVerificationEmail({ email: user.email, fullName: user.fullName, otp });
    } catch {
      await user.deleteOne();
      return res.status(502).json({
        success: false,
        message: 'Unable to send the verification email. Check the Gmail SMTP settings and try again.',
      });
    }

    return res.status(201).json({
      success: true,
      message: 'Verification code sent. Please check your email.',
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
    if (!user.emailVerified) {
      return res.status(403).json({ success: false, message: 'Please verify your email before logging in.' });
    }

    const token = createToken(user._id);
    return res.status(200).json({ success: true, message: 'Login successful.', token, user: publicUser(user) });
  } catch (error) {
    next(error);
  }
};

exports.verifyEmail = async (req, res, next) => {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const otp = req.body.otp;
    if (!email || typeof otp !== 'string' || !/^\d{6}$/.test(otp)) {
      return res.status(400).json({ success: false, message: 'Enter the 6-digit verification code.' });
    }

    const user = await User.findOne({ email }).select('+emailVerificationOtpHash +emailVerificationOtpExpiresAt');
    if (!user || user.emailVerified || !user.emailVerificationOtpHash) {
      return res.status(400).json({ success: false, message: 'The verification code is invalid or has expired.' });
    }

    if (!user.emailVerificationOtpExpiresAt || user.emailVerificationOtpExpiresAt.getTime() <= Date.now()) {
      user.emailVerificationOtpHash = undefined;
      user.emailVerificationOtpExpiresAt = undefined;
      await user.save();
      return res.status(400).json({ success: false, message: 'The verification code has expired. Request a new one.' });
    }

    if (!otpMatches(otp, user.emailVerificationOtpHash)) {
      return res.status(400).json({ success: false, message: 'The verification code is invalid or has expired.' });
    }

    user.emailVerified = true;
    user.emailVerificationOtpHash = undefined;
    user.emailVerificationOtpExpiresAt = undefined;
    await user.save();

    return res.status(200).json({ success: true, message: 'Email Verified Successfully!' });
  } catch (error) {
    next(error);
  }
};

exports.resendOtp = async (req, res, next) => {
  try {
    const email = req.body.email?.trim().toLowerCase();
    if (!email) return res.status(400).json({ success: false, message: 'Email is required.' });

    const user = await User.findOne({ email }).select('+emailVerificationOtpHash +emailVerificationOtpExpiresAt');
    if (!user || user.emailVerified) {
      return res.status(200).json({
        success: true,
        message: 'If this email belongs to an unverified account, a new code has been sent.',
      });
    }

    const previousOtpHash = user.emailVerificationOtpHash;
    const previousOtpExpiry = user.emailVerificationOtpExpiresAt;
    const otp = generateOtp();
    user.emailVerificationOtpHash = hashOtp(otp);
    user.emailVerificationOtpExpiresAt = new Date(Date.now() + OTP_LIFETIME_MS);
    await user.save();
    try {
      await emailService.sendVerificationEmail({ email: user.email, fullName: user.fullName, otp });
    } catch {
      user.emailVerificationOtpHash = previousOtpHash;
      user.emailVerificationOtpExpiresAt = previousOtpExpiry;
      await user.save();
      return res.status(502).json({
        success: false,
        message: 'Unable to send the verification email. Check the Gmail SMTP settings and try again.',
      });
    }

    return res.status(200).json({ success: true, message: 'A new verification code has been sent.' });
  } catch (error) {
    next(error);
  }
};

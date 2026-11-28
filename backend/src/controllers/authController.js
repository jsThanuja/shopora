const jwt = require('jsonwebtoken');
const User = require('../models/User');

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

const express = require('express');
const { register, login, verifyEmail, resendOtp } = require('../controllers/authController');

const router = express.Router();

router.post('/register', register);
router.post('/verify-email', verifyEmail);
router.post('/resend-otp', resendOtp);
router.post('/login', login);

module.exports = router;

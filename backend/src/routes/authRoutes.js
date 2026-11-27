const express = require('express');
const { sendRegistrationOtp, verifyRegistrationOtp, login } = require('../controllers/authController');

const router = express.Router();

router.post('/send-otp', sendRegistrationOtp);
router.post('/verify-otp', verifyRegistrationOtp);
router.post('/register', sendRegistrationOtp);
router.post('/login', login);

module.exports = router;

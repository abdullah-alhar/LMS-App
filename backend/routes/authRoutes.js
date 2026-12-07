const express = require('express');
const { register } = require('../controllers/authController');
const { login } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { getMe } = require('../controllers/authController');
const { updateProfile, changePassword } = require('../controllers/profileController');
const { receiveImage } = require('../utils/imageUploads');
const { requestPasswordReset, resetPassword } = require('../controllers/passwordResetController');
const router = express.Router();

router.post('/register', register);
router.post('/login',login);
router.post('/forgot-password', requestPasswordReset);
router.post('/reset-password', resetPassword);
router.get('/me', protect, getMe);
router.patch('/me', protect, receiveImage('avatar'), updateProfile);
router.patch('/me/password', protect, changePassword);

module.exports = router;

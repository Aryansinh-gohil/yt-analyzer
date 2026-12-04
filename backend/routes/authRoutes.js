import { Router } from 'express';
import {
  register,
  verifyEmail,
  resendVerificationOtp,
  forgotPassword,
  resetPassword,
  login,
  logout,
  getMe,
  updateProfile,
  uploadProfileImage,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authLimiter } from '../middleware/rateLimiter.js';
import { uploadSingleImage } from '../middleware/uploadMiddleware.js';

const router = Router();

router.post('/register', authLimiter, register);
router.post('/verify-email', authLimiter, verifyEmail);
router.post('/resend-verification-otp', authLimiter, resendVerificationOtp);
router.post('/forgot-password', authLimiter, forgotPassword);
router.post('/reset-password', authLimiter, resetPassword);
router.post('/login', authLimiter, login);
router.post('/logout', logout);
router.get('/me', protect, getMe);
router.patch('/profile', protect, updateProfile);
router.post('/upload-image', protect, uploadSingleImage, uploadProfileImage);

export default router;

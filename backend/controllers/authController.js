import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import PlaylistHistory from '../models/PlaylistHistory.js';
import VideoProgress from '../models/VideoProgress.js';
import { env } from '../config/env.js';
import { AppError } from '../services/youtubeService.js';
import { uploadImageToCloudinary } from '../services/cloudinaryService.js';
import {
  sendPasswordResetOtpEmail,
  sendVerificationOtpEmail,
} from '../services/emailService.js';

const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_OTP_ATTEMPTS = 5;

function generateSixDigitOtp() {
  return String(crypto.randomInt(100000, 1000000));
}

function hashOtp(otp) {
  return crypto.createHash('sha256').update(String(otp).trim()).digest('hex');
}

function isOtpHashMatch(candidateOtp, storedHash) {
  if (!candidateOtp || !storedHash) return false;
  const candidateBuf = Buffer.from(hashOtp(candidateOtp), 'hex');
  const storedBuf = Buffer.from(storedHash, 'hex');
  if (candidateBuf.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(candidateBuf, storedBuf);
}

async function assignAndSendVerificationOtp(user) {
  const otp = generateSixDigitOtp();
  user.emailVerificationOtp = hashOtp(otp);
  user.emailVerificationOtpExpires = new Date(Date.now() + OTP_TTL_MS);
  user.emailVerificationOtpAttempts = 0;
  await user.save();

  return sendVerificationOtpEmail({
    to: user.email,
    name: user.name,
    otp,
  });
}

async function assignAndSendResetOtp(user) {
  const otp = generateSixDigitOtp();
  user.resetPasswordOtp = hashOtp(otp);
  user.resetPasswordOtpExpires = new Date(Date.now() + OTP_TTL_MS);
  user.resetPasswordOtpAttempts = 0;
  await user.save();

  return sendPasswordResetOtpEmail({
    to: user.email,
    name: user.name,
    otp,
  });
}

function signToken(userId, expiresIn) {
  return jwt.sign({ id: userId }, env.JWT_SECRET, { expiresIn });
}

function setAuthCookie(res, token, rememberMe = false) {
  const isProd = env.NODE_ENV === 'production';

  const options = {
    httpOnly: true,
    sameSite: isProd ? 'none' : 'lax',
    secure: isProd,
    path: '/',
    maxAge: rememberMe
        ? 30 * 24 * 60 * 60 * 1000
        : 24 * 60 * 60 * 1000
  };

  res.cookie(env.COOKIE_NAME, token, options);
}

function sanitizeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone || '',
    imageUrl: user.imageUrl || '',
    coverImageUrl: user.coverImageUrl || '',
    gender: user.gender || '',
    birthDate: user.birthDate
      ? new Date(user.birthDate).toISOString().split('T')[0]
      : '',
    socialLinks: {
      github: user.socialLinks?.github || '',
      instagram: user.socialLinks?.instagram || '',
      linkedin: user.socialLinks?.linkedin || '',
      x: user.socialLinks?.x || '',
    },
    isEmailVerified: Boolean(user.isEmailVerified),
    createdAt: user.createdAt,
  };
}

const SOCIAL_BASE_URLS = {
  github: 'https://github.com/',
  instagram: 'https://instagram.com/',
  linkedin: 'https://linkedin.com/in/',
  x: 'https://x.com/',
};

function normalizeSocialLink(value, platform) {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed) return '';

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        throw new Error('Invalid protocol');
      }
      return parsed.toString();
    } catch {
      throw new AppError(
        `Please provide a valid ${platform} URL.`,
        400,
        'VALIDATION_ERROR'
      );
    }
  }

  if (/^[a-z0-9.-]+\.[a-z]{2,}\//i.test(trimmed)) {
    try {
      return new URL(`https://${trimmed}`).toString();
    } catch {
      throw new AppError(
        `Please provide a valid ${platform} URL.`,
        400,
        'VALIDATION_ERROR'
      );
    }
  }

  const handle = trimmed.replace(/^@+/, '');
  if (!handle || /\s/.test(handle)) {
    throw new AppError(
      `Please enter a valid ${platform} URL or username.`,
      400,
      'VALIDATION_ERROR'
    );
  }
  return `${SOCIAL_BASE_URLS[platform]}${handle}`;
}

const ALLOWED_GENDERS = new Set([
  '',
  'male',
  'female',
  'non-binary',
  'prefer-not-to-say',
]);

function validateGender(value) {
  const cleaned = typeof value === 'string' ? value.trim().toLowerCase() : '';
  if (!ALLOWED_GENDERS.has(cleaned)) {
    throw new AppError('Invalid gender selection.', 400, 'VALIDATION_ERROR');
  }
  return cleaned;
}

function parseBirthDate(value) {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new AppError('Please provide a valid birth date.', 400, 'VALIDATION_ERROR');
  }
  if (parsed > new Date()) {
    throw new AppError('Birth date cannot be in the future.', 400, 'VALIDATION_ERROR');
  }
  return parsed;
}

function isValidOptionalUrl(value) {
  if (!value) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export async function register(req, res, next) {
  try {
    const {
      name,
      email,
      password,
      confirmPassword,
      phone = '',
      gender = '',
      birthDate = '',
    } = req.body;

    if (!name || !name.trim()) {
      throw new AppError('Full name is required.', 400, 'VALIDATION_ERROR');
    }
    if (!email || !email.trim()) {
      throw new AppError('Email address is required.', 400, 'VALIDATION_ERROR');
    }
    if (!password || password.length < 6) {
      throw new AppError(
        'Password must be at least 6 characters long.',
        400,
        'VALIDATION_ERROR'
      );
    }
    if (confirmPassword !== undefined && password !== confirmPassword) {
      throw new AppError('Passwords do not match.', 400, 'VALIDATION_ERROR');
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      throw new AppError(
        'An account with this email address already exists.',
        409,
        'EMAIL_EXISTS'
      );
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      phone: typeof phone === 'string' ? phone.trim() : '',
      gender: validateGender(gender),
      birthDate: parseBirthDate(birthDate),
      isEmailVerified: false,
    });

    const delivery = await assignAndSendVerificationOtp(user);

    res.status(201).json({
      success: true,
      requiresVerification: true,
      email: user.email,
      message: 'Account created! Enter the 6-digit OTP sent to your email to verify.',
      ...(delivery.devOtp ? { devOtp: delivery.devOtp } : {}),
    });
  } catch (error) {
    next(error);
  }
}

export async function verifyEmail(req, res, next) {
  try {
    const { email, otp, rememberMe = true } = req.body;

    if (!email || !otp) {
      throw new AppError(
        'Email address and 6-digit OTP are required.',
        400,
        'VALIDATION_ERROR'
      );
    }

    const cleanedOtp = String(otp).trim();
    if (!/^\d{6}$/.test(cleanedOtp)) {
      throw new AppError('Please enter a valid 6-digit OTP.', 400, 'INVALID_OTP');
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select(
      '+emailVerificationOtp +emailVerificationOtpExpires +emailVerificationOtpAttempts'
    );

    if (!user) {
      throw new AppError('No account found with this email address.', 404, 'USER_NOT_FOUND');
    }

    if (user.isEmailVerified) {
      const token = signToken(user._id, rememberMe ? '30d' : '1d');
      setAuthCookie(res, token, Boolean(rememberMe));
      return res.json({
        success: true,
        message: 'Email is already verified.',
        user: sanitizeUser(user),
      });
    }

    if (
      !user.emailVerificationOtp ||
      !user.emailVerificationOtpExpires ||
      user.emailVerificationOtpExpires < new Date()
    ) {
      throw new AppError(
        'Verification OTP has expired. Please request a new code.',
        400,
        'OTP_EXPIRED'
      );
    }

    if ((user.emailVerificationOtpAttempts || 0) >= MAX_OTP_ATTEMPTS) {
      throw new AppError(
        'Too many invalid OTP attempts. Please request a new code.',
        429,
        'OTP_MAX_ATTEMPTS'
      );
    }

    if (!isOtpHashMatch(cleanedOtp, user.emailVerificationOtp)) {
      user.emailVerificationOtpAttempts = (user.emailVerificationOtpAttempts || 0) + 1;
      await user.save();
      throw new AppError('Invalid verification OTP.', 400, 'INVALID_OTP');
    }

    user.isEmailVerified = true;
    user.emailVerificationOtp = '';
    user.emailVerificationOtpExpires = null;
    user.emailVerificationOtpAttempts = 0;
    await user.save();

    const token = signToken(user._id, rememberMe ? '30d' : '1d');
    setAuthCookie(res, token, Boolean(rememberMe));

    return res.json({
      success: true,
      message: 'Email verified successfully.',
      user: sanitizeUser(user),
    });
  } catch (error) {
    return next(error);
  }
}

export async function resendVerificationOtp(req, res, next) {
  try {
    const { email } = req.body;
    if (!email || !email.trim()) {
      throw new AppError('Email address is required.', 400, 'VALIDATION_ERROR');
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) {
      throw new AppError('No account found with this email address.', 404, 'USER_NOT_FOUND');
    }

    if (user.isEmailVerified) {
      return res.json({
        success: true,
        alreadyVerified: true,
        message: 'Email is already verified. You can sign in.',
      });
    }

    const delivery = await assignAndSendVerificationOtp(user);

    return res.json({
      success: true,
      message: 'A new 6-digit verification OTP has been sent to your email.',
      ...(delivery.devOtp ? { devOtp: delivery.devOtp } : {}),
    });
  } catch (error) {
    return next(error);
  }
}

export async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body;
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      throw new AppError('Please enter a valid email address.', 400, 'VALIDATION_ERROR');
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) {
      throw new AppError('No account found with this email address.', 404, 'USER_NOT_FOUND');
    }

    const delivery = await assignAndSendResetOtp(user);

    return res.json({
      success: true,
      email: user.email,
      message: 'Password reset OTP sent to your email.',
      ...(delivery.devOtp ? { devOtp: delivery.devOtp } : {}),
    });
  } catch (error) {
    return next(error);
  }
}

export async function resetPassword(req, res, next) {
  try {
    const { email, otp, newPassword, confirmPassword } = req.body;

    if (!email || !otp || !newPassword) {
      throw new AppError(
        'Email, 6-digit OTP, and new password are required.',
        400,
        'VALIDATION_ERROR'
      );
    }

    const cleanedOtp = String(otp).trim();
    if (!/^\d{6}$/.test(cleanedOtp)) {
      throw new AppError('Please enter a valid 6-digit OTP.', 400, 'INVALID_OTP');
    }

    if (newPassword.length < 6) {
      throw new AppError(
        'New password must be at least 6 characters long.',
        400,
        'VALIDATION_ERROR'
      );
    }

    if (confirmPassword !== undefined && newPassword !== confirmPassword) {
      throw new AppError('Passwords do not match.', 400, 'VALIDATION_ERROR');
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select(
      '+password +resetPasswordOtp +resetPasswordOtpExpires +resetPasswordOtpAttempts'
    );

    if (!user) {
      throw new AppError('No account found with this email address.', 404, 'USER_NOT_FOUND');
    }

    if (
      !user.resetPasswordOtp ||
      !user.resetPasswordOtpExpires ||
      user.resetPasswordOtpExpires < new Date()
    ) {
      throw new AppError(
        'Reset OTP has expired. Please request a new code.',
        400,
        'OTP_EXPIRED'
      );
    }

    if ((user.resetPasswordOtpAttempts || 0) >= MAX_OTP_ATTEMPTS) {
      throw new AppError(
        'Too many invalid OTP attempts. Please request a new reset code.',
        429,
        'OTP_MAX_ATTEMPTS'
      );
    }

    if (!isOtpHashMatch(cleanedOtp, user.resetPasswordOtp)) {
      user.resetPasswordOtpAttempts = (user.resetPasswordOtpAttempts || 0) + 1;
      await user.save();
      throw new AppError('Invalid reset OTP.', 400, 'INVALID_OTP');
    }

    user.password = newPassword;
    user.isEmailVerified = true;
    user.resetPasswordOtp = '';
    user.resetPasswordOtpExpires = null;
    user.resetPasswordOtpAttempts = 0;
    await user.save();

    return res.json({
      success: true,
      message: 'Password reset successfully. You can now sign in.',
    });
  } catch (error) {
    return next(error);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password, rememberMe = false } = req.body;

    if (!email || !password) {
      throw new AppError(
        'Email address and password are required.',
        400,
        'VALIDATION_ERROR'
      );
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select('+password');

    if (!user) {
      throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
    }

    if (!user.isEmailVerified) {
      const delivery = await assignAndSendVerificationOtp(user);
      return res.status(403).json({
        success: false,
        code: 'EMAIL_NOT_VERIFIED',
        email: user.email,
        message: 'Please verify your email address with the 6-digit OTP sent to your inbox.',
        ...(delivery.devOtp ? { devOtp: delivery.devOtp } : {}),
      });
    }

    const token = signToken(user._id, rememberMe ? '30d' : '1d');
    setAuthCookie(res, token, Boolean(rememberMe));

    res.json({
      success: true,
      message: 'Logged in successfully.',
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
}

export async function logout(_req, res) {
  res.clearCookie(env.COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    path: '/',
  });

  res.json({
    success: true,
    message: 'Logged out successfully.',
  });
}

export async function getMe(req, res, next) {
  try {
    const [totalAnalyses, completedVideosCount] = await Promise.all([
      PlaylistHistory.countDocuments({ userId: req.user._id }),
      VideoProgress.countDocuments({ userId: req.user._id, isCompleted: true }),
    ]);

    res.json({
      success: true,
      user: sanitizeUser(req.user),
      stats: {
        totalAnalyses,
        completedVideosCount,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function updateProfile(req, res, next) {
  try {
    const {
      name,
      phone,
      imageUrl,
      coverImageUrl,
      gender,
      birthDate,
      socialLinks,
    } = req.body;
    if (!name || name.trim().length < 2) {
      throw new AppError(
        'Full name must be at least 2 characters.',
        400,
        'VALIDATION_ERROR'
      );
    }

    const updates = { name: name.trim() };

    if (phone !== undefined) {
      const cleanedPhone = typeof phone === 'string' ? phone.trim() : '';
      if (cleanedPhone && !/^[+]?[\d\s\-()]{7,20}$/.test(cleanedPhone)) {
        throw new AppError(
          'Please provide a valid phone number (7–20 digits).',
          400,
          'VALIDATION_ERROR'
        );
      }
      updates.phone = cleanedPhone;
    }

    if (imageUrl !== undefined) {
      const cleanedImage = typeof imageUrl === 'string' ? imageUrl.trim() : '';
      if (!isValidOptionalUrl(cleanedImage)) {
        throw new AppError(
          'Profile image URL must be a valid http or https URL.',
          400,
          'VALIDATION_ERROR'
        );
      }
      updates.imageUrl = cleanedImage;
    }

    if (coverImageUrl !== undefined) {
      const cleanedCover =
        typeof coverImageUrl === 'string' ? coverImageUrl.trim() : '';
      if (!isValidOptionalUrl(cleanedCover)) {
        throw new AppError(
          'Cover image URL must be a valid http or https URL.',
          400,
          'VALIDATION_ERROR'
        );
      }
      updates.coverImageUrl = cleanedCover;
    }

    if (gender !== undefined) {
      updates.gender = validateGender(gender);
    }

    if (birthDate !== undefined) {
      updates.birthDate = parseBirthDate(birthDate);
    }

    if (socialLinks && typeof socialLinks === 'object') {
      updates.socialLinks = {
        github:
          socialLinks.github !== undefined
            ? normalizeSocialLink(socialLinks.github, 'github')
            : req.user.socialLinks?.github || '',
        instagram:
          socialLinks.instagram !== undefined
            ? normalizeSocialLink(socialLinks.instagram, 'instagram')
            : req.user.socialLinks?.instagram || '',
        linkedin:
          socialLinks.linkedin !== undefined
            ? normalizeSocialLink(socialLinks.linkedin, 'linkedin')
            : req.user.socialLinks?.linkedin || '',
        x:
          socialLinks.x !== undefined
            ? normalizeSocialLink(socialLinks.x, 'x')
            : req.user.socialLinks?.x || '',
      };
    }

    const updated = await User.findByIdAndUpdate(
      req.user._id,
      updates,
      { new: true, runValidators: true }
    ).select('-password');

    res.json({
      success: true,
      message: 'Profile updated successfully.',
      user: sanitizeUser(updated),
    });
  } catch (error) {
    next(error);
  }
}

export async function uploadProfileImage(req, res, next) {
  try {
    if (!req.file || !req.file.buffer) {
      throw new AppError('Please select an image file to upload.', 400, 'NO_FILE');
    }

    const type = req.body?.type === 'cover' ? 'cover' : 'avatar';
    const { url } = await uploadImageToCloudinary(req.file.buffer, {
      type,
      userId: String(req.user._id),
    });

    const field = type === 'cover' ? 'coverImageUrl' : 'imageUrl';
    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { [field]: url },
      { new: true }
    ).select('-password');

    res.json({
      success: true,
      message: `${type === 'cover' ? 'Cover image' : 'Profile picture'} uploaded successfully.`,
      url,
      type,
      user: sanitizeUser(updated),
    });
  } catch (error) {
    next(error);
  }
}

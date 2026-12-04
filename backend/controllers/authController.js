import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import PlaylistHistory from '../models/PlaylistHistory.js';
import VideoProgress from '../models/VideoProgress.js';
import { env } from '../config/env.js';
import { AppError } from '../services/youtubeService.js';
import { uploadImageToCloudinary } from '../services/cloudinaryService.js';

function signToken(userId, expiresIn) {
  return jwt.sign({ id: userId }, env.JWT_SECRET, { expiresIn });
}

function setAuthCookie(res, token, rememberMe = false) {
  const isProd = env.NODE_ENV === 'production';
  const options = {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
  };

  if (rememberMe) {
    options.maxAge = 30 * 24 * 60 * 60 * 1000; // 30 days
  } else {
    options.maxAge = 24 * 60 * 60 * 1000; // 1 day
  }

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
    });

    const token = signToken(user._id, '7d');
    setAuthCookie(res, token, true);

    res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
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

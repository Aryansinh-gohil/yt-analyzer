import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env.js';
import { AppError } from './youtubeService.js';

export function isCloudinaryConfigured() {
  return Boolean(
    env.CLOUDINARY_CLOUD_NAME &&
      env.CLOUDINARY_API_KEY &&
      env.CLOUDINARY_API_SECRET
  );
}

function configureCloudinary() {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

/**
 * Upload an image buffer to Cloudinary and return its secure URL.
 */
export async function uploadImageToCloudinary(buffer, { type = 'avatar', userId } = {}) {
  if (!isCloudinaryConfigured()) {
    throw new AppError(
      'Cloudinary credentials are not configured on the server. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in backend/.env.',
      503,
      'CLOUDINARY_NOT_CONFIGURED'
    );
  }

  configureCloudinary();

  const isCover = type === 'cover';
  const folder = isCover ? 'tempostudy/covers' : 'tempostudy/avatars';
  const transformation = isCover
    ? [{ width: 1500, height: 500, crop: 'limit', quality: 'auto', fetch_format: 'auto' }]
    : [{ width: 512, height: 512, crop: 'fill', gravity: 'face', quality: 'auto', fetch_format: 'auto' }];

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        public_id: `${userId}_${type}_${Date.now()}`,
        resource_type: 'image',
        transformation,
      },
      (error, result) => {
        if (error) {
          return reject(
            new AppError(
              error.message || 'Cloudinary image upload failed.',
              502,
              'CLOUDINARY_UPLOAD_ERROR'
            )
          );
        }
        return resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      }
    );

    stream.end(buffer);
  });
}

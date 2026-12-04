import dotenv from 'dotenv';

dotenv.config();

export const env = {
  PORT: Number(process.env.PORT) || 5000,
  MONGO_URI: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/yt_study_planner',
  JWT_SECRET: process.env.JWT_SECRET || 'ytsp_dev_secret_change_in_production',
  COOKIE_NAME: process.env.COOKIE_NAME || 'ytsp_token',
  YOUTUBE_API_KEY: process.env.YOUTUBE_API_KEY || '',
  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME || '',
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY || '',
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET || '',
  SMTP_HOST: process.env.SMTP_HOST || '',
  SMTP_PORT: Number(process.env.SMTP_PORT) || 587,
  SMTP_USER: process.env.SMTP_USER || '',
  SMTP_PASS: process.env.SMTP_PASS || '',
  SMTP_FROM: process.env.SMTP_FROM || process.env.SMTP_USER || 'TempoStudy <no-reply@tempostudy.app>',
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',
  CORS_URL: (process.env.CORS_URL || process.env.CLIENT_URL || 'http://localhost:5173')
    .trim()
    .replace(/\/+$/, ''),
  NODE_ENV: process.env.NODE_ENV || 'development',
};

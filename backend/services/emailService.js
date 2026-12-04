import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { AppError } from './youtubeService.js';

export function isEmailConfigured() {
  return Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);
}

let cachedTransporter = null;

function getTransporter() {
  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    });
  }
  return cachedTransporter;
}

function buildOtpEmailHtml({ title, subtitle, otp, footerNote }) {
  return `
    <div style="background:#000000;color:#E7E9EA;font-family:Inter,Arial,sans-serif;padding:32px 16px;">
      <div style="max-width:460px;margin:0 auto;border:1px solid #2F3336;border-radius:12px;background:#16181C;padding:28px;">
        <div style="font-size:18px;font-weight:700;color:#E7E9EA;margin-bottom:8px;">
          TempoStudy
        </div>
        <h1 style="font-size:20px;font-weight:700;color:#E7E9EA;margin:0 0 8px 0;">
          ${title}
        </h1>
        <p style="font-size:14px;line-height:1.5;color:#71767B;margin:0 0 20px 0;">
          ${subtitle}
        </p>
        <div style="background:#000000;border:1px solid #2F3336;border-radius:10px;padding:16px;text-align:center;margin-bottom:20px;">
          <span style="font-family:monospace;font-size:28px;font-weight:700;letter-spacing:8px;color:#1D9BF0;">
            ${otp}
          </span>
        </div>
        <p style="font-size:12px;line-height:1.5;color:#71767B;margin:0;">
          ${footerNote}
        </p>
      </div>
    </div>
  `;
}

async function sendOtpEmail({ to, subject, title, subtitle, otp, footerNote }) {
  if (!isEmailConfigured()) {
    if (env.NODE_ENV === 'production') {
      throw new AppError(
        'Email service is not configured on the server. Set SMTP_HOST, SMTP_USER, and SMTP_PASS.',
        503,
        'EMAIL_NOT_CONFIGURED'
      );
    }

    console.log(`[DEV OTP] ${subject} -> ${to}: ${otp}`);
    return { sentVia: 'console', devOtp: otp };
  }

  try {
    const transporter = getTransporter();
    await transporter.sendMail({
      from: env.SMTP_FROM,
      to,
      subject,
      text: `${title}\n\n${subtitle}\n\nYour 6-digit OTP: ${otp}\n\n${footerNote}`,
      html: buildOtpEmailHtml({ title, subtitle, otp, footerNote }),
    });
    return { sentVia: 'smtp' };
  } catch (error) {
    throw new AppError(
      `Failed to send OTP email: ${error.message}`,
      502,
      'EMAIL_SEND_FAILED'
    );
  }
}

export async function sendVerificationOtpEmail({ to, name, otp }) {
  return sendOtpEmail({
    to,
    subject: 'Verify your TempoStudy email address',
    title: 'Verify your email',
    subtitle: `Hi ${name || 'there'}, enter this 6-digit code in TempoStudy to verify your email address.`,
    otp,
    footerNote:
      'This code expires in 10 minutes. If you did not create a TempoStudy account, you can safely ignore this email.',
  });
}

export async function sendPasswordResetOtpEmail({ to, name, otp }) {
  return sendOtpEmail({
    to,
    subject: 'Your TempoStudy password reset OTP',
    title: 'Reset your password',
    subtitle: `Hi ${name || 'there'}, use this 6-digit verification code to reset your TempoStudy password.`,
    otp,
    footerNote:
      'This code expires in 10 minutes. If you did not request a password reset, please ignore this email.',
  });
}

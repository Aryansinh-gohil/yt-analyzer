import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Eye, EyeOff, KeyRound, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { authService } from '../services/authService';
import YLogo from '../components/YLogo';
import OtpVerificationStep from '../components/OtpVerificationStep';

export default function Login() {
  const { isAuthenticated, login, verifyEmail } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/dashboard';

  // mode: 'login' | 'verify_email' | 'forgot_email' | 'forgot_reset'
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({
    email: '',
    password: '',
    rememberMe: true,
  });
  const [otp, setOtp] = useState('');
  const [resetPasswords, setResetPasswords] = useState({
    newPassword: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [devOtp, setDevOtp] = useState('');

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  const switchMode = (nextMode) => {
    setError('');
    setOtp('');
    setDevOtp('');
    setMode(nextMode);
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!form.password) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      await login({
        email: form.email.trim(),
        password: form.password,
        rememberMe: form.rememberMe,
      });
      showToast('Welcome back!', 'success');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      if (err.code === 'EMAIL_NOT_VERIFIED') {
        setOtp('');
        setDevOtp(err.data?.devOtp || '');
        setCooldown(60);
        setMode('verify_email');
        showToast('Please verify your email with the OTP sent to your inbox.', 'info');
      } else {
        setError(err.message || 'Unable to log in. Please check your credentials.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyEmailSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!/^\d{6}$/.test(otp.trim())) {
      setError('Please enter the 6-digit OTP sent to your email.');
      return;
    }

    setSubmitting(true);
    try {
      await verifyEmail({
        email: form.email.trim(),
        otp: otp.trim(),
        rememberMe: form.rememberMe,
      });
      showToast('Email verified! Welcome to TempoStudy.', 'success');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid or expired verification OTP.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    setError('');
    setResending(true);
    try {
      const data = await authService.resendVerificationOtp({
        email: form.email.trim(),
      });
      setDevOtp(data.devOtp || '');
      setCooldown(60);
      showToast(data.message || 'Verification OTP resent.', 'success');
    } catch (err) {
      setError(err.message || 'Could not resend OTP.');
    } finally {
      setResending(false);
    }
  };

  const handleForgotEmailSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await authService.forgotPassword({
        email: form.email.trim(),
      });
      setOtp('');
      setResetPasswords({ newPassword: '', confirmPassword: '' });
      setDevOtp(data.devOtp || '');
      setCooldown(60);
      setMode('forgot_reset');
      showToast('Password reset OTP sent to your email.', 'success');
    } catch (err) {
      setError(err.message || 'Could not send reset OTP.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendResetOtp = async () => {
    setError('');
    setResending(true);
    try {
      const data = await authService.forgotPassword({
        email: form.email.trim(),
      });
      setDevOtp(data.devOtp || '');
      setCooldown(60);
      showToast('New password reset OTP sent.', 'success');
    } catch (err) {
      setError(err.message || 'Could not resend reset OTP.');
    } finally {
      setResending(false);
    }
  };

  const handleResetPasswordSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!/^\d{6}$/.test(otp.trim())) {
      setError('Please enter the 6-digit OTP sent to your email.');
      return;
    }
    if (resetPasswords.newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (resetPasswords.newPassword !== resetPasswords.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await authService.resetPassword({
        email: form.email.trim(),
        otp: otp.trim(),
        newPassword: resetPasswords.newPassword,
        confirmPassword: resetPasswords.confirmPassword,
      });
      showToast(
        data.message || 'Password reset successfully. You can now sign in.',
        'success'
      );
      setForm((f) => ({ ...f, password: '' }));
      setResetPasswords({ newPassword: '', confirmPassword: '' });
      switchMode('login');
    } catch (err) {
      setError(err.message || 'Could not reset password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-[#E7E9EA] flex flex-col justify-center px-4 py-12">
      <div className="mx-auto w-full max-w-[420px]">
        <div className="flex items-center justify-center gap-2.5 mb-6">
          <div className="w-10 h-10 rounded-full flex items-center justify-center text-[#E7E9EA]">
            <YLogo className="w-7 h-7" />
          </div>
          <span className="text-[20px] font-bold tracking-tight text-[#E7E9EA]">
            TempoStudy
          </span>
        </div>

        <div className="rounded-xl border border-[#2F3336] bg-[#16181C] p-6">
          {mode === 'login' && (
            <>
              <div className="mb-5">
                <h1 className="text-x-main text-[#E7E9EA]">Sign in to TempoStudy</h1>
                <p className="text-[13px] text-[#71767B] mt-1">
                  Plan YouTube playlists by chapter, speed, and watch progress.
                </p>
              </div>

              {error && (
                <div className="mb-4 rounded-lg border border-[#F4212E]/40 bg-[#F4212E]/10 px-3.5 py-2.5 text-[13px] text-[#F4212E]">
                  {error}
                </div>
              )}

              <form onSubmit={handleLoginSubmit} className="space-y-4" noValidate>
                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-[13px] font-medium text-[#E7E9EA] mb-1.5"
                  >
                    Email address
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    value={form.email}
                    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                    placeholder="you@university.edu"
                    className="x-input"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="login-password"
                      className="block text-[13px] font-medium text-[#E7E9EA]"
                    >
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => switchMode('forgot_email')}
                      className="text-[13px] font-medium text-[#1D9BF0] hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={form.password}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, password: e.target.value }))
                      }
                      placeholder="Enter your password"
                      className="x-input pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#71767B] hover:text-[#E7E9EA]"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="pt-0.5">
                  <label className="inline-flex items-center gap-2 text-[13px] text-[#71767B] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={form.rememberMe}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, rememberMe: e.target.checked }))
                      }
                      className="h-4 w-4 rounded border-[#2F3336] bg-black text-[#1D9BF0] focus:ring-[#1D9BF0]"
                    />
                    Remember me for 30 days
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="x-btn-primary w-full py-2.5"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Signing in...
                    </>
                  ) : (
                    <>
                      Sign in
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              <p className="mt-5 pt-4 border-t border-[#2F3336] text-center text-[13px] text-[#71767B]">
                Don&apos;t have an account?{' '}
                <Link
                  to="/register"
                  className="text-[#1D9BF0] hover:underline font-medium"
                >
                  Create one
                </Link>
              </p>
            </>
          )}

          {mode === 'verify_email' && (
            <OtpVerificationStep
              email={form.email.trim()}
              title="Verify your email"
              subtitle="Enter the 6-digit verification code sent to"
              otp={otp}
              onOtpChange={setOtp}
              onSubmit={handleVerifyEmailSubmit}
              onResend={handleResendVerification}
              onBack={() => switchMode('login')}
              backLabel="Back to sign in"
              submitLabel="Verify & Sign in"
              submitting={submitting}
              resending={resending}
              cooldown={cooldown}
              error={error}
              devOtp={devOtp}
            />
          )}

          {mode === 'forgot_email' && (
            <>
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#71767B] hover:text-[#E7E9EA] mb-4 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to sign in
              </button>

              <div className="mb-5">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#1D9BF0]/15 text-[12px] font-semibold text-[#1D9BF0] mb-2.5">
                  <KeyRound className="w-3.5 h-3.5" />
                  Reset Password
                </div>
                <h1 className="text-x-main text-[#E7E9EA]">Forgot your password?</h1>
                <p className="text-[13px] text-[#71767B] mt-1">
                  Enter your registered email address and we&apos;ll send a 6-digit
                  OTP to reset your password.
                </p>
              </div>

              {error && (
                <div className="mb-4 rounded-lg border border-[#F4212E]/40 bg-[#F4212E]/10 px-3.5 py-2.5 text-[13px] text-[#F4212E]">
                  {error}
                </div>
              )}

              <form onSubmit={handleForgotEmailSubmit} className="space-y-4" noValidate>
                <div>
                  <label
                    htmlFor="reset-email"
                    className="block text-[13px] font-medium text-[#E7E9EA] mb-1.5"
                  >
                    Email address
                  </label>
                  <input
                    id="reset-email"
                    type="email"
                    autoComplete="email"
                    value={form.email}
                    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                    placeholder="you@university.edu"
                    className="x-input"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="x-btn-primary w-full py-2.5"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Sending OTP...
                    </>
                  ) : (
                    <>
                      Send Reset OTP
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            </>
          )}

          {mode === 'forgot_reset' && (
            <OtpVerificationStep
              email={form.email.trim()}
              title="Reset your password"
              subtitle="Enter the 6-digit OTP sent to"
              otp={otp}
              onOtpChange={setOtp}
              onSubmit={handleResetPasswordSubmit}
              onResend={handleResendResetOtp}
              onBack={() => switchMode('forgot_email')}
              backLabel="Change email"
              submitLabel="Reset Password"
              submitting={submitting}
              resending={resending}
              cooldown={cooldown}
              error={error}
              devOtp={devOtp}
            >
              <div>
                <label
                  htmlFor="new-password"
                  className="block text-[13px] font-medium text-[#E7E9EA] mb-1.5"
                >
                  New password
                </label>
                <div className="relative">
                  <input
                    id="new-password"
                    type={showResetPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={resetPasswords.newPassword}
                    onChange={(e) =>
                      setResetPasswords((p) => ({ ...p, newPassword: e.target.value }))
                    }
                    placeholder="At least 6 characters"
                    className="x-input pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowResetPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#71767B] hover:text-[#E7E9EA]"
                    aria-label={showResetPassword ? 'Hide password' : 'Show password'}
                  >
                    {showResetPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="confirm-new-password"
                  className="block text-[13px] font-medium text-[#E7E9EA] mb-1.5"
                >
                  Confirm new password
                </label>
                <input
                  id="confirm-new-password"
                  type={showResetPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={resetPasswords.confirmPassword}
                  onChange={(e) =>
                    setResetPasswords((p) => ({
                      ...p,
                      confirmPassword: e.target.value,
                    }))
                  }
                  placeholder="Re-enter new password"
                  className="x-input"
                />
              </div>
            </OtpVerificationStep>
          )}
        </div>
      </div>
    </div>
  );
}

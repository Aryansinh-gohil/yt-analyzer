import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { authService } from '../services/authService';
import YLogo from '../components/YLogo';
import OtpVerificationStep from '../components/OtpVerificationStep';

export default function Register() {
  const { isAuthenticated, register, verifyEmail } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState('form'); // 'form' | 'verify_email'
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    gender: '',
    birthDate: '',
    password: '',
    confirmPassword: '',
  });
  const [otp, setOtp] = useState('');
  const [devOtp, setDevOtp] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [resending, setResending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.name.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (form.phone.trim() && !/^[+]?[\d\s\-()]{7,20}$/.test(form.phone.trim())) {
      setError('Please enter a valid phone number (7–20 digits).');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        gender: form.gender,
        birthDate: form.birthDate,
        password: form.password,
        confirmPassword: form.confirmPassword,
      });

      if (data.requiresVerification) {
        setOtp('');
        setDevOtp(data.devOtp || '');
        setCooldown(60);
        setStep('verify_email');
        showToast('Verification OTP sent to your email.', 'success');
      } else {
        showToast('Account created successfully!', 'success');
        navigate('/dashboard', { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Registration failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifySubmit = async (e) => {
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
        rememberMe: true,
      });
      showToast('Email verified! Welcome to TempoStudy.', 'success');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid or expired verification OTP.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    setError('');
    setResending(true);
    try {
      const data = await authService.resendVerificationOtp({
        email: form.email.trim(),
      });
      setDevOtp(data.devOtp || '');
      setCooldown(60);
      showToast(data.message || 'New verification OTP sent.', 'success');
    } catch (err) {
      setError(err.message || 'Could not resend OTP.');
    } finally {
      setResending(false);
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
          {step === 'verify_email' ? (
            <OtpVerificationStep
              email={form.email.trim()}
              title="Verify your email"
              subtitle="Enter the 6-digit verification code sent to"
              otp={otp}
              onOtpChange={setOtp}
              onSubmit={handleVerifySubmit}
              onResend={handleResend}
              onBack={() => {
                setError('');
                setStep('form');
              }}
              backLabel="Edit details"
              submitLabel="Verify & Continue"
              submitting={submitting}
              resending={resending}
              cooldown={cooldown}
              error={error}
              devOtp={devOtp}
            />
          ) : (
            <>
              <div className="mb-5">
                <h1 className="text-x-main text-[#E7E9EA]">Create your account</h1>
                <p className="text-[13px] text-[#71767B] mt-1">
                  Track playlist chapters, study speeds, and personal watch progress.
                </p>
              </div>

              {error && (
                <div className="mb-4 rounded-lg border border-[#F4212E]/40 bg-[#F4212E]/10 px-3.5 py-2.5 text-[13px] text-[#F4212E]">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
                <div>
                  <label
                    htmlFor="reg-name"
                    className="block text-[13px] font-medium text-[#E7E9EA] mb-1.5"
                  >
                    Full name
                  </label>
                  <input
                    id="reg-name"
                    type="text"
                    autoComplete="name"
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="Aarav Patel"
                    className="x-input"
                  />
                </div>

                <div>
                  <label
                    htmlFor="reg-email"
                    className="block text-[13px] font-medium text-[#E7E9EA] mb-1.5"
                  >
                    Email address
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    autoComplete="email"
                    value={form.email}
                    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                    placeholder="you@university.edu"
                    className="x-input"
                  />
                </div>

                <div>
                  <label
                    htmlFor="reg-phone"
                    className="block text-[13px] font-medium text-[#E7E9EA] mb-1.5"
                  >
                    Phone number <span className="text-[#71767B] font-normal">(optional)</span>
                  </label>
                  <input
                    id="reg-phone"
                    type="tel"
                    autoComplete="tel"
                    value={form.phone}
                    onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                    placeholder="+91 98765 43210"
                    className="x-input"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="reg-gender"
                      className="block text-[13px] font-medium text-[#E7E9EA] mb-1.5"
                    >
                      Gender <span className="text-[#71767B] font-normal">(optional)</span>
                    </label>
                    <select
                      id="reg-gender"
                      value={form.gender}
                      onChange={(e) => setForm((f) => ({ ...f, gender: e.target.value }))}
                      className="x-input"
                    >
                      <option value="" className="bg-black">
                        Select gender
                      </option>
                      <option value="male" className="bg-black">
                        Male
                      </option>
                      <option value="female" className="bg-black">
                        Female
                      </option>
                      <option value="non-binary" className="bg-black">
                        Non-binary
                      </option>
                      <option value="prefer-not-to-say" className="bg-black">
                        Prefer not to say
                      </option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="reg-birthdate"
                      className="block text-[13px] font-medium text-[#E7E9EA] mb-1.5"
                    >
                      Birth date <span className="text-[#71767B] font-normal">(optional)</span>
                    </label>
                    <input
                      id="reg-birthdate"
                      type="date"
                      max={new Date().toISOString().split('T')[0]}
                      value={form.birthDate}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, birthDate: e.target.value }))
                      }
                      className="x-input [color-scheme:dark]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-password"
                    className="block text-[13px] font-medium text-[#E7E9EA] mb-1.5"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="reg-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={form.password}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, password: e.target.value }))
                      }
                      placeholder="At least 6 characters"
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

                <div>
                  <label
                    htmlFor="reg-confirm"
                    className="block text-[13px] font-medium text-[#E7E9EA] mb-1.5"
                  >
                    Confirm password
                  </label>
                  <input
                    id="reg-confirm"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={form.confirmPassword}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, confirmPassword: e.target.value }))
                    }
                    placeholder="Re-enter password"
                    className="x-input"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="x-btn-primary w-full py-2.5 mt-1"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Creating account...
                    </>
                  ) : (
                    <>
                      Create account
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              <p className="mt-5 pt-4 border-t border-[#2F3336] text-center text-[13px] text-[#71767B]">
                Already have an account?{' '}
                <Link
                  to="/login"
                  className="text-[#1D9BF0] hover:underline font-medium"
                >
                  Sign in
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

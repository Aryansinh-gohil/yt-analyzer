import { ArrowLeft, ArrowRight, Loader2, MailCheck, RefreshCw } from 'lucide-react';

export default function OtpVerificationStep({
  email,
  title,
  subtitle,
  otp,
  onOtpChange,
  onSubmit,
  onResend,
  onBack,
  backLabel = 'Back',
  submitLabel = 'Verify OTP',
  submitting = false,
  resending = false,
  cooldown = 0,
  error = '',
  devOtp = '',
  children,
}) {
  return (
    <div>
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#71767B] hover:text-[#E7E9EA] mb-4 transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        {backLabel}
      </button>

      <div className="mb-5">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#1D9BF0]/15 text-[12px] font-semibold text-[#1D9BF0] mb-2.5">
          <MailCheck className="w-3.5 h-3.5" />
          OTP Verification
        </div>
        <h1 className="text-x-main text-[#E7E9EA]">{title}</h1>
        <p className="text-[13px] text-[#71767B] mt-1">
          {subtitle}{' '}
          <span className="text-[#E7E9EA] font-medium break-all">{email}</span>
        </p>
      </div>

      {devOtp && (
        <div className="mb-4 rounded-lg border border-[#1D9BF0]/40 bg-[#1D9BF0]/10 px-3.5 py-2.5 text-[12px] text-[#E7E9EA]">
          SMTP is not configured in development. Test OTP:{' '}
          <strong className="font-mono text-[#1D9BF0] tracking-wider">
            {devOtp}
          </strong>
        </div>
      )}

      {error && (
        <div className="mb-4 rounded-lg border border-[#F4212E]/40 bg-[#F4212E]/10 px-3.5 py-2.5 text-[13px] text-[#F4212E]">
          {error}
        </div>
      )}

      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <div>
          <label
            htmlFor="otp-code"
            className="block text-[13px] font-medium text-[#E7E9EA] mb-1.5"
          >
            6-digit verification code
          </label>
          <input
            id="otp-code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={otp}
            onChange={(e) =>
              onOtpChange(e.target.value.replace(/\D/g, '').slice(0, 6))
            }
            placeholder="000000"
            className="x-input text-center font-mono text-[20px] font-bold tracking-[0.35em] py-3"
          />
        </div>

        {children}

        <button
          type="submit"
          disabled={submitting}
          className="x-btn-primary w-full py-2.5"
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Verifying...
            </>
          ) : (
            <>
              {submitLabel}
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>

      <div className="mt-4 pt-4 border-t border-[#2F3336] flex items-center justify-between text-[13px]">
        <span className="text-[#71767B]">Didn&apos;t receive the code?</span>
        <button
          type="button"
          onClick={onResend}
          disabled={resending || cooldown > 0}
          className="inline-flex items-center gap-1.5 font-semibold text-[#1D9BF0] hover:underline disabled:text-[#71767B] disabled:no-underline disabled:cursor-not-allowed"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`} />
          {cooldown > 0
            ? `Resend in ${cooldown}s`
            : resending
            ? 'Sending...'
            : 'Resend OTP'}
        </button>
      </div>
    </div>
  );
}

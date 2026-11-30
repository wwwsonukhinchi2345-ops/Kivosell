import { ArrowRight, CheckCircle2 } from 'lucide-react';
import type { OtpVerificationPayload } from '../../types/auth';
import { KivoSellLogo } from '../brand/KivoSellLogo';
import { PrimaryButton } from '../ui/PrimaryButton';

interface AuthSuccessViewProps {
  verification: OtpVerificationPayload;
  onGoToSignIn: () => void;
  onGoToOnboarding: () => void;
  onGoToDashboard?: () => void;
}

export function AuthSuccessView({
  verification,
  onGoToSignIn,
  onGoToOnboarding,
  onGoToDashboard,
}: AuthSuccessViewProps) {
  const isRecovery = verification.mode === 'recovery';
  const isLogin = verification.mode === 'login';
  const providerLabel =
    verification.provider === 'truecaller' ? 'Truecaller' : 'WhatsApp';

  return (
    <div className="relative flex min-h-dvh w-full flex-col overflow-x-hidden bg-[#050B18] text-white">
      <div
        className="pointer-events-none fixed inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <div className="absolute -top-44 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-gradient-to-b from-[#1261FF]/18 via-[#00C6E8]/8 to-transparent blur-3xl" />
        <div className="absolute -bottom-48 left-1/2 h-[320px] w-[520px] -translate-x-1/2 rounded-full bg-[#00C6E8]/8 blur-3xl" />
      </div>

      <main className="pb-safe pt-safe relative z-10 flex flex-1 flex-col items-center justify-center px-4 py-8 sm:px-6">
        <div className="w-full max-w-[440px] rounded-[22px] sm:rounded-3xl border border-[#1B2E52] bg-[#091224]/95 px-5 py-7 sm:px-8 sm:py-9 shadow-[0_24px_80px_-20px_rgba(2,8,23,0.95)]">
          <div className="mb-6 flex flex-col items-center text-center">
            <KivoSellLogo size="md" showWordmark={false} />

            <div className="mt-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#00C6E8]/35 bg-gradient-to-r from-[#1261FF]/20 to-[#00C6E8]/20 text-[#00C6E8]">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            </div>

            <h1 className="mt-4 font-display text-2xl sm:text-[26px] font-bold tracking-tight text-white text-balance">
              {isRecovery
                ? 'Account Access Restored'
                : isLogin
                  ? 'Signed In Successfully'
                  : 'Verification Successful'}
            </h1>
            <p className="mt-2 text-sm sm:text-[15px] leading-relaxed text-[#94A3B8]">
              {isRecovery
                ? 'Your WhatsApp number has been verified. You can now sign in to your KivoSell account.'
                : isLogin
                  ? `Your ${providerLabel} OTP verification is complete. Welcome back to your KivoSell account.`
                  : `Your ${providerLabel} OTP verification is complete. Continue to set up your business profile.`}
            </p>
          </div>

          <div className="mb-6 divide-y divide-[#172848] rounded-2xl border border-[#1B2E52] bg-[#0D1729] px-4 text-sm">
            {!isRecovery && !isLogin && verification.companyName && (
              <div className="flex items-center justify-between gap-4 py-3">
                <span className="text-[#94A3B8]">Brand / Company</span>
                <span className="font-semibold text-white truncate">
                  {verification.companyName}
                </span>
              </div>
            )}
            {isLogin && (
              <div className="flex items-center justify-between gap-4 py-3">
                <span className="text-[#94A3B8]">Account Status</span>
                <span className="font-semibold text-white">
                  Existing Registered User
                </span>
              </div>
            )}
            <div className="flex items-center justify-between gap-4 py-3">
              <span className="text-[#94A3B8]">Auth Method</span>
              <span className="font-semibold text-white">{providerLabel}</span>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <span className="text-[#94A3B8]">Verified Number</span>
              <span className="font-semibold tabular-nums text-[#00C6E8]">
                {verification.e164Phone}
              </span>
            </div>
          </div>

          <div className="space-y-3">
            {isRecovery ? (
              <PrimaryButton
                onClick={onGoToSignIn}
                className="from-[#1261FF] via-[#0B8DF7] to-[#00C6E8]"
              >
                <span>Back to Sign In</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </PrimaryButton>
            ) : isLogin ? (
              <PrimaryButton
                onClick={onGoToDashboard}
                className="from-[#1261FF] via-[#0B8DF7] to-[#00C6E8]"
              >
                <span>Continue to Dashboard</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </PrimaryButton>
            ) : (
              <>
                <PrimaryButton
                  onClick={onGoToOnboarding}
                  className="from-[#1261FF] via-[#0B8DF7] to-[#00C6E8]"
                >
                  <span>Continue to Business Onboarding</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </PrimaryButton>
                <button
                  type="button"
                  onClick={onGoToSignIn}
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl text-sm font-medium text-[#94A3B8] transition-colors hover:bg-white/5 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8]"
                >
                  Back to Sign In
                </button>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

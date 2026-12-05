import { useState } from 'react';
import { AuthUtilityModal } from '../components/auth/AuthUtilityModal';
import { SignupForm } from '../components/auth/SignupForm';
import { SignupHeader } from '../components/auth/SignupHeader';
import { KivoSellLogo } from '../components/brand/KivoSellLogo';
import type { AuthUtilityView } from '../types/auth';

interface SignupPageProps {
  initialCompanyName?: string;
  onContinue: (companyName: string) => void;
  onPhoneSignup?: (payload: import('../types/auth').AuthSubmissionPayload) => void;
  onForgotLogin?: () => void;
  onSignIn?: () => void;
}

export function SignupPage({
  initialCompanyName,
  onContinue,
  onPhoneSignup,
  onForgotLogin,
  onSignIn,
}: SignupPageProps) {
  const [activeModal, setActiveModal] = useState<AuthUtilityView>(null);

  return (
    <div className="relative flex min-h-dvh w-full flex-col overflow-x-hidden bg-[#050B18] text-slate-50">
      {/* Subtle architectural dark navy & blue-cyan ambient depth */}
      <div
        className="pointer-events-none fixed inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <div className="absolute -top-40 left-1/2 h-[420px] w-[680px] -translate-x-1/2 rounded-full bg-gradient-to-b from-[#1261FF]/14 via-[#00C6E8]/8 to-transparent blur-3xl" />
        <div className="absolute -bottom-48 left-1/2 h-[320px] w-[520px] -translate-x-1/2 rounded-full bg-[#00C6E8]/6 blur-3xl" />
      </div>

      {/* Top Row: Top-left Forgot Login | Top-right Existing User? Sign In */}
      <div className="relative z-10">
        <SignupHeader
          onForgotLoginClick={() => {
            if (onForgotLogin) {
              onForgotLogin();
              return;
            }
            setActiveModal('forgot-login');
          }}
          onSignInClick={() => {
            if (onSignIn) {
              onSignIn();
              return;
            }
            setActiveModal('sign-in');
          }}
        />
      </div>

      {/* Centered Signup Workspace */}
      <main className="pb-safe relative z-10 flex flex-1 flex-col items-center justify-center px-5 py-8 sm:px-8 sm:py-12">
        <div className="w-full max-w-[430px] sm:max-w-[460px] sm:rounded-3xl sm:border sm:border-[#162238] sm:bg-[#081020]/90 sm:p-9 sm:shadow-[0_24px_80px_-24px_rgba(2,8,23,0.95)]">
          {/* Center Brand Logo, Name & Tagline */}
          <div className="mb-9 sm:mb-10">
            <KivoSellLogo size="lg" showWordmark />
          </div>

          {/* Signup Input & CTA */}
          <SignupForm
            initialCompanyName={initialCompanyName}
            onContinue={onContinue}
            onPhoneSignup={onPhoneSignup}
          />
        </div>
      </main>

      <AuthUtilityModal
        activeView={activeModal}
        submittedPayload={null}
        onClose={() => setActiveModal(null)}
      />
    </div>
  );
}

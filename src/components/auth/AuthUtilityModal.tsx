import { CheckCircle2, HelpCircle, LogIn, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { AuthSubmissionPayload, AuthUtilityView } from '../../types/auth';
import { formatNationalNumberPreview } from '../../utils/phone';
import { PrimaryButton } from '../ui/PrimaryButton';
import { RoundedInput } from '../ui/RoundedInput';

interface AuthUtilityModalProps {
  activeView: AuthUtilityView;
  submittedPayload: AuthSubmissionPayload | null;
  onClose: () => void;
}

export function AuthUtilityModal({
  activeView,
  submittedPayload,
  onClose,
}: AuthUtilityModalProps) {
  const [recoveryInput, setRecoveryInput] = useState('');
  const [recoverySubmitted, setRecoverySubmitted] = useState(false);

  useEffect(() => {
    setRecoveryInput('');
    setRecoverySubmitted(false);
  }, [activeView]);

  useEffect(() => {
    if (!activeView) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeView, onClose]);

  if (!activeView) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={onClose}
    >
      <div
        className="pb-safe relative w-full max-w-md rounded-t-3xl border border-[#1B2A45] bg-[#091223] p-6 shadow-2xl sm:rounded-3xl sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile bottom-sheet drag indicator */}
        <div
          className="mx-auto mb-5 h-1.5 w-10 rounded-full bg-slate-700/80 sm:hidden"
          aria-hidden="true"
        />

        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-800/70 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
        >
          <X className="h-5 w-5" />
        </button>

        {activeView === 'otp-preview' && submittedPayload && (
          <div className="space-y-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-500/15 text-cyan-400">
              <CheckCircle2 className="h-6 w-6" />
            </div>

            <div>
              <h2
                id="auth-modal-title"
                className="font-display text-xl font-bold text-white"
              >
                Ready for OTP Verification
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
                Your signup details are validated. OTP delivery and account creation will connect once authentication is added.
              </p>
            </div>

            <div className="space-y-3 rounded-2xl border border-[#1B2A45] bg-[#060C18] p-4 text-sm">
              <div className="flex items-center justify-between gap-4">
                <span className="text-slate-400">Brand / Company</span>
                <span className="font-semibold text-white truncate">
                  {submittedPayload.companyName}
                </span>
              </div>
              <div className="h-px bg-[#152238]" />
              <div className="flex items-center justify-between gap-4">
                <span className="text-slate-400">Mobile Number</span>
                <span className="font-semibold tabular-nums text-cyan-300">
                  {submittedPayload.dialCode}{' '}
                  {formatNationalNumberPreview(
                    submittedPayload.nationalNumber,
                    submittedPayload.dialCode
                  )}
                </span>
              </div>
            </div>

            <PrimaryButton onClick={onClose}>Edit Signup Details</PrimaryButton>
          </div>
        )}

        {activeView === 'forgot-login' && (
          <div className="space-y-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-500/15 text-sky-400">
              <HelpCircle className="h-6 w-6" />
            </div>

            <div>
              <h2
                id="auth-modal-title"
                className="font-display text-xl font-bold text-white"
              >
                Forgot Login
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
                Enter your registered mobile number or store name to preview account recovery options.
              </p>
            </div>

            {recoverySubmitted ? (
              <div className="space-y-4">
                <div className="rounded-2xl border border-cyan-500/25 bg-cyan-500/10 p-4 text-sm text-cyan-100">
                  Recovery instructions preview prepared for{' '}
                  <span className="font-semibold">{recoveryInput}</span>.
                </div>
                <PrimaryButton onClick={onClose}>Back to Sign Up</PrimaryButton>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (recoveryInput.trim()) {
                    setRecoverySubmitted(true);
                  }
                }}
                className="space-y-4"
              >
                <RoundedInput
                  id="recovery-identifier"
                  label="Registered Mobile or Brand Name"
                  placeholder="e.g. +91 98765 43210"
                  value={recoveryInput}
                  onChange={(e) => setRecoveryInput(e.target.value)}
                />
                <PrimaryButton type="submit" disabled={!recoveryInput.trim()}>
                  Continue
                </PrimaryButton>
              </form>
            )}
          </div>
        )}

        {activeView === 'sign-in' && (
          <div className="space-y-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-500/15 text-blue-400">
              <LogIn className="h-6 w-6" />
            </div>

            <div>
              <h2
                id="auth-modal-title"
                className="font-display text-xl font-bold text-white"
              >
                Existing User Sign In
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
                This screen is currently focused on KivoSell Sign Up. The Sign In screen will be added in the next step.
              </p>
            </div>

            <PrimaryButton onClick={onClose}>Return to Sign Up</PrimaryButton>
          </div>
        )}
      </div>
    </div>
  );
}

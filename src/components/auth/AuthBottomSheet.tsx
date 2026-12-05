import type { User } from '@supabase/supabase-js';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  Mail,
  MailCheck,
  Store,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  requestPasswordResetEmail,
  resendSignupConfirmationEmail,
  signInWithEmail,
  signUpWithEmailCompany,
} from '../../services/companiesService';
import type { AuthProvider } from '../../types/auth';
import { getTeamInviteContext } from '../../utils/teamInviteContext';
import { TruecallerLogo, WhatsAppLogo } from '../brand/AuthProviderLogos';
import { PrimaryButton } from '../ui/PrimaryButton';
import { RoundedInput } from '../ui/RoundedInput';

export type AuthSheetMode = 'signup' | 'signin' | null;

interface AuthBottomSheetProps {
  mode: AuthSheetMode;
  authenticatingProvider?: AuthProvider | null;
  initialCompanyName?: string;
  pendingCompanyName?: string;
  onClose: () => void;
  onSelectWhatsApp: (mode: 'signup' | 'signin') => void;
  onSelectTruecaller: (mode: 'signup' | 'signin') => void;
  onEmailAuthSuccess?: (payload: {
    mode: 'signup' | 'signin';
    user: User;
    companyName: string;
  }) => void;
  onPendingConfirmationCreated?: (payload: {
    email: string;
    companyName: string;
  }) => void;
}

export function AuthBottomSheet({
  mode,
  authenticatingProvider = null,
  initialCompanyName = '',
  pendingCompanyName = '',
  onClose,
  onSelectWhatsApp,
  onSelectTruecaller,
  onEmailAuthSuccess,
  onPendingConfirmationCreated,
}: AuthBottomSheetProps) {
  const [sheetView, setSheetView] = useState<
    'providers' | 'email' | 'confirm-email' | 'forgot-password'
  >('providers');
  const [emailMode, setEmailMode] = useState<'signup' | 'signin'>('signup');
  const [companyName, setCompanyName] = useState(initialCompanyName);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState<string | undefined>(undefined);
  const [passwordError, setPasswordError] = useState<string | undefined>(
    undefined
  );
  const [companyError, setCompanyError] = useState<string | undefined>(
    undefined
  );
  const [submitError, setSubmitError] = useState<string>('');
  const [statusNotice, setStatusNotice] = useState<string>('');
  const [showResendConfirmation, setShowResendConfirmation] = useState(false);
  const [isEmailSubmitting, setIsEmailSubmitting] = useState(false);
  const [isResetSending, setIsResetSending] = useState(false);
  const [isResending, setIsResending] = useState(false);

  const isBusy =
    Boolean(authenticatingProvider) ||
    isEmailSubmitting ||
    isResetSending ||
    isResending;

  useEffect(() => {
    if (!mode) {
      setSheetView('providers');
      setSubmitError('');
      setStatusNotice('');
      setShowResendConfirmation(false);
      setEmailError(undefined);
      setPasswordError(undefined);
      setCompanyError(undefined);
      return;
    }

    setEmailMode(mode);
    setCompanyName(initialCompanyName);
    setSubmitError('');
    setStatusNotice('');
    setShowResendConfirmation(false);
    setEmailError(undefined);
    setPasswordError(undefined);
    setCompanyError(undefined);
  }, [mode, initialCompanyName]);

  useEffect(() => {
    if (!mode) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isBusy) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mode, isBusy, onClose]);

  if (!mode) return null;

  const isSignUp = mode === 'signup';
  const isTruecallerLoading = authenticatingProvider === 'truecaller';
  const isWhatsAppLoading = authenticatingProvider === 'whatsapp';

  const isInviteFlow = Boolean(getTeamInviteContext()?.isInviteFlow);

  const handleOpenEmailView = () => {
    if (isBusy) return;
    setEmailMode(mode);
    setCompanyName(initialCompanyName);
    setSubmitError('');
    setStatusNotice('');
    setShowResendConfirmation(false);
    setSheetView('email');
  };

  const handleEmailSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isBusy) return;

    setSubmitError('');
    setStatusNotice('');
    setShowResendConfirmation(false);

    const trimmedEmail = email.trim().toLowerCase();
    const trimmedCompany = isInviteFlow ? '' : companyName.trim();
    let hasError = false;

    if (emailMode === 'signup' && !isInviteFlow && trimmedCompany.length < 2) {
      setCompanyError('Enter your brand or company name (min 2 characters).');
      hasError = true;
    } else {
      setCompanyError(undefined);
    }

    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setEmailError('Enter a valid email address.');
      hasError = true;
    } else {
      setEmailError(undefined);
    }

    if (emailMode === 'signup' && password.length < 6) {
      setPasswordError('Password must be at least 6 characters.');
      hasError = true;
    } else if (emailMode === 'signin' && !password) {
      setPasswordError('Enter your password.');
      hasError = true;
    } else {
      setPasswordError(undefined);
    }

    if (hasError) return;

    setIsEmailSubmitting(true);

    if (emailMode === 'signup') {
      const result = await signUpWithEmailCompany({
        email: trimmedEmail,
        password,
        companyName: trimmedCompany,
        isInviteFlow,
      });
      setIsEmailSubmitting(false);

      if (!result.ok) {
        setSubmitError(result.error || 'Unable to sign up with email.');
        return;
      }

      if (result.needsEmailConfirmation) {
        onPendingConfirmationCreated?.({
          email: trimmedEmail,
          companyName: trimmedCompany,
        });
        setSheetView('confirm-email');
        return;
      }

      if (result.user && result.session) {
        onEmailAuthSuccess?.({
          mode: 'signup',
          user: result.user,
          companyName: result.company?.company_name || trimmedCompany,
        });
        return;
      }

      setSubmitError('Signup completed, but no session was returned.');
      return;
    }

    const result = await signInWithEmail({
      email: trimmedEmail,
      password,
      pendingCompanyName: pendingCompanyName || trimmedCompany,
    });
    setIsEmailSubmitting(false);

    if (!result.ok) {
      setSubmitError(result.error || 'Unable to sign in with email.');
      setShowResendConfirmation(Boolean(result.emailUnconfirmed));
      return;
    }

    if (result.user && result.session) {
      onEmailAuthSuccess?.({
        mode: 'signin',
        user: result.user,
        companyName:
          result.company?.company_name ||
          pendingCompanyName ||
          trimmedCompany ||
          '',
      });
    }
  };

  const handleResendConfirmation = async () => {
    if (isBusy || !email.trim()) return;
    setSubmitError('');
    setStatusNotice('');
    setIsResending(true);
    const res = await resendSignupConfirmationEmail(email.trim());
    setIsResending(false);
    if (!res.ok) {
      setSubmitError(res.error || 'Unable to resend confirmation email.');
      return;
    }
    setStatusNotice('Confirmation email sent again. Check your inbox.');
  };

  const handleForgotPasswordSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    if (isBusy) return;

    setSubmitError('');
    setStatusNotice('');

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setEmailError('Enter a valid email address.');
      return;
    }

    setEmailError(undefined);
    setIsResetSending(true);
    const res = await requestPasswordResetEmail(trimmedEmail);
    setIsResetSending(false);

    if (!res.ok) {
      setSubmitError(res.error || 'Unable to send password reset email.');
      return;
    }

    setStatusNotice(
      `Password reset link sent to ${trimmedEmail}. Check your inbox and open the link to set a new password.`
    );
  };

  const whatsAppButton = (
    <button
      key="whatsapp"
      type="button"
      disabled={isBusy}
      onClick={() => {
        setStatusNotice('');
        setSubmitError('Phone sign-in and sign-up are temporarily unavailable here until the secure Supabase phone-auth flow is completed. Please use email authentication.');
      }}
      className="flex h-14 w-full items-center justify-center gap-3 rounded-2xl bg-[#DCFCE7] px-6 font-display text-[15px] sm:text-base font-semibold text-[#14532D] shadow-sm transition-[transform,background-color,opacity] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-[#BBF7D0] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0F17] disabled:cursor-not-allowed disabled:opacity-75 whitespace-nowrap"
    >
      {isWhatsAppLoading ? (
        <>
          <Loader2
            className="h-5 w-5 shrink-0 animate-spin text-[#15803D]"
            aria-hidden="true"
          />
          <span>Connecting WhatsApp...</span>
        </>
      ) : (
        <>
          <WhatsAppLogo
            className="h-6 w-6 shrink-0 text-[#16A34A]"
            innerFill="#FFFFFF"
          />
          <span>
            {isSignUp ? 'Sign up with WhatsApp' : 'Sign in with WhatsApp'}
          </span>
        </>
      )}
    </button>
  );

  const truecallerButton = (
    <button
      key="truecaller"
      type="button"
      disabled={isBusy}
      onClick={() => {
        setStatusNotice('');
        setSubmitError('Truecaller authentication is temporarily unavailable until secure Supabase account linking is completed. Please use email authentication.');
      }}
      className="flex h-14 w-full items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white px-6 font-display text-[15px] sm:text-base font-semibold text-[#0F172A] shadow-sm transition-[transform,background-color,opacity] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-slate-100 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0087FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0F17] disabled:cursor-not-allowed disabled:opacity-75 whitespace-nowrap"
    >
      {isTruecallerLoading ? (
        <>
          <Loader2
            className="h-5 w-5 shrink-0 animate-spin text-[#0073E6]"
            aria-hidden="true"
          />
          <span>Connecting Truecaller...</span>
        </>
      ) : (
        <>
          <TruecallerLogo className="h-6 w-6 shrink-0" />
          <span>
            {isSignUp ? 'Sign up with ' : 'Sign in with '}
            <span className="font-bold text-[#0073E6]">Truecaller</span>
          </span>
        </>
      )}
    </button>
  );

  const emailOptionButton = (
    <button
      key="email"
      type="button"
      disabled={isBusy}
      onClick={handleOpenEmailView}
      className="flex h-14 w-full items-center justify-center gap-3 rounded-2xl border border-[#1B2E52] bg-[#0D1729] px-6 font-display text-[15px] sm:text-base font-semibold text-white shadow-sm transition-[transform,background-color,border-color,opacity] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-[#00C6E8]/60 hover:bg-[#13213B] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0F17] disabled:cursor-not-allowed disabled:opacity-75 whitespace-nowrap"
    >
      <Mail className="h-5 w-5 shrink-0 text-[#00C6E8]" aria-hidden="true" />
      <span>{isSignUp ? 'Sign up with Email' : 'Sign in with Email'}</span>
    </button>
  );

  return (
    <div
      className="animate-sheet-backdrop fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm sm:p-4 sm:pb-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-bottom-sheet-title"
      onClick={() => {
        if (!isBusy) onClose();
      }}
    >
      <div
        className="animate-sheet-up pb-safe relative w-full max-w-[460px] rounded-t-[28px] border-t border-white/12 bg-[#0B0F17] px-5 pt-3 pb-7 shadow-[0_-18px_60px_rgba(0,0,0,0.85)] sm:rounded-3xl sm:border sm:border-white/12 sm:px-7 sm:pb-8"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Drag Handle */}
        <div
          className="mx-auto mb-3 h-1.5 w-11 rounded-full bg-white/20"
          aria-hidden="true"
        />

        {/* Back & Close Actions */}
        <div className="mb-3 flex items-center justify-between">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => {
              if (sheetView === 'forgot-password') {
                setSheetView('email');
                setEmailMode('signin');
                setSubmitError('');
                setStatusNotice('');
                setEmailError(undefined);
              } else if (sheetView !== 'providers') {
                setSheetView('providers');
                setSubmitError('');
                setStatusNotice('');
                setShowResendConfirmation(false);
              } else {
                onClose();
              }
            }}
            aria-label="Back"
            className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-xl px-2 -ml-2 text-sm font-medium text-slate-400 transition-colors hover:bg-white/5 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] disabled:opacity-50"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            <span>Back</span>
          </button>

          <button
            type="button"
            disabled={isBusy}
            onClick={onClose}
            aria-label="Close"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl -mr-2 text-slate-400 transition-colors hover:bg-white/5 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] disabled:opacity-50"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {sheetView === 'providers' && (
          <>
            <h2
              id="auth-bottom-sheet-title"
              className="mb-6 text-center font-display text-xl sm:text-[22px] font-bold tracking-tight text-white text-balance"
            >
              {isSignUp
                ? 'Create your new account'
                : 'Sign in to your existing account'}
            </h2>

            <div className="space-y-3.5">
              {truecallerButton}
              {whatsAppButton}
              {emailOptionButton}
            </div>
          </>
        )}

        {sheetView === 'email' && (
          <form onSubmit={handleEmailSubmit} noValidate className="space-y-4">
            <div className="text-center">
              <h2
                id="auth-bottom-sheet-title"
                className="font-display text-xl sm:text-[22px] font-bold tracking-tight text-white text-balance"
              >
                {emailMode === 'signup'
                  ? 'Create account with Email'
                  : 'Sign in with Email'}
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-[#94A3B8]">
                {emailMode === 'signup'
                  ? isInviteFlow
                    ? 'Create your KivoSell account using your invited email address to review and accept your team invitation.'
                    : 'Your company profile will be saved securely to your KivoSell account.'
                  : 'Enter your registered email and password to access your store.'}
              </p>
            </div>

            {emailMode === 'signup' && !isInviteFlow && (
              <RoundedInput
                id="sheet-company-name"
                name="companyName"
                type="text"
                label="Brand or Company Name"
                placeholder="Enter your brand or company name"
                autoComplete="organization"
                value={companyName}
                onChange={(e) => {
                  setCompanyName(e.target.value);
                  if (companyError) setCompanyError(undefined);
                }}
                error={companyError}
                disabled={isBusy}
                leftIcon={<Store className="h-[18px] w-[18px]" />}
              />
            )}

            <RoundedInput
              id="sheet-auth-email"
              name="email"
              type="email"
              label="Email Address"
              placeholder="merchant@company.com"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (emailError) setEmailError(undefined);
                if (submitError) setSubmitError('');
                if (statusNotice) setStatusNotice('');
                if (showResendConfirmation) setShowResendConfirmation(false);
              }}
              error={emailError}
              disabled={isBusy}
              leftIcon={<Mail className="h-[18px] w-[18px]" />}
            />

            <div>
              <div className="relative">
                <RoundedInput
                  id="sheet-auth-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  label="Password"
                  placeholder={
                    emailMode === 'signup'
                      ? 'Minimum 6 characters'
                      : 'Enter your password'
                  }
                  autoComplete={
                    emailMode === 'signup' ? 'new-password' : 'current-password'
                  }
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (passwordError) setPasswordError(undefined);
                    if (submitError) setSubmitError('');
                    if (statusNotice) setStatusNotice('');
                    if (showResendConfirmation) setShowResendConfirmation(false);
                  }}
                  error={passwordError}
                  disabled={isBusy}
                  className="pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-[34px] flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition-colors hover:text-white"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>

              {emailMode === 'signin' && (
                <div className="mt-1.5 flex justify-end">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => {
                      setSubmitError('');
                      setStatusNotice('');
                      setShowResendConfirmation(false);
                      setEmailError(undefined);
                      setPasswordError(undefined);
                      setSheetView('forgot-password');
                    }}
                    className="inline-flex min-h-[36px] items-center rounded-lg px-1 text-xs font-semibold text-[#00C6E8] transition-colors hover:text-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] disabled:opacity-50"
                  >
                    Forgot Password?
                  </button>
                </div>
              )}
            </div>

            {statusNotice && (
              <div
                role="status"
                className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-medium leading-relaxed text-emerald-300"
              >
                {statusNotice}
              </div>
            )}

            {submitError && (
              <div
                role="alert"
                className="space-y-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium leading-relaxed text-rose-300"
              >
                <p>{submitError}</p>
                {showResendConfirmation && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={handleResendConfirmation}
                    className="font-semibold text-[#00C6E8] underline underline-offset-2 hover:text-cyan-300"
                  >
                    {isResending
                      ? 'Resending confirmation...'
                      : 'Resend confirmation email'}
                  </button>
                )}
              </div>
            )}

            <PrimaryButton
              type="submit"
              isLoading={isEmailSubmitting}
              className="from-[#1261FF] via-[#0B8DF7] to-[#00C6E8]"
            >
              {isEmailSubmitting ? (
                <>
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                  <span>
                    {emailMode === 'signup'
                      ? 'Creating Account...'
                      : 'Signing In...'}
                  </span>
                </>
              ) : (
                <span>
                  {emailMode === 'signup' ? 'Create Account' : 'Sign In'}
                </span>
              )}
            </PrimaryButton>

            <div className="pt-1 text-center">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => {
                  setSubmitError('');
                  setStatusNotice('');
                  setShowResendConfirmation(false);
                  setEmailMode((prev) =>
                    prev === 'signup' ? 'signin' : 'signup'
                  );
                }}
                className="text-xs font-semibold text-[#00C6E8] hover:text-cyan-300"
              >
                {emailMode === 'signup'
                  ? 'Already confirmed your email? Sign In'
                  : 'Need a new account? Sign Up'}
              </button>
            </div>
          </form>
        )}

        {sheetView === 'confirm-email' && (
          <div className="space-y-4 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#00C6E8]/35 bg-[#00C6E8]/15 text-[#00C6E8]">
              <MailCheck className="h-6 w-6" aria-hidden="true" />
            </div>

            <div>
              <h2
                id="auth-bottom-sheet-title"
                className="font-display text-xl font-bold text-white"
              >
                Confirm Your Email Address
              </h2>
              <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[#94A3B8]">
                We sent a confirmation link to{' '}
                <span className="font-semibold text-white">{email.trim()}</span>.
                Confirm your email and sign in to activate{' '}
                <span className="font-semibold text-[#00C6E8]">
                  {companyName.trim() || 'your company profile'}
                </span>
                .
              </p>
            </div>

            {statusNotice && (
              <div
                role="status"
                className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-medium text-emerald-300"
              >
                {statusNotice}
              </div>
            )}

            {submitError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-300"
              >
                {submitError}
              </div>
            )}

            <div className="space-y-2.5 pt-1">
              <PrimaryButton
                type="button"
                onClick={() => {
                  setSubmitError('');
                  setStatusNotice('');
                  setEmailMode('signin');
                  setSheetView('email');
                }}
                className="from-[#1261FF] via-[#0B8DF7] to-[#00C6E8]"
              >
                <span>I Confirmed — Sign In</span>
              </PrimaryButton>

              <button
                type="button"
                disabled={isBusy}
                onClick={handleResendConfirmation}
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border border-[#1B2E52] bg-[#0D1729] px-4 text-xs sm:text-sm font-semibold text-[#CBD5E1] transition-colors hover:border-[#00C6E8]/50 hover:text-white disabled:opacity-50"
              >
                {isResending ? 'Sending...' : 'Resend Confirmation Email'}
              </button>
            </div>
          </div>
        )}

        {sheetView === 'forgot-password' && (
          <form
            onSubmit={handleForgotPasswordSubmit}
            noValidate
            className="space-y-4"
          >
            <div className="text-center">
              <h2
                id="auth-bottom-sheet-title"
                className="font-display text-xl sm:text-[22px] font-bold tracking-tight text-white text-balance"
              >
                Reset Your Password
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-[#94A3B8]">
                Enter your registered email address and we&apos;ll send you a
                password reset link.
              </p>
            </div>

            <RoundedInput
              id="sheet-forgot-email"
              name="email"
              type="email"
              label="Registered Email Address"
              placeholder="merchant@company.com"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (emailError) setEmailError(undefined);
                if (submitError) setSubmitError('');
                if (statusNotice) setStatusNotice('');
              }}
              error={emailError}
              disabled={isBusy}
              leftIcon={<Mail className="h-[18px] w-[18px]" />}
            />

            {statusNotice && (
              <div
                role="status"
                className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-medium leading-relaxed text-emerald-300"
              >
                {statusNotice}
              </div>
            )}

            {submitError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium leading-relaxed text-rose-300"
              >
                {submitError}
              </div>
            )}

            <PrimaryButton
              type="submit"
              isLoading={isResetSending}
              className="from-[#1261FF] via-[#0B8DF7] to-[#00C6E8]"
            >
              {isResetSending ? (
                <>
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                  <span>Sending Reset Link...</span>
                </>
              ) : (
                <span>Send Reset Link</span>
              )}
            </PrimaryButton>

            <div className="pt-1 text-center">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => {
                  setSubmitError('');
                  setStatusNotice('');
                  setEmailError(undefined);
                  setEmailMode('signin');
                  setSheetView('email');
                }}
                className="text-xs font-semibold text-[#00C6E8] hover:text-cyan-300"
              >
                Back to Sign In
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

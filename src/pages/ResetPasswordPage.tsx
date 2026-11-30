import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { KivoSellLogo } from '../components/brand/KivoSellLogo';
import { PrimaryButton } from '../components/ui/PrimaryButton';
import { RoundedInput } from '../components/ui/RoundedInput';
import { getSupabaseClient } from '../lib/supabase';
import {
  signOutSupabase,
  updateSupabasePassword,
} from '../services/companiesService';

interface ResetPasswordPageProps {
  recoveryErrorFromUrl?: string | null;
  onCompleteToSignIn: () => void;
  onRequestNewLink: () => void;
  onBackToSignIn: () => void;
}

export function ResetPasswordPage({
  recoveryErrorFromUrl = null,
  onCompleteToSignIn,
  onRequestNewLink,
  onBackToSignIn,
}: ResetPasswordPageProps) {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | undefined>(
    undefined
  );
  const [confirmError, setConfirmError] = useState<string | undefined>(
    undefined
  );
  const [submitError, setSubmitError] = useState<string>('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);

  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [hasRecoverySession, setHasRecoverySession] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState<string>('');
  const [sessionError, setSessionError] = useState<string | null>(
    recoveryErrorFromUrl
  );

  useEffect(() => {
    let active = true;
    let subscription: { unsubscribe: () => void } | null = null;
    let settleTimer: number | null = null;

    if (recoveryErrorFromUrl) {
      setSessionError(recoveryErrorFromUrl);
      setHasRecoverySession(false);
      setIsCheckingSession(false);
      return;
    }

    // Capture hash/query tokens synchronously before supabase-js cleans the URL
    const rawHash =
      typeof window !== 'undefined' && window.location.hash.startsWith('#')
        ? window.location.hash.slice(1)
        : '';
    const hashParams = new URLSearchParams(rawHash);
    const searchParams =
      typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search)
        : new URLSearchParams();
    const hashAccessToken = hashParams.get('access_token');
    const hashRefreshToken = hashParams.get('refresh_token');
    const hashType = hashParams.get('type');
    const queryCode = searchParams.get('code');
    const queryTokenHash = searchParams.get('token_hash');
    const queryType = searchParams.get('type');
    const hasPendingUrlToken =
      Boolean(hashAccessToken) || Boolean(queryCode) || Boolean(queryTokenHash);

    getSupabaseClient().then(async (supabase) => {
      if (!active) return;
      if (!supabase) {
        setSessionError(
          'Supabase is not configured. Check your Supabase project URL and publishable key.'
        );
        setIsCheckingSession(false);
        return;
      }

      const applySession = (email?: string | null) => {
        if (!active) return;
        setHasRecoverySession(true);
        setRecoveryEmail((email ?? '').trim());
        setSessionError(null);
        setIsCheckingSession(false);
        if (settleTimer !== null) {
          window.clearTimeout(settleTimer);
          settleTimer = null;
        }
      };

      const { data: listener } = supabase.auth.onAuthStateChange(
        (event, session) => {
          if (!active) return;
          if (
            (event === 'PASSWORD_RECOVERY' ||
              event === 'SIGNED_IN' ||
              event === 'INITIAL_SESSION') &&
            session?.user
          ) {
            applySession(session.user.email);
          }
        }
      );
      subscription = listener.subscription;

      const { data } = await supabase.auth.getSession();
      if (!active) return;
      if (data.session?.user) {
        applySession(data.session.user.email);
        return;
      }

      // Fallback 1: token_hash recovery confirmation links
      if (
        queryTokenHash &&
        (queryType === 'recovery' || !queryType)
      ) {
        const verified = await supabase.auth.verifyOtp({
          token_hash: queryTokenHash,
          type: 'recovery',
        });
        if (!active) return;
        if (!verified.error && verified.data.session?.user) {
          applySession(verified.data.session.user.email);
          return;
        }
      }

      // Fallback 2: PKCE authorization code links if detectSessionInUrl didn't exchange yet
      if (queryCode) {
        const exchanged = await supabase.auth.exchangeCodeForSession(queryCode);
        if (!active) return;
        if (!exchanged.error && exchanged.data.session?.user) {
          applySession(exchanged.data.session.user.email);
          return;
        }
        // Re-check session in case detectSessionInUrl completed concurrently
        const afterCodeCheck = await supabase.auth.getSession();
        if (!active) return;
        if (afterCodeCheck.data.session?.user) {
          applySession(afterCodeCheck.data.session.user.email);
          return;
        }
      }

      // Fallback 3: mobile browsers if URL hash tokens weren't auto-applied yet
      if (hashType === 'recovery' && hashAccessToken && hashRefreshToken) {
        const restored = await supabase.auth.setSession({
          access_token: hashAccessToken,
          refresh_token: hashRefreshToken,
        });
        if (!active) return;
        if (!restored.error && restored.data.session?.user) {
          applySession(restored.data.session.user.email);
          return;
        }
      }

      // Allow time for Supabase detectSessionInUrl / PKCE exchange on mobile networks
      const settleTimeoutMs = hasPendingUrlToken ? 3500 : 1200;
      settleTimer = window.setTimeout(async () => {
        if (!active) return;
        const recheck = await supabase.auth.getSession();
        if (!active) return;
        if (recheck.data.session?.user) {
          applySession(recheck.data.session.user.email);
        } else {
          setHasRecoverySession(false);
          setSessionError(
            'This password reset link is invalid or has expired. Please request a new password reset email.'
          );
          setIsCheckingSession(false);
        }
      }, settleTimeoutMs);
    });

    return () => {
      active = false;
      subscription?.unsubscribe();
      if (settleTimer !== null) {
        window.clearTimeout(settleTimer);
      }
    };
  }, [recoveryErrorFromUrl]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isUpdating || isCompleted) return;

    setSubmitError('');
    let hasError = false;

    if (newPassword.length < 6) {
      setPasswordError('Password must be at least 6 characters.');
      hasError = true;
    } else {
      setPasswordError(undefined);
    }

    if (!confirmPassword) {
      setConfirmError('Please confirm your new password.');
      hasError = true;
    } else if (newPassword !== confirmPassword) {
      setConfirmError('Passwords do not match.');
      hasError = true;
    } else {
      setConfirmError(undefined);
    }

    if (hasError) return;

    setIsUpdating(true);
    const result = await updateSupabasePassword(newPassword);
    setIsUpdating(false);

    if (!result.ok) {
      setSubmitError(
        result.error || 'Unable to update your password. Please try again.'
      );
      return;
    }

    setIsCompleted(true);
    await signOutSupabase();
  };

  return (
    <div className="relative flex min-h-dvh w-full flex-col overflow-x-hidden bg-[#050B18] text-white">
      {/* KivoSell dark navy & blue-cyan ambient glow */}
      <div
        className="pointer-events-none fixed inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <div className="absolute -top-44 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-gradient-to-b from-[#1261FF]/18 via-[#00C6E8]/8 to-transparent blur-3xl" />
        <div className="absolute -bottom-48 left-1/2 h-[320px] w-[520px] -translate-x-1/2 rounded-full bg-[#00C6E8]/8 blur-3xl" />
      </div>

      {/* Top Navigation */}
      <header className="pt-safe relative z-10 w-full">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5 sm:px-8">
          <button
            type="button"
            onClick={onBackToSignIn}
            disabled={isUpdating}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-2 -ml-2 text-sm font-medium text-[#94A3B8] transition-colors duration-150 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] disabled:opacity-50"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            <span>Back to Sign In</span>
          </button>
        </div>
      </header>

      {/* Main Reset Password Card */}
      <main className="pb-safe relative z-10 flex flex-1 flex-col items-center justify-center px-4 py-6 sm:px-8 sm:py-10">
        <div className="w-full max-w-[440px] sm:max-w-[460px] rounded-[22px] sm:rounded-3xl border border-[#1B2E52] bg-[#091224]/95 px-5 py-7 sm:px-8 sm:py-9 shadow-[0_24px_80px_-20px_rgba(2,8,23,0.95)]">
          <div className="mb-6">
            <KivoSellLogo size="md" showWordmark />
          </div>

          {isCheckingSession ? (
            <div className="space-y-4 py-6 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#1B2E52] bg-[#0D1729] text-[#00C6E8]">
                <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
              </div>
              <div>
                <h1 className="font-display text-xl sm:text-2xl font-bold text-white">
                  Verifying Reset Link
                </h1>
                <p className="mt-2 text-sm text-[#94A3B8]">
                  Checking your Supabase password recovery session...
                </p>
              </div>
            </div>
          ) : isCompleted ? (
            <div className="space-y-5 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-500/35 bg-emerald-500/15 text-emerald-300">
                <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
              </div>

              <div>
                <h1 className="font-display text-2xl font-bold tracking-tight text-white">
                  Password Updated
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
                  Your password has been updated successfully. Sign in with your
                  new password to access your KivoSell account.
                </p>
              </div>

              <PrimaryButton
                type="button"
                onClick={onCompleteToSignIn}
                className="from-[#1261FF] via-[#0B8DF7] to-[#00C6E8]"
              >
                <span>Continue to Sign In</span>
              </PrimaryButton>
            </div>
          ) : !hasRecoverySession || sessionError ? (
            <div className="space-y-5 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-500/35 bg-rose-500/10 text-rose-300">
                <AlertCircle className="h-7 w-7" aria-hidden="true" />
              </div>

              <div>
                <h1 className="font-display text-2xl font-bold tracking-tight text-white">
                  Reset Link Expired
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
                  {sessionError ||
                    'This password reset link is invalid or has expired. Please request a new password reset email.'}
                </p>
              </div>

              <div className="space-y-2.5 pt-1">
                <PrimaryButton
                  type="button"
                  onClick={onRequestNewLink}
                  className="from-[#1261FF] via-[#0B8DF7] to-[#00C6E8]"
                >
                  <span>Request New Reset Link</span>
                </PrimaryButton>

                <button
                  type="button"
                  onClick={onBackToSignIn}
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border border-[#1B2E52] bg-[#0D1729] px-4 text-sm font-semibold text-[#CBD5E1] transition-colors hover:border-[#00C6E8]/50 hover:text-white"
                >
                  Back to Sign In
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="mb-6 text-center">
                <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl border border-[#00C6E8]/30 bg-[#00C6E8]/12 text-[#00C6E8]">
                  <KeyRound className="h-5 w-5" aria-hidden="true" />
                </div>
                <h1 className="font-display text-2xl sm:text-[26px] font-bold tracking-tight text-white text-balance">
                  Set New Password
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-[#94A3B8] text-balance">
                  {recoveryEmail ? (
                    <>
                      Enter a new password for{' '}
                      <span className="font-semibold text-white">
                        {recoveryEmail}
                      </span>
                      .
                    </>
                  ) : (
                    'Enter and confirm a new password for your KivoSell account.'
                  )}
                </p>
              </div>

              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <div className="relative">
                  <RoundedInput
                    id="reset-new-password"
                    name="newPassword"
                    type={showNewPassword ? 'text' : 'password'}
                    label="New Password"
                    placeholder="Minimum 6 characters"
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      if (passwordError) setPasswordError(undefined);
                      if (submitError) setSubmitError('');
                    }}
                    error={passwordError}
                    disabled={isUpdating}
                    leftIcon={<Lock className="h-[18px] w-[18px]" />}
                    className="pr-12"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    aria-label={
                      showNewPassword ? 'Hide password' : 'Show password'
                    }
                    className="absolute right-3 top-[34px] flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition-colors hover:text-white"
                  >
                    {showNewPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>

                <div className="relative">
                  <RoundedInput
                    id="reset-confirm-password"
                    name="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    label="Confirm New Password"
                    placeholder="Re-enter your new password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (confirmError) setConfirmError(undefined);
                      if (submitError) setSubmitError('');
                    }}
                    error={confirmError}
                    disabled={isUpdating}
                    leftIcon={<Lock className="h-[18px] w-[18px]" />}
                    className="pr-12"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={
                      showConfirmPassword ? 'Hide password' : 'Show password'
                    }
                    className="absolute right-3 top-[34px] flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition-colors hover:text-white"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>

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
                  isLoading={isUpdating}
                  className="from-[#1261FF] via-[#0B8DF7] to-[#00C6E8]"
                >
                  {isUpdating ? (
                    <>
                      <Loader2
                        className="h-4 w-4 animate-spin"
                        aria-hidden="true"
                      />
                      <span>Updating Password...</span>
                    </>
                  ) : (
                    <span>Update Password</span>
                  )}
                </PrimaryButton>
              </form>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

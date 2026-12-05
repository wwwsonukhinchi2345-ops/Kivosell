import type { User } from '@supabase/supabase-js';
import { ArrowLeft, Eye, EyeOff, Loader2, Mail } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { KivoSellLogo } from '../components/brand/KivoSellLogo';
import { PhoneNumberInput } from '../components/ui/PhoneNumberInput';
import { PrimaryButton } from '../components/ui/PrimaryButton';
import { RoundedInput } from '../components/ui/RoundedInput';
import { TruecallerButton } from '../components/ui/TruecallerButton';
import { WhatsAppButton } from '../components/ui/WhatsAppButton';
import { DEFAULT_DIAL_CODE } from '../constants/countryCodes';
import { isSupabaseWhatsAppAuthEnabled, sendSupabasePhoneOtp, sendWhatsAppOtp } from '../services/authClient';
import {
  requestPasswordResetEmail,
  resendSignupConfirmationEmail,
  signInWithEmail,
} from '../services/companiesService';
import type {
  AuthSubmissionPayload,
  OtpVerificationPayload,
  PhoneFormValues,
} from '../types/auth';
import {
  buildPhoneAuthPayload,
  sanitizeDigits,
  validatePhoneNumber,
} from '../utils/phone';

interface LoginPageProps {
  initialValues?: PhoneFormValues;
  initialMethod?: 'mobile' | 'email';
  initialEmailView?: 'signin' | 'forgot-password';
  pendingCompanyName?: string;
  onSubmitToOtp: (
    payload: AuthSubmissionPayload,
    values: PhoneFormValues
  ) => void;
  onTruecallerVerified: (verification: OtpVerificationPayload) => void;
  onEmailSignedIn?: (payload: { user: User; companyName: string }) => void;
  onForgotLogin: () => void;
  onNavigateToSignup: () => void;
}

export function LoginPage({
  initialValues,
  initialMethod = 'mobile',
  initialEmailView = 'signin',
  pendingCompanyName = '',
  onSubmitToOtp,
  onEmailSignedIn,
  onForgotLogin,
  onNavigateToSignup,
}: LoginPageProps) {
  const [loginMethod, setLoginMethod] = useState<'mobile' | 'email'>(
    initialMethod
  );
  const [emailView, setEmailView] = useState<'signin' | 'forgot-password'>(
    initialEmailView
  );
  const [values, setValues] = useState<PhoneFormValues>(() => ({
    dialCode: initialValues?.dialCode ?? DEFAULT_DIAL_CODE,
    phoneNumber: initialValues?.phoneNumber ?? '',
  }));
  const [phoneError, setPhoneError] = useState<string | undefined>(undefined);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState<string | undefined>(undefined);
  const [passwordError, setPasswordError] = useState<string | undefined>(
    undefined
  );
  const [authError, setAuthError] = useState<string>('');
  const [authNotice, setAuthNotice] = useState<string>('');
  const [showResendConfirmation, setShowResendConfirmation] = useState(false);
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false);
  const [isWhatsAppLoading, setIsWhatsAppLoading] = useState(false);
  const [isTruecallerLoading, setIsTruecallerLoading] = useState(false);
  const [isEmailLoading, setIsEmailLoading] = useState(false);
  const [isResetLoading, setIsResetLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const truecallerTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (truecallerTimerRef.current !== null) {
        window.clearTimeout(truecallerTimerRef.current);
      }
    };
  }, []);

  const isBusy =
    isWhatsAppLoading ||
    isTruecallerLoading ||
    isEmailLoading ||
    isResetLoading ||
    isResending;

  const handleDialCodeChange = (dialCode: string) => {
    setValues((prev) => ({ ...prev, dialCode }));
    if (authError) setAuthError('');
    if (hasAttemptedSubmit) {
      setPhoneError(validatePhoneNumber(dialCode, values.phoneNumber));
    }
  };

  const handlePhoneChange = (phoneNumber: string) => {
    setValues((prev) => ({ ...prev, phoneNumber }));
    if (authError) setAuthError('');
    if (hasAttemptedSubmit) {
      setPhoneError(validatePhoneNumber(values.dialCode, phoneNumber));
    }
  };

  const handleWhatsAppSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isBusy) return;

    setHasAttemptedSubmit(true);
    setAuthError('');

    const error = validatePhoneNumber(values.dialCode, values.phoneNumber);
    setPhoneError(error);
    if (error) return;

    const basePayload = buildPhoneAuthPayload(
      values.dialCode,
      values.phoneNumber
    );
    setIsWhatsAppLoading(true);
    const useSupabasePhoneAuth = isSupabaseWhatsAppAuthEnabled();
    const result = useSupabasePhoneAuth
      ? await sendSupabasePhoneOtp(basePayload.e164Phone)
      : await sendWhatsAppOtp(basePayload.e164Phone, 'login');
    setIsWhatsAppLoading(false);

    if (!result.ok) {
      setAuthError(
        result.message || 'Unable to send WhatsApp verification code.'
      );
      return;
    }

    onSubmitToOtp(
      {
        ...basePayload,
        deliveryMode: useSupabasePhoneAuth ? 'supabase_auth' : result.deliveryMode,
        statusMessage: result.message,
        provider: 'whatsapp',
      },
      values
    );
  };

  const handleTruecallerClick = () => {
    if (isBusy) return;
    setAuthError('');
    setIsTruecallerLoading(true);

    const typedDigits = sanitizeDigits(values.phoneNumber);
    const hasTypedValidPhone = !validatePhoneNumber(
      values.dialCode,
      values.phoneNumber
    );
    const fallbackNumber = '9876543210';
    const resolvedDialCode = hasTypedValidPhone
      ? values.dialCode
      : DEFAULT_DIAL_CODE;
    const resolvedNumber = hasTypedValidPhone ? typedDigits : fallbackNumber;

    truecallerTimerRef.current = window.setTimeout(() => {
      setIsTruecallerLoading(false);
      onSubmitToOtp(
        {
          ...buildPhoneAuthPayload(resolvedDialCode, resolvedNumber),
          deliveryMode: 'simulated',
          provider: 'truecaller',
        },
        {
          dialCode: resolvedDialCode,
          phoneNumber: resolvedNumber,
        }
      );
    }, 550);
  };

  const handleEmailSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isBusy) return;

    setAuthError('');
    setAuthNotice('');
    setShowResendConfirmation(false);

    const trimmedEmail = email.trim().toLowerCase();
    let hasError = false;

    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setEmailError('Enter a valid email address.');
      hasError = true;
    } else {
      setEmailError(undefined);
    }

    if (!password) {
      setPasswordError('Enter your password.');
      hasError = true;
    } else {
      setPasswordError(undefined);
    }

    if (hasError) return;

    setIsEmailLoading(true);
    const result = await signInWithEmail({
      email: trimmedEmail,
      password,
      pendingCompanyName,
    });
    setIsEmailLoading(false);

    if (!result.ok) {
      setAuthError(result.error || 'Unable to sign in with email.');
      setShowResendConfirmation(Boolean(result.emailUnconfirmed));
      return;
    }

    if (result.user && result.session) {
      onEmailSignedIn?.({
        user: result.user,
        companyName:
          result.company?.company_name || pendingCompanyName || '',
      });
    }
  };

  const handleResendConfirmation = async () => {
    if (isBusy || !email.trim()) return;
    setAuthError('');
    setAuthNotice('');
    setIsResending(true);
    const res = await resendSignupConfirmationEmail(email.trim());
    setIsResending(false);
    if (!res.ok) {
      setAuthError(res.error || 'Failed to resend confirmation email.');
      return;
    }
    setAuthNotice('Confirmation email sent. Please verify your inbox.');
  };

  const handleForgotPasswordSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    if (isBusy) return;

    setAuthError('');
    setAuthNotice('');

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setEmailError('Enter a valid email address.');
      return;
    }

    setEmailError(undefined);
    setIsResetLoading(true);
    const res = await requestPasswordResetEmail(trimmedEmail);
    setIsResetLoading(false);

    if (!res.ok) {
      setAuthError(res.error || 'Unable to send password reset email.');
      return;
    }

    setAuthNotice(
      `Password reset link sent to ${trimmedEmail}. Check your inbox and open the link to set a new password.`
    );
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
            onClick={onNavigateToSignup}
            disabled={isBusy}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-2 -ml-2 text-sm font-medium text-[#94A3B8] transition-colors duration-150 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] disabled:opacity-50"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            <span>Back</span>
          </button>

          <button
            type="button"
            onClick={onForgotLogin}
            disabled={isBusy}
            className="inline-flex min-h-[44px] items-center rounded-xl px-2 text-sm font-medium text-[#00C6E8] transition-colors duration-150 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] disabled:opacity-50 whitespace-nowrap"
          >
            Forgot Login?
          </button>
        </div>
      </header>

      {/* Main Login Card */}
      <main className="pb-safe relative z-10 flex flex-1 flex-col items-center justify-center px-4 py-6 sm:px-8 sm:py-10">
        <div className="w-full max-w-[440px] sm:max-w-[460px] rounded-[22px] sm:rounded-3xl border border-[#1B2E52] bg-[#091224]/95 px-5 py-7 sm:px-8 sm:py-9 shadow-[0_24px_80px_-20px_rgba(2,8,23,0.95)]">
          {/* KivoSell Logo at Top */}
          <div className="mb-6">
            <KivoSellLogo size="md" showWordmark />
          </div>

          {/* Heading & Subtitle */}
          <div className="mb-6 text-center">
            <h1 className="font-display text-2xl sm:text-[28px] font-bold tracking-tight text-white text-balance">
              Welcome Back
            </h1>
            <p className="mt-2 text-sm sm:text-[15px] leading-relaxed text-[#94A3B8] text-balance">
              Sign in to manage your digital product catalogues and orders.
            </p>
          </div>

          {/* Login Method Selector */}
          <div
            role="tablist"
            aria-label="Sign in method"
            className="mb-5 grid grid-cols-2 gap-1.5 rounded-2xl border border-[#1B2E52] bg-[#0D1729] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={loginMethod === 'mobile'}
              disabled={isBusy}
              onClick={() => {
                setLoginMethod('mobile');
                setEmailView('signin');
                setAuthError('');
                setAuthNotice('');
                setShowResendConfirmation(false);
              }}
              className={`min-h-[38px] rounded-xl px-3 text-xs sm:text-sm font-semibold transition-colors ${
                loginMethod === 'mobile'
                  ? 'bg-gradient-to-r from-[#1261FF] to-[#00C6E8] text-white'
                  : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              Mobile OTP
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={loginMethod === 'email'}
              disabled={isBusy}
              onClick={() => {
                setLoginMethod('email');
                setEmailView('signin');
                setAuthError('');
                setAuthNotice('');
                setShowResendConfirmation(false);
              }}
              className={`min-h-[38px] rounded-xl px-3 text-xs sm:text-sm font-semibold transition-colors ${
                loginMethod === 'email'
                  ? 'bg-gradient-to-r from-[#1261FF] to-[#00C6E8] text-white'
                  : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              Email &amp; Password
            </button>
          </div>

          {loginMethod === 'mobile' ? (
            <form
              onSubmit={handleWhatsAppSubmit}
              noValidate
              className="space-y-4"
            >
              <PhoneNumberInput
                id="login-mobile-number"
                label="Mobile Number"
                dialCode={values.dialCode}
                phoneNumber={values.phoneNumber}
                onDialCodeChange={handleDialCodeChange}
                onPhoneNumberChange={handlePhoneChange}
                error={phoneError}
                disabled={isBusy}
              />

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={onForgotLogin}
                  disabled={isBusy}
                  className="inline-flex min-h-[40px] items-center rounded-lg px-1 text-[13px] font-medium text-[#00C6E8] transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] disabled:opacity-50"
                >
                  Forgot Login?
                </button>
              </div>

              {authError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium leading-relaxed text-rose-300"
                >
                  {authError}
                </div>
              )}

              <div className="space-y-3">
                <WhatsAppButton
                  type="submit"
                  isLoading={isWhatsAppLoading}
                  disabled={isBusy}
                />

                <div className="flex items-center gap-3 py-0.5" aria-hidden="true">
                  <div className="h-px flex-1 bg-[#1B2E52]" />
                  <span className="text-xs font-medium text-slate-500">or</span>
                  <div className="h-px flex-1 bg-[#1B2E52]" />
                </div>

                <TruecallerButton
                  onClick={handleTruecallerClick}
                  isLoading={isTruecallerLoading}
                  disabled={isBusy}
                />
              </div>
            </form>
          ) : emailView === 'forgot-password' ? (
            <form
              onSubmit={handleForgotPasswordSubmit}
              noValidate
              className="space-y-4"
            >
              <div className="rounded-2xl border border-[#1B2E52] bg-[#0D1729]/70 px-4 py-3 text-xs sm:text-sm leading-relaxed text-[#94A3B8]">
                Enter your registered email address and we&apos;ll send you a link
                to reset your password.
              </div>

              <RoundedInput
                id="forgot-password-email"
                name="email"
                type="email"
                label="Registered Email Address"
                placeholder="merchant@company.com"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (emailError) setEmailError(undefined);
                  if (authError) setAuthError('');
                  if (authNotice) setAuthNotice('');
                }}
                error={emailError}
                disabled={isBusy}
                leftIcon={<Mail className="h-[18px] w-[18px]" />}
              />

              {authNotice && (
                <div
                  role="status"
                  className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-medium leading-relaxed text-emerald-300"
                >
                  {authNotice}
                </div>
              )}

              {authError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium leading-relaxed text-rose-300"
                >
                  {authError}
                </div>
              )}

              <PrimaryButton
                type="submit"
                isLoading={isResetLoading}
                className="from-[#1261FF] via-[#0B8DF7] to-[#00C6E8]"
              >
                {isResetLoading ? (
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
                    setEmailView('signin');
                    setEmailError(undefined);
                    setAuthError('');
                    setAuthNotice('');
                  }}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-2 text-xs sm:text-sm font-semibold text-[#00C6E8] transition-colors hover:text-cyan-300 disabled:opacity-50"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Back to Sign In</span>
                </button>
              </div>
            </form>
          ) : (
            <form
              onSubmit={handleEmailSubmit}
              noValidate
              className="space-y-4"
            >
              <RoundedInput
                id="login-email-address"
                name="email"
                type="email"
                label="Email Address"
                placeholder="merchant@company.com"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (emailError) setEmailError(undefined);
                  if (authError) setAuthError('');
                  if (authNotice) setAuthNotice('');
                  if (showResendConfirmation) setShowResendConfirmation(false);
                }}
                error={emailError}
                disabled={isBusy}
                leftIcon={<Mail className="h-[18px] w-[18px]" />}
              />

              <div>
                <div className="relative">
                  <RoundedInput
                    id="login-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    label="Password"
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (passwordError) setPasswordError(undefined);
                      if (authError) setAuthError('');
                      if (authNotice) setAuthNotice('');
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

                <div className="mt-1.5 flex justify-end">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => {
                      setEmailView('forgot-password');
                      setEmailError(undefined);
                      setPasswordError(undefined);
                      setAuthError('');
                      setAuthNotice('');
                      setShowResendConfirmation(false);
                    }}
                    className="inline-flex min-h-[36px] items-center rounded-lg px-1 text-[13px] font-semibold text-[#00C6E8] transition-colors hover:text-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] disabled:opacity-50"
                  >
                    Forgot Password?
                  </button>
                </div>
              </div>

              {authNotice && (
                <div
                  role="status"
                  className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-medium leading-relaxed text-emerald-300"
                >
                  {authNotice}
                </div>
              )}

              {authError && (
                <div
                  role="alert"
                  className="space-y-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium leading-relaxed text-rose-300"
                >
                  <p>{authError}</p>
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
                isLoading={isEmailLoading}
                className="from-[#1261FF] via-[#0B8DF7] to-[#00C6E8]"
              >
                {isEmailLoading ? (
                  <>
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                    <span>Signing In...</span>
                  </>
                ) : (
                  <span>Sign In with Email</span>
                )}
              </PrimaryButton>
            </form>
          )}

          {/* New User? Sign Up */}
          <div className="mt-6 flex items-center justify-center border-t border-[#152544] pt-5">
            <button
              type="button"
              onClick={onNavigateToSignup}
              disabled={isBusy}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-sm font-medium text-[#94A3B8] transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] disabled:opacity-50 whitespace-nowrap"
            >
              <span>New User?</span>
              <span className="font-semibold text-[#00C6E8]">Sign Up</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}

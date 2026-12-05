import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  RotateCw,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { OtpCodeInput } from '../components/auth/OtpCodeInput';
import {
  TruecallerLogo,
  WhatsAppLogo,
} from '../components/brand/AuthProviderLogos';
import { KivoSellLogo } from '../components/brand/KivoSellLogo';
import { PrimaryButton } from '../components/ui/PrimaryButton';
import { isSupabaseWhatsAppAuthEnabled, sendSupabasePhoneOtp, sendSupabasePhoneSignupOtp, sendWhatsAppOtp, verifySupabasePhoneOtp, verifyWhatsAppOtp } from '../services/authClient';
import type {
  AuthProvider,
  AuthSubmissionPayload,
  OtpFlowMode,
  OtpVerificationPayload,
} from '../types/auth';
import { formatNationalNumberPreview } from '../utils/phone';

const OTP_LENGTH = 6;
const RESEND_COOLDOWN_SECONDS = 30;

interface OtpVerificationPageProps {
  authPayload: AuthSubmissionPayload;
  mode?: OtpFlowMode;
  onChangeNumber: () => void;
  onVerified: (verificationPayload: OtpVerificationPayload) => void;
}

export function OtpVerificationPage({
  authPayload,
  mode = 'signup',
  onChangeNumber,
  onVerified,
}: OtpVerificationPageProps) {
  const [digits, setDigits] = useState<string[]>(() =>
    Array(OTP_LENGTH).fill('')
  );
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [isResending, setIsResending] = useState<boolean>(false);
  const [isVerifiedSuccess, setIsVerifiedSuccess] = useState<boolean>(false);
  const [secondsLeft, setSecondsLeft] = useState<number>(
    RESEND_COOLDOWN_SECONDS
  );
  const [resendNotice, setResendNotice] = useState<string>('');
  const [deliveryMode, setDeliveryMode] = useState(authPayload.deliveryMode);
  const timersRef = useRef<number[]>([]);

  const provider: AuthProvider = authPayload.provider ?? 'whatsapp';
  const isTruecaller = provider === 'truecaller';
  const providerLabel = isTruecaller ? 'Truecaller' : 'WhatsApp';
  const isSimulated = deliveryMode === 'simulated';

  useEffect(() => {
    return () => {
      timersRef.current.forEach((timerId) => window.clearTimeout(timerId));
    };
  }, []);

  useEffect(() => {
    if (secondsLeft <= 0) return;

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [secondsLeft]);

  const handleDigitsChange = (nextDigits: string[]) => {
    setDigits(nextDigits);
    if (errorMessage) {
      setErrorMessage('');
    }
    if (resendNotice) {
      setResendNotice('');
    }
  };

  const handleResendOtp = async () => {
    if (secondsLeft > 0 || isVerifying || isResending || isVerifiedSuccess) {
      return;
    }

    setErrorMessage('');
    setResendNotice('');
    setIsResending(true);

    if (isSimulated) {
      const resendTimer = window.setTimeout(() => {
        setIsResending(false);
        setDigits(Array(OTP_LENGTH).fill(''));
        setSecondsLeft(RESEND_COOLDOWN_SECONDS);
        setResendNotice(
          `A new simulated 6-digit code is ready for ${providerLabel} verification.`
        );
      }, 350);
      timersRef.current.push(resendTimer);
      return;
    }

    const useSupabasePhoneAuth = deliveryMode === 'supabase_auth' || ((mode === 'login' || mode === 'signup') && isSupabaseWhatsAppAuthEnabled());
    const result = useSupabasePhoneAuth
      ? mode === 'signup'
        ? await sendSupabasePhoneSignupOtp(authPayload.e164Phone)
        : await sendSupabasePhoneOtp(authPayload.e164Phone)
      : await sendWhatsAppOtp(authPayload.e164Phone, mode);
    setIsResending(false);

    if (!result.ok) {
      setErrorMessage(
        result.message || 'Unable to resend WhatsApp verification code.'
      );
      return;
    }

    if (result.deliveryMode) {
      setDeliveryMode(result.deliveryMode);
    }

    setDigits(Array(OTP_LENGTH).fill(''));
    setSecondsLeft(RESEND_COOLDOWN_SECONDS);
    setResendNotice('A new 6-digit verification code has been sent via WhatsApp.');
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isVerifying || isResending || isVerifiedSuccess) return;

    const token = digits.join('');
    if (token.length < OTP_LENGTH || digits.some((digit) => !digit)) {
      setErrorMessage(
        `Please enter all 6 digits of the ${providerLabel} verification code.`
      );
      return;
    }

    setErrorMessage('');
    setIsVerifying(true);

    if (isSimulated) {
      const verifyTimer = window.setTimeout(() => {
        setIsVerifying(false);
        setIsVerifiedSuccess(true);

        const redirectTimer = window.setTimeout(() => {
          onVerified({
            e164Phone: authPayload.e164Phone,
            token,
            companyName: authPayload.companyName,
            mode,
            provider,
          });
        }, 350);

        timersRef.current.push(redirectTimer);
      }, 450);

      timersRef.current.push(verifyTimer);
      return;
    }

    const result = deliveryMode === 'supabase_auth'
      ? await verifySupabasePhoneOtp(authPayload.e164Phone, token)
      : await verifyWhatsAppOtp(authPayload.e164Phone, token);
    setIsVerifying(false);

    if (!result.ok || (deliveryMode !== 'supabase_auth' && !result.verified)) {
      setErrorMessage(
        result.message || 'Invalid verification code. Please try again.'
      );
      return;
    }

    setIsVerifiedSuccess(true);

    const redirectTimer = window.setTimeout(() => {
      onVerified({
        e164Phone: authPayload.e164Phone,
        token,
        companyName: authPayload.companyName,
        mode,
        provider,
      });
    }, 350);

    timersRef.current.push(redirectTimer);
  };

  const formattedPhone = formatNationalNumberPreview(
    authPayload.nationalNumber,
    authPayload.dialCode
  );
  const formattedSeconds = String(secondsLeft).padStart(2, '0');

  const contextLabel = authPayload.companyName
    ? `${authPayload.companyName} · ${providerLabel}`
    : mode === 'recovery'
      ? 'WhatsApp Account Recovery'
      : mode === 'login'
        ? `${providerLabel} Sign In`
        : `${providerLabel} Verification`;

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

      {/* Top Back Navigation */}
      <header className="pt-safe relative z-10 w-full">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5 sm:px-8">
          <button
            type="button"
            onClick={onChangeNumber}
            disabled={isVerifying || isResending || isVerifiedSuccess}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-2 -ml-2 text-sm font-medium text-[#94A3B8] transition-colors duration-150 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] disabled:opacity-50"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            <span>Back</span>
          </button>

          <span className="font-display text-sm font-bold tracking-tight text-white">
            Kivo<span className="text-[#00C6E8]">Sell</span>
          </span>
        </div>
      </header>

      {/* Main WhatsApp OTP Verification Card */}
      <main className="pb-safe relative z-10 flex flex-1 flex-col items-center justify-center px-4 py-6 sm:px-8 sm:py-10">
        <div className="w-full max-w-[440px] sm:max-w-[468px] rounded-[22px] sm:rounded-3xl border border-[#1B2E52] bg-[#091224]/95 px-5 py-7 sm:px-8 sm:py-9 shadow-[0_24px_80px_-20px_rgba(2,8,23,0.95)]">
          {/* Logo Mark */}
          <div className="mb-6 flex justify-center">
            <KivoSellLogo size="md" showWordmark={false} />
          </div>

          {/* Heading & Subtitle */}
          <div className="text-center">
            <h1 className="font-display text-2xl sm:text-[27px] font-bold tracking-tight text-white text-balance">
              {isTruecaller
                ? 'Verify Your Truecaller Number'
                : 'Verify Your WhatsApp Number'}
            </h1>
            <p className="mt-2 text-sm sm:text-[15px] leading-relaxed text-[#94A3B8]">
              {isTruecaller
                ? 'Enter the 6-digit verification code to complete your Truecaller verification.'
                : "We've sent a 6-digit verification code via WhatsApp to your mobile number."}
            </p>
          </div>

          {/* Registered Mobile Number + Change Action */}
          <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-[#1B2E52] bg-[#0D1729] px-4 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                  isTruecaller
                    ? 'bg-[#0087FF]/15 text-[#0087FF]'
                    : 'bg-[#16A34A]/20 text-[#22C55E]'
                }`}
              >
                {isTruecaller ? (
                  <TruecallerLogo className="h-5 w-5" />
                ) : (
                  <WhatsAppLogo className="h-5 w-5" />
                )}
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-medium tracking-[0.02em] text-[#94A3B8] truncate">
                  {contextLabel}
                </p>
                <p className="mt-0.5 text-sm sm:text-[15px] font-semibold tabular-nums text-white truncate">
                  <span className="text-[#00C6E8]">{authPayload.dialCode}</span>{' '}
                  {formattedPhone}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onChangeNumber}
              disabled={isVerifying || isResending || isVerifiedSuccess}
              className="inline-flex min-h-[40px] shrink-0 items-center rounded-xl px-2.5 text-xs sm:text-[13px] font-semibold text-[#00C6E8] transition-colors duration-150 hover:bg-[#1261FF]/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] disabled:opacity-50 whitespace-nowrap"
            >
              {isSimulated ? 'Change Method' : 'Change Number'}
            </button>
          </div>

          {/* OTP Form */}
          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
            <div>
              <OtpCodeInput
                digits={digits}
                onChangeDigits={handleDigitsChange}
                hasError={Boolean(errorMessage)}
                disabled={isVerifying || isResending || isVerifiedSuccess}
              />

              {deliveryMode === 'simulated' && !errorMessage && (
                <p className="mt-2.5 text-center text-xs text-[#94A3B8]">
                  Simulated {providerLabel} verification (frontend testing): enter any 6 digits to continue.
                </p>
              )}

              {deliveryMode === 'dev_preview' && !errorMessage && (
                <p className="mt-2.5 text-center text-xs text-[#94A3B8]">
                  Dev preview mode (Meta WhatsApp keys unset): enter any 6 digits to test verification.
                </p>
              )}

              {errorMessage && (
                <p
                  role="alert"
                  className="mt-2.5 text-center text-xs font-medium text-rose-400"
                >
                  {errorMessage}
                </p>
              )}

              {resendNotice && !errorMessage && (
                <p
                  role="status"
                  className="mt-2.5 text-center text-xs font-medium text-[#22C55E]"
                >
                  {resendNotice}
                </p>
              )}
            </div>

            <PrimaryButton
              type="submit"
              isLoading={isVerifying || isVerifiedSuccess}
              className="from-[#1261FF] via-[#0B8DF7] to-[#00C6E8] shadow-[0_12px_30px_-8px_rgba(0,198,232,0.5)]"
            >
              {isVerifying ? (
                <>
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                  <span>Verifying...</span>
                </>
              ) : isVerifiedSuccess ? (
                <>
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>Verified!</span>
                </>
              ) : (
                <>
                  <span>Verify &amp; Continue</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </>
              )}
            </PrimaryButton>
          </form>

          {/* 30-second Countdown & Resend WhatsApp OTP */}
          <div className="mt-6 flex min-h-[44px] items-center justify-center border-t border-[#152544] pt-4 text-sm">
            {secondsLeft > 0 ? (
              <p className="text-[#94A3B8]">
                Resend {providerLabel} OTP in{' '}
                <span className="font-semibold tabular-nums text-white">
                  00:{formattedSeconds}
                </span>
              </p>
            ) : (
              <button
                type="button"
                onClick={handleResendOtp}
                disabled={isVerifying || isResending || isVerifiedSuccess}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-sm font-semibold text-[#00C6E8] transition-colors duration-150 hover:bg-[#1261FF]/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] disabled:opacity-50"
              >
                <RotateCw
                  className={`h-4 w-4 ${isResending ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>{isResending ? 'Sending...' : 'Resend OTP'}</span>
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

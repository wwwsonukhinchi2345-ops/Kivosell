import { ArrowLeft } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { KivoSellLogo } from '../components/brand/KivoSellLogo';
import { PhoneNumberInput } from '../components/ui/PhoneNumberInput';
import { WhatsAppButton } from '../components/ui/WhatsAppButton';
import { DEFAULT_DIAL_CODE } from '../constants/countryCodes';
import { sendWhatsAppOtp } from '../services/authClient';
import type { AuthSubmissionPayload, PhoneFormValues } from '../types/auth';
import { buildPhoneAuthPayload, validatePhoneNumber } from '../utils/phone';

interface AccountRecoveryPageProps {
  initialValues?: PhoneFormValues;
  onBack: () => void;
  onBackToSignIn: () => void;
  onSubmitToOtp: (
    payload: AuthSubmissionPayload,
    values: PhoneFormValues
  ) => void;
}

export function AccountRecoveryPage({
  initialValues,
  onBack,
  onBackToSignIn,
  onSubmitToOtp,
}: AccountRecoveryPageProps) {
  const [values, setValues] = useState<PhoneFormValues>(() => ({
    dialCode: initialValues?.dialCode ?? DEFAULT_DIAL_CODE,
    phoneNumber: initialValues?.phoneNumber ?? '',
  }));
  const [phoneError, setPhoneError] = useState<string | undefined>(undefined);
  const [authError, setAuthError] = useState<string>('');
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false);
  const [isSending, setIsSending] = useState(false);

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

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSending) return;

    setHasAttemptedSubmit(true);
    setAuthError('');

    const error = validatePhoneNumber(values.dialCode, values.phoneNumber);
    setPhoneError(error);
    if (error) return;

    const basePayload = buildPhoneAuthPayload(values.dialCode, values.phoneNumber);
    setIsSending(true);
    const result = await sendWhatsAppOtp(basePayload.e164Phone, 'recovery');
    setIsSending(false);

    if (!result.ok) {
      setAuthError(
        result.message || 'Unable to send WhatsApp recovery code.'
      );
      return;
    }

    onSubmitToOtp(
      {
        ...basePayload,
        deliveryMode: result.deliveryMode,
        statusMessage: result.message,
      },
      values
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

      {/* Top Back Button */}
      <header className="pt-safe relative z-10 w-full">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5 sm:px-8">
          <button
            type="button"
            onClick={onBack}
            disabled={isSending}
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

      {/* Main Account Recovery Card */}
      <main className="pb-safe relative z-10 flex flex-1 flex-col items-center justify-center px-4 py-6 sm:px-8 sm:py-10">
        <div className="w-full max-w-[440px] sm:max-w-[460px] rounded-[22px] sm:rounded-3xl border border-[#1B2E52] bg-[#091224]/95 px-5 py-7 sm:px-8 sm:py-9 shadow-[0_24px_80px_-20px_rgba(2,8,23,0.95)]">
          {/* KivoSell Logo */}
          <div className="mb-6">
            <KivoSellLogo size="md" showWordmark />
          </div>

          {/* Heading & Subtitle */}
          <div className="mb-7 text-center">
            <h1 className="font-display text-2xl sm:text-[28px] font-bold tracking-tight text-white text-balance">
              Recover Your Account
            </h1>
            <p className="mt-2 text-sm sm:text-[15px] leading-relaxed text-[#94A3B8] text-balance">
              Enter your registered WhatsApp mobile number to recover access to your account.
            </p>
          </div>

          {/* Recovery WhatsApp OTP Form */}
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <PhoneNumberInput
              id="recovery-mobile-number"
              label="Registered Mobile Number"
              dialCode={values.dialCode}
              phoneNumber={values.phoneNumber}
              onDialCodeChange={handleDialCodeChange}
              onPhoneNumberChange={handlePhoneChange}
              error={phoneError}
              disabled={isSending}
            />

            {authError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium leading-relaxed text-rose-300"
              >
                {authError}
              </div>
            )}

            <WhatsAppButton
              type="submit"
              label="Continue with WhatsApp"
              isLoading={isSending}
            />
          </form>

          {/* Back to Sign In */}
          <div className="mt-6 flex items-center justify-center border-t border-[#152544] pt-5">
            <button
              type="button"
              onClick={onBackToSignIn}
              disabled={isSending}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-3 text-sm font-semibold text-[#00C6E8] transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] disabled:opacity-50"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to Sign In</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}

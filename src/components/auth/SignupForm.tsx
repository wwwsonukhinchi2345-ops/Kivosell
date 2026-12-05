import { ArrowRight, Loader2, Store } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { PrimaryButton } from '../ui/PrimaryButton';
import { PhoneNumberInput } from '../ui/PhoneNumberInput';
import { DEFAULT_DIAL_CODE } from '../../constants/countryCodes';
import { isSupabaseWhatsAppAuthEnabled, sendSupabasePhoneSignupOtp } from '../../services/authClient';
import { buildPhoneAuthPayload, validatePhoneNumber } from '../../utils/phone';
import type { AuthSubmissionPayload } from '../../types/auth';
import { RoundedInput } from '../ui/RoundedInput';

interface SignupFormProps {
  initialCompanyName?: string;
  onContinue: (companyName: string) => void;
  onPhoneSignup?: (payload: AuthSubmissionPayload) => void;
}

function validateCompanyName(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) {
    return 'Enter your brand or company name';
  }
  if (trimmed.length < 2) {
    return 'Brand or company name must be at least 2 characters';
  }
  return undefined;
}

export function SignupForm({
  initialCompanyName = '',
  onContinue,
  onPhoneSignup,
}: SignupFormProps) {
  const [companyName, setCompanyName] = useState(initialCompanyName);
  const [companyError, setCompanyError] = useState<string | undefined>(
    undefined
  );
  const [dialCode, setDialCode] = useState(DEFAULT_DIAL_CODE);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [phoneError, setPhoneError] = useState<string | undefined>();
  const [phoneNotice, setPhoneNotice] = useState('');
  const [isSendingPhoneOtp, setIsSendingPhoneOtp] = useState(false);
  const phoneSignupEnabled = isSupabaseWhatsAppAuthEnabled() && Boolean(onPhoneSignup);

  const handleCompanyChange = (nextValue: string) => {
    setCompanyName(nextValue);
    if (companyError) {
      setCompanyError(undefined);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmed = companyName.trim();
    if (trimmed.length === 1) {
      setCompanyError(validateCompanyName(companyName));
      return;
    }

    setCompanyError(undefined);
    onContinue(trimmed);
  };

  const handlePhoneSignup = async () => {
    if (isSendingPhoneOtp || !phoneSignupEnabled) return;
    const companyValidation = validateCompanyName(companyName);
    const phoneValidation = validatePhoneNumber(dialCode, phoneNumber);
    setCompanyError(companyValidation);
    setPhoneError(phoneValidation);
    setPhoneNotice('');
    if (companyValidation || phoneValidation) return;

    const payload = buildPhoneAuthPayload(dialCode, phoneNumber, companyName);
    setIsSendingPhoneOtp(true);
    const result = await sendSupabasePhoneSignupOtp(payload.e164Phone);
    setIsSendingPhoneOtp(false);
    if (!result.ok) {
      setPhoneNotice(result.message || 'Unable to send WhatsApp verification code.');
      return;
    }
    onPhoneSignup?.({
      ...payload,
      deliveryMode: 'supabase_auth',
      provider: 'whatsapp',
      statusMessage: 'Verification code sent via WhatsApp.',
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="w-full space-y-5">
      <RoundedInput
        id="brand-company-name"
        name="companyName"
        type="text"
        label="Brand or Company Name"
        placeholder="Enter your brand or company name"
        autoComplete="organization"
        value={companyName}
        onChange={(e) => handleCompanyChange(e.target.value)}
        error={companyError}
        leftIcon={<Store className="h-[18px] w-[18px]" />}
      />

      <div className="pt-1">
        <PrimaryButton
          type="submit"
          className="from-[#1261FF] via-[#0B8DF7] to-[#00C6E8] shadow-[0_10px_28px_-8px_rgba(18,97,255,0.45)] hover:shadow-[0_14px_32px_-8px_rgba(0,198,232,0.5)] focus-visible:ring-[#00C6E8] focus-visible:ring-offset-[#050B18]"
        >
          <span>Sign Up</span>
          <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
        </PrimaryButton>
      </div>

      {phoneSignupEnabled && (
        <div className="space-y-3 rounded-2xl border border-[#1B2E52] bg-[#0D1729]/70 p-4">
          <PhoneNumberInput
            id="signup-mobile-number"
            label="Mobile Number for WhatsApp OTP"
            dialCode={dialCode}
            phoneNumber={phoneNumber}
            onDialCodeChange={(value) => { setDialCode(value); setPhoneError(undefined); setPhoneNotice(''); }}
            onPhoneNumberChange={(value) => { setPhoneNumber(value); setPhoneError(undefined); setPhoneNotice(''); }}
            error={phoneError}
            disabled={isSendingPhoneOtp}
          />
          {phoneNotice && <p role="alert" className="text-xs text-rose-300">{phoneNotice}</p>}
          <PrimaryButton
            type="button"
            onClick={handlePhoneSignup}
            disabled={isSendingPhoneOtp}
            className="w-full from-[#16A34A] to-[#15803D]"
          >
            {isSendingPhoneOtp ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            <span>{isSendingPhoneOtp ? 'Sending OTP…' : 'Sign Up with WhatsApp'}</span>
          </PrimaryButton>
        </div>
      )}
      <p className="pt-1 text-center text-xs leading-relaxed text-slate-500">
        By continuing, you agree to KivoSell&apos;s Terms of Service and Privacy Policy.
      </p>
    </form>
  );
}

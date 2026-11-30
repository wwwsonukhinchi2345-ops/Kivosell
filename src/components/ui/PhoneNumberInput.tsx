import { ChevronDown } from 'lucide-react';
import { COUNTRY_CODES } from '../../constants/countryCodes';
import { getCountryByDialCode, sanitizeDigits } from '../../utils/phone';

interface PhoneNumberInputProps {
  id: string;
  label: string;
  dialCode: string;
  phoneNumber: string;
  onDialCodeChange: (dialCode: string) => void;
  onPhoneNumberChange: (phoneNumber: string) => void;
  error?: string;
  disabled?: boolean;
}

export function PhoneNumberInput({
  id,
  label,
  dialCode,
  phoneNumber,
  onDialCodeChange,
  onPhoneNumberChange,
  error,
  disabled = false,
}: PhoneNumberInputProps) {
  const errorId = `${id}-error`;
  const selectedCountry = getCountryByDialCode(dialCode);

  const handleNumberInput = (raw: string) => {
    const digitsOnly = sanitizeDigits(raw).slice(0, selectedCountry.maxDigits);
    onPhoneNumberChange(digitsOnly);
  };

  return (
    <div className="w-full">
      <label
        htmlFor={id}
        className="mb-2 block text-[13px] font-medium tracking-[0.01em] text-slate-300"
      >
        {label}
      </label>

      <div
        className={`flex h-[52px] w-full items-center overflow-hidden rounded-2xl border bg-[#0B1426] transition-[border-color,box-shadow,background-color] duration-150 focus-within:bg-[#0D182D] ${
          error
            ? 'border-rose-500/70 focus-within:border-rose-400 focus-within:ring-2 focus-within:ring-rose-500/20'
            : 'border-[#1C2B45] hover:border-[#2A3F63] focus-within:border-cyan-400/80 focus-within:ring-2 focus-within:ring-cyan-400/20'
        }`}
      >
        {/* Country dial code selector defaulting to +91 */}
        <div className="relative flex h-full shrink-0 items-center">
          <label htmlFor={`${id}-country`} className="sr-only">
            Country code
          </label>
          <select
            id={`${id}-country`}
            value={dialCode}
            onChange={(e) => onDialCodeChange(e.target.value)}
            disabled={disabled}
            aria-label="Country code"
            className="h-full cursor-pointer appearance-none bg-transparent pl-4 pr-8 text-[15px] font-semibold tabular-nums text-cyan-300 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
          >
            {COUNTRY_CODES.map((country) => (
              <option
                key={country.code}
                value={country.dialCode}
                className="bg-[#0B1426] text-slate-100"
              >
                {country.code} {country.dialCode}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-2.5 h-4 w-4 text-slate-400"
            aria-hidden="true"
          />
        </div>

        {/* Hairline divider */}
        <div className="h-6 w-px shrink-0 bg-[#1E2F4D]" aria-hidden="true" />

        {/* National mobile number input */}
        <input
          id={id}
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          value={phoneNumber}
          onChange={(e) => handleNumberInput(e.target.value)}
          placeholder={dialCode === '+91' ? '98765 43210' : 'Mobile number'}
          maxLength={selectedCountry.maxDigits}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className="h-full w-full min-w-0 bg-transparent px-3.5 text-[15px] font-medium tabular-nums tracking-wide text-white placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-500 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
        />
      </div>

      {error && (
        <p
          id={errorId}
          role="alert"
          className="mt-1.5 pl-1 text-xs font-medium text-rose-400"
        >
          {error}
        </p>
      )}
    </div>
  );
}

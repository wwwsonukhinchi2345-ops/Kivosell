import { useRef, type ClipboardEvent, type KeyboardEvent } from 'react';
import { sanitizeDigits } from '../../utils/phone';

interface OtpCodeInputProps {
  length?: number;
  digits: string[];
  onChangeDigits: (nextDigits: string[]) => void;
  hasError?: boolean;
  disabled?: boolean;
}

export function OtpCodeInput({
  length = 6,
  digits,
  onChangeDigits,
  hasError = false,
  disabled = false,
}: OtpCodeInputProps) {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  const focusInput = (index: number) => {
    const clampedIndex = Math.max(0, Math.min(length - 1, index));
    inputRefs.current[clampedIndex]?.focus();
    inputRefs.current[clampedIndex]?.select();
  };

  const handleDigitChange = (index: number, rawValue: string) => {
    if (disabled) return;

    const clean = sanitizeDigits(rawValue);

    // Handle OS autofill or multi-digit paste injected into an input box
    if (clean.length >= length) {
      const chars = clean.slice(0, length).split('');
      const next = Array.from({ length }, (_, i) => chars[i] ?? '');
      onChangeDigits(next);
      focusInput(length - 1);
      return;
    }

    const singleDigit = clean.slice(-1);
    const next = [...digits];
    next[index] = singleDigit;
    onChangeDigits(next);

    if (singleDigit && index < length - 1) {
      focusInput(index + 1);
    }
  };

  const handleKeyDown = (
    index: number,
    event: KeyboardEvent<HTMLInputElement>
  ) => {
    if (disabled) return;

    if (event.key === 'Backspace') {
      event.preventDefault();
      const next = [...digits];

      if (next[index]) {
        next[index] = '';
        onChangeDigits(next);
        return;
      }

      if (index > 0) {
        next[index - 1] = '';
        onChangeDigits(next);
        focusInput(index - 1);
      }
      return;
    }

    if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault();
      focusInput(index - 1);
      return;
    }

    if (event.key === 'ArrowRight' && index < length - 1) {
      event.preventDefault();
      focusInput(index + 1);
    }
  };

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    if (disabled) return;

    const pastedText = event.clipboardData.getData('text');
    const clean = sanitizeDigits(pastedText).slice(0, length);

    if (!clean) return;

    event.preventDefault();
    const next = Array.from({ length }, (_, idx) => clean[idx] ?? '');
    onChangeDigits(next);

    const targetIndex =
      clean.length >= length ? length - 1 : Math.min(clean.length, length - 1);
    focusInput(targetIndex);
  };

  return (
    <div
      role="group"
      aria-label="6-digit verification code"
      className="grid grid-cols-6 gap-2 sm:gap-3"
    >
      {Array.from({ length }, (_, index) => {
        const value = digits[index] ?? '';
        const isFilled = Boolean(value);

        return (
          <input
            key={index}
            ref={(el) => {
              inputRefs.current[index] = el;
            }}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={length}
            autoComplete={index === 0 ? 'one-time-code' : 'off'}
            aria-label={`Digit ${index + 1} of ${length}`}
            aria-invalid={hasError && !isFilled}
            value={value}
            disabled={disabled}
            onChange={(e) => handleDigitChange(index, e.target.value)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            onPaste={handlePaste}
            onFocus={(e) => e.currentTarget.select()}
            className={`h-[52px] sm:h-[58px] w-full rounded-xl sm:rounded-2xl border bg-[#0D1729] text-center font-display text-xl sm:text-2xl font-bold tabular-nums text-white caret-[#00C6E8] transition-all duration-150 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 ${
              hasError && !isFilled
                ? 'border-rose-500/80 focus:border-rose-400 focus:ring-2 focus:ring-rose-500/25'
                : isFilled
                  ? 'border-[#1261FF]/80 bg-[#101E38] shadow-[0_0_20px_-6px_rgba(0,198,232,0.35)] focus:border-[#00C6E8] focus:ring-2 focus:ring-[#00C6E8]/30'
                  : 'border-[#1C2E52] hover:border-[#2C477A] focus:border-[#00C6E8] focus:bg-[#101D36] focus:ring-2 focus:ring-[#00C6E8]/25'
            }`}
          />
        );
      })}
    </div>
  );
}

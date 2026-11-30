import { Loader2 } from 'lucide-react';
import type { ButtonHTMLAttributes } from 'react';
import { TruecallerLogo } from '../brand/AuthProviderLogos';

interface TruecallerButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label?: string;
  isLoading?: boolean;
}

export function TruecallerButton({
  label = 'Continue with Truecaller',
  isLoading = false,
  disabled,
  className = '',
  type = 'button',
  ...props
}: TruecallerButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      className={`group flex h-[52px] w-full items-center justify-center gap-2.5 rounded-2xl border border-[#0087FF]/55 bg-[#0D1729] px-6 font-display text-[15px] font-semibold tracking-[0.01em] text-white shadow-[0_10px_26px_-10px_rgba(0,135,255,0.35)] transition-[transform,border-color,background-color,box-shadow,opacity] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-[#00C6E8]/70 hover:bg-[#12203A] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050B18] disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap ${className}`}
      {...props}
    >
      {isLoading ? (
        <>
          <Loader2
            className="h-4 w-4 animate-spin text-[#0087FF]"
            aria-hidden="true"
          />
          <span>Connecting Truecaller...</span>
        </>
      ) : (
        <>
          <TruecallerLogo className="h-5 w-5 shrink-0" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
}

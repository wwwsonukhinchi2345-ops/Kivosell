import { Loader2 } from 'lucide-react';
import type { ButtonHTMLAttributes } from 'react';
import { WhatsAppLogo } from '../brand/AuthProviderLogos';

interface WhatsAppButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label?: string;
  isLoading?: boolean;
}

export function WhatsAppButton({
  label = 'Continue with WhatsApp',
  isLoading = false,
  disabled,
  className = '',
  type = 'button',
  ...props
}: WhatsAppButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      className={`group flex h-[52px] w-full items-center justify-center gap-2.5 rounded-2xl bg-[#16A34A] px-6 font-display text-[15px] font-semibold tracking-[0.01em] text-white shadow-[0_10px_28px_-8px_rgba(22,163,74,0.5)] transition-[transform,background-color,box-shadow,opacity] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-[#15803D] hover:shadow-[0_14px_32px_-8px_rgba(22,163,74,0.6)] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#050B18] disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap ${className}`}
      {...props}
    >
      {isLoading ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          <span>Sending WhatsApp OTP...</span>
        </>
      ) : (
        <>
          <WhatsAppLogo className="h-5 w-5 shrink-0 text-white" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
}

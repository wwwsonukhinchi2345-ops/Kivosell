import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface PrimaryButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  isLoading?: boolean;
}

export function PrimaryButton({
  children,
  isLoading = false,
  disabled,
  className = '',
  type = 'button',
  ...props
}: PrimaryButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      className={`group relative flex h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-blue-600 via-sky-500 to-cyan-500 px-6 font-display text-[15px] font-semibold tracking-[0.01em] text-white shadow-[0_10px_28px_-8px_rgba(14,165,233,0.45)] transition-[transform,filter,box-shadow,opacity] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:brightness-110 hover:shadow-[0_14px_32px_-8px_rgba(6,182,212,0.55)] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#050914] disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

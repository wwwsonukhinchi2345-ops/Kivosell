import type { InputHTMLAttributes, ReactNode } from 'react';

interface RoundedInputProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  leftIcon?: ReactNode;
  error?: string;
}

export function RoundedInput({
  id,
  label,
  leftIcon,
  error,
  className = '',
  ...props
}: RoundedInputProps) {
  const errorId = `${id}-error`;

  return (
    <div className="w-full">
      <label
        htmlFor={id}
        className="mb-2 block text-[13px] font-medium tracking-[0.01em] text-slate-300"
      >
        {label}
      </label>

      <div className="relative flex items-center">
        {leftIcon && (
          <span
            className="pointer-events-none absolute left-4 flex items-center justify-center text-slate-400"
            aria-hidden="true"
          >
            {leftIcon}
          </span>
        )}

        <input
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className={`h-[52px] w-full rounded-2xl border bg-[#0B1426] text-[15px] text-white placeholder:text-slate-500 transition-[border-color,box-shadow,background-color] duration-150 focus:outline-none ${
            leftIcon ? 'pl-11 pr-4' : 'px-4'
          } ${
            error
              ? 'border-rose-500/70 focus:border-rose-400 focus:ring-2 focus:ring-rose-500/20'
              : 'border-[#1C2B45] hover:border-[#2A3F63] focus:border-cyan-400/80 focus:bg-[#0D182D] focus:ring-2 focus:ring-cyan-400/20'
          } ${className}`}
          {...props}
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

import { ArrowLeft, CheckCircle2, X } from 'lucide-react';
import type { ReactNode } from 'react';

interface SettingsSubPageShellProps {
  title: string;
  subtitle?: string;
  onBack: () => void;
  toastMessage?: string | null;
  toastPosition?: 'top' | 'bottom';
  onDismissToast?: () => void;
  children: ReactNode;
}

export function SettingsSubPageShell({
  title,
  subtitle,
  onBack,
  toastMessage,
  toastPosition = 'bottom',
  onDismissToast,
  children,
}: SettingsSubPageShellProps) {
  const isErrorToast = /unable|could not|failed|error|not found|sign in/i.test(toastMessage ?? '');

  return (
    <div className="relative flex min-h-dvh w-full flex-col overflow-x-hidden bg-[#050B18] text-white">
      <div
        className="pointer-events-none fixed inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <div className="absolute -top-44 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-gradient-to-b from-[#1261FF]/14 via-[#00C6E8]/8 to-transparent blur-3xl" />
      </div>

      <header className="pt-safe sticky top-0 z-30 border-b border-[#152544] bg-[#081020]/95 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-3xl items-center gap-3 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={onBack}
            aria-label={`Back from ${title}`}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[#CBD5E1] transition-colors hover:bg-[#12203A] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8]"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="min-w-0 flex-1">
            <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight text-white truncate">
              {title}
            </h1>
            {subtitle && (
              <p className="text-xs text-[#94A3B8] truncate">{subtitle}</p>
            )}
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-3xl flex-1 px-4 py-5 pb-16 sm:px-6 sm:py-6">
        {children}
      </main>

      {toastMessage && (
        <div
          role={isErrorToast ? 'alert' : 'status'}
          aria-live={isErrorToast ? 'assertive' : 'polite'}
          className={`fixed left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center justify-between gap-3 rounded-2xl border bg-[#0D1729]/95 px-4 py-3 text-xs font-medium text-white shadow-2xl backdrop-blur-md sm:text-sm ${isErrorToast ? 'border-red-400/50' : 'border-emerald-400/50'} ${toastPosition === 'top' ? 'top-[calc(env(safe-area-inset-top)+5rem)]' : 'bottom-6'}`}
        >
          <span className="flex min-w-0 flex-1 items-center gap-2">
            {!isErrorToast && (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" aria-hidden="true" />
            )}
            <span>{toastMessage}</span>
          </span>
          {onDismissToast && (
            <button
              type="button"
              onClick={onDismissToast}
              aria-label="Dismiss message"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#94A3B8] hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

interface SettingsToggleRowProps {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export function SettingsToggleRow({
  label,
  description,
  checked,
  onChange,
}: SettingsToggleRowProps) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-white">{label}</p>
        {description && (
          <p className="mt-0.5 text-xs text-[#94A3B8]">{description}</p>
        )}
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] ${
          checked
            ? 'border-[#00C6E8]/60 bg-gradient-to-r from-[#1261FF] to-[#00C6E8]'
            : 'border-[#253C66] bg-[#071021]'
        }`}
      >
        <span
          className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform duration-150 ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );
}

interface SettingsSaveFooterProps {
  label?: string;
  onSave: () => void;
  onCancel?: () => void;
  disabled?: boolean;
}

export function SettingsSaveFooter({
  label = 'Save Changes',
  onSave,
  onCancel,
  disabled = false,
}: SettingsSaveFooterProps) {
  return (
    <div className="mt-6 flex items-center justify-end gap-3 border-t border-[#162747] pt-5">
      {onCancel && (
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#1E355E] bg-[#081020] px-4 text-sm font-semibold text-[#CBD5E1] transition-colors hover:border-[#2C4B84] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] whitespace-nowrap"
        >
          Back
        </button>
      )}
      <button
        type="button"
        onClick={onSave}
        disabled={disabled}
        className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-6 text-sm font-bold text-white shadow-[0_10px_24px_-8px_rgba(0,198,232,0.55)] transition-[filter,transform] duration-150 hover:brightness-110 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap"
      >
        {label}
      </button>
    </div>
  );
}

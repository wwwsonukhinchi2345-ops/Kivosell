import { LogOut, X } from 'lucide-react';
import { useEffect } from 'react';

interface LogoutConfirmDialogProps {
  isOpen: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function LogoutConfirmDialog({
  isOpen,
  onCancel,
  onConfirm,
}: LogoutConfirmDialogProps) {
  useEffect(() => {
    if (!isOpen) return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCancel();
      }
    };

    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="logout-confirm-heading"
      className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6"
    >
      <button
        type="button"
        aria-label="Close logout confirmation"
        onClick={onCancel}
        className="fixed inset-0 bg-[#020612]/80 backdrop-blur-sm"
      />

      <div className="relative z-10 w-full max-w-sm rounded-2xl border border-[#1B2E52] bg-[#0D1729] p-5 shadow-[0_24px_60px_-16px_rgba(0,0,0,0.9)] sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-rose-500/30 bg-rose-500/15 text-rose-300">
            <LogOut className="h-5 w-5" aria-hidden="true" />
          </div>

          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel logout"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#94A3B8] transition-colors hover:bg-[#14223D] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <h2
          id="logout-confirm-heading"
          className="mt-4 font-display text-lg font-bold text-white"
        >
          Log out of KivoSell?
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-[#94A3B8]">
          You can sign back in anytime using your registered account. Your
          saved catalogues remain safe on this device.
        </p>

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#1E355E] bg-[#081020] px-4 text-sm font-semibold text-[#CBD5E1] transition-colors hover:border-[#2C4B84] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] whitespace-nowrap"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={onConfirm}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-rose-600 px-5 text-sm font-bold text-white shadow-[0_10px_24px_-8px_rgba(225,29,72,0.55)] transition-colors hover:bg-rose-500 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300 whitespace-nowrap"
          >
            Logout
          </button>
        </div>
      </div>
    </div>
  );
}

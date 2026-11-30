import { Users, X } from 'lucide-react';
import { useEffect } from 'react';

interface OrdersActionSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectContacts: () => void;
}

export function OrdersActionSheet({
  isOpen,
  onClose,
  onSelectContacts,
}: OrdersActionSheetProps) {
  useEffect(() => {
    if (!isOpen) return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Order options"
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close options menu"
        onClick={onClose}
        className="animate-sheet-backdrop fixed inset-0 bg-[#020612]/80 backdrop-blur-sm"
      />

      {/* Bottom Sheet Panel */}
      <div className="animate-sheet-up pb-safe relative z-10 w-full max-w-md rounded-t-3xl border border-[#1B2E52] bg-[#0D1729] p-4 shadow-[0_-18px_50px_-14px_rgba(2,8,23,0.95)] sm:rounded-3xl sm:p-5">
        {/* Drag Handle */}
        <div
          className="mx-auto mb-4 h-1 w-10 rounded-full bg-[#243B66] sm:hidden"
          aria-hidden="true"
        />

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              onSelectContacts();
            }}
            className="flex min-h-[52px] w-full items-center gap-3 rounded-2xl border border-[#1B2E52] bg-[#081020] px-4 text-left text-sm sm:text-[15px] font-semibold text-white transition-colors hover:border-[#00C6E8]/55 hover:bg-[#132240] hover:text-[#00C6E8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8]"
          >
            <Users className="h-5 w-5 shrink-0 text-[#00C6E8]" aria-hidden="true" />
            <span>Select Contacts</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl border border-[#1E355E] bg-transparent px-4 text-sm sm:text-[15px] font-semibold text-[#94A3B8] transition-colors hover:bg-[#12203A] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            <span>Cancel</span>
          </button>
        </div>
      </div>
    </div>
  );
}

import { X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface EditCatalogueTitleDialogProps {
  isOpen: boolean;
  initialTitle: string;
  initialCategory?: string;
  onClose: () => void;
  onSave: (title: string, category?: string) => void;
}

export function EditCatalogueTitleDialog({
  isOpen,
  initialTitle,
  initialCategory = '',
  onClose,
  onSave,
}: EditCatalogueTitleDialogProps) {
  const [titleInput, setTitleInput] = useState(initialTitle);
  const [categoryInput, setCategoryInput] = useState(initialCategory);
  const [validationError, setValidationError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setTitleInput(initialTitle);
    setCategoryInput(initialCategory);
    setValidationError(null);

    const frame = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [isOpen, initialTitle, initialCategory]);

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

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = titleInput.trim();
    if (!trimmed) {
      setValidationError('Please enter a catalogue title.');
      inputRef.current?.focus();
      return;
    }
    onSave(trimmed, categoryInput.trim());
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-catalogue-title-heading"
      className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close dialog"
        onClick={onClose}
        className="fixed inset-0 bg-[#020612]/80 backdrop-blur-sm"
      />

      {/* Dialog Card */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="relative z-10 w-full max-w-md rounded-2xl border border-[#1B2E52] bg-[#0D1729] p-5 shadow-[0_24px_60px_-16px_rgba(0,0,0,0.9)] sm:p-6"
      >
        <div className="flex items-center justify-between gap-3">
          <h2
            id="edit-catalogue-title-heading"
            className="font-display text-lg font-bold tracking-tight text-white"
          >
            Catalogue Details
          </h2>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close title dialog"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-[#94A3B8] transition-colors hover:bg-[#14223D] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 space-y-3.5">
          <div>
            <label
              htmlFor="catalogue-title-input"
              className="mb-1.5 block text-xs font-semibold text-[#94A3B8]"
            >
              Catalogue Title
            </label>
            <input
              ref={inputRef}
              id="catalogue-title-input"
              type="text"
              value={titleInput}
              maxLength={80}
              onChange={(event) => {
                setTitleInput(event.target.value);
                if (validationError) setValidationError(null);
              }}
              placeholder="Type catalogue title"
              aria-invalid={Boolean(validationError)}
              aria-describedby={
                validationError ? 'catalogue-title-error' : undefined
              }
              className={`h-12 w-full rounded-xl border bg-[#071021] px-4 text-sm sm:text-[15px] text-white placeholder:text-slate-500 transition-colors focus:outline-none ${
                validationError
                  ? 'border-rose-400/80 focus:border-rose-400'
                  : 'border-[#1E355E] focus:border-[#00C6E8]'
              }`}
            />

            {validationError && (
              <p
                id="catalogue-title-error"
                role="alert"
                className="mt-2 text-xs font-medium text-rose-300"
              >
                {validationError}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="catalogue-category-input"
              className="mb-1.5 block text-xs font-semibold text-[#94A3B8]"
            >
              Category (Optional)
            </label>
            <input
              id="catalogue-category-input"
              type="text"
              value={categoryInput}
              maxLength={50}
              onChange={(event) => setCategoryInput(event.target.value)}
              placeholder="e.g. Buckets, Mugs, Home & Kitchen, Apparel"
              className="h-11 w-full rounded-xl border border-[#1E355E] bg-[#071021] px-4 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#1E355E] bg-[#081020] px-4 text-sm font-semibold text-[#CBD5E1] transition-colors hover:border-[#2C4B84] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] whitespace-nowrap"
          >
            Cancel
          </button>

          <button
            type="submit"
            className="inline-flex min-h-[44px] min-w-[96px] items-center justify-center rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-5 text-sm font-bold tracking-wide text-white shadow-[0_10px_24px_-8px_rgba(0,198,232,0.55)] transition-[filter,transform] duration-150 hover:brightness-110 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 whitespace-nowrap"
          >
            SAVE
          </button>
        </div>
      </form>
    </div>
  );
}

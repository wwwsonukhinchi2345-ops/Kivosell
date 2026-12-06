import { BookOpen, Check, Globe, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { CatalogueItem } from '../../types/dashboard';

interface EditDomainModalProps {
  isOpen: boolean;
  initialDomain: string;
  onClose: () => void;
  onSave: (nextDomain: string) => void | Promise<void>;
}

export function EditDomainModal({
  isOpen,
  initialDomain,
  onClose,
  onSave,
}: EditDomainModalProps) {
  const [domainInput, setDomainInput] = useState(initialDomain);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setDomainInput(initialDomain);
    setError(null);
    const frame = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEscape);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen, initialDomain, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const cleaned = domainInput.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '').replace(/\.kivosell\.store$/, '');
    const validSlug = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(cleaned);
    if (!validSlug) {
      setError('Use only letters, numbers and hyphens for your KivoSell store name.');
      inputRef.current?.focus();
      return;
    }
    setIsSaving(true);
    setError(null);
    try {
      await onSave(cleaned + '.kivosell.store');
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save your store domain. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-store-domain-heading"
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
    >
      <button
        type="button"
        aria-label="Close domain modal"
        onClick={onClose}
        className="fixed inset-0 bg-[#020612]/80 backdrop-blur-sm"
      />

      <form
        onSubmit={handleSubmit}
        noValidate
        className="relative z-10 w-full max-w-md rounded-t-3xl border border-[#1B2E52] bg-[#0D1729] p-5 pb-7 shadow-[0_24px_60px_-16px_rgba(0,0,0,0.95)] sm:rounded-3xl sm:p-6"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1261FF]/20 text-[#00C6E8]">
              <Globe className="h-4 w-4" aria-hidden="true" />
            </span>
            <h2
              id="edit-store-domain-heading"
              className="font-display text-lg font-bold text-white"
            >
              Edit Store Domain
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-[#94A3B8] hover:bg-[#14223D] hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4">
          <label
            htmlFor="store-domain-input"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#94A3B8]"
          >
            Store Website Domain
          </label>
          <input
            id="store-domain-input"
            ref={inputRef}
            type="text"
            value={domainInput}
            onChange={(e) => {
              setDomainInput(e.target.value);
              if (error) setError(null);
            }}
            placeholder="yourbrand or yourbrand.kivosell.store"
            className="h-12 w-full rounded-xl border border-[#1E355E] bg-[#071021] px-4 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
          />
          <p className="mt-2 text-xs text-[#94A3B8]">Your public website will use the .kivosell.store address. Custom-domain DNS setup is managed separately.</p>
          {error && (
            <p role="alert" className="mt-2 text-xs font-medium text-rose-300">
              {error}
            </p>
          )}
        </div>

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#1E355E] bg-[#081020] px-4 text-sm font-semibold text-[#CBD5E1] hover:text-white disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-5 text-sm font-bold text-white shadow-[0_10px_24px_-8px_rgba(0,198,232,0.55)] hover:brightness-110"
          >
            {isSaving ? 'Saving…' : 'Save Domain'}
          </button>
        </div>
      </form>
    </div>
  );
}

interface PublishCataloguesModalProps {
  isOpen: boolean;
  catalogues: CatalogueItem[];
  selectedIds: string[];
  onClose: () => void;
  onSaveSelection: (nextSelectedIds: string[]) => void;
}

export function PublishCataloguesModal({
  isOpen,
  catalogues,
  selectedIds,
  onClose,
  onSaveSelection,
}: PublishCataloguesModalProps) {
  const [draftIds, setDraftIds] = useState<string[]>(selectedIds);

  useEffect(() => {
    if (!isOpen) return;
    setDraftIds(selectedIds);
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isOpen, selectedIds, onClose]);

  if (!isOpen) return null;

  const toggleCatalogue = (id: string) => {
    setDraftIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="publish-catalogues-heading"
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
    >
      <button
        type="button"
        aria-label="Close publish catalogues modal"
        onClick={onClose}
        className="fixed inset-0 bg-[#020612]/80 backdrop-blur-sm"
      />

      <div className="relative z-10 flex max-h-[82dvh] w-full max-w-md flex-col rounded-t-3xl border border-[#1B2E52] bg-[#0D1729] p-5 pb-6 shadow-[0_24px_60px_-16px_rgba(0,0,0,0.95)] sm:rounded-3xl sm:p-6">
        <div className="flex items-center justify-between gap-3 border-b border-[#162747] pb-3.5">
          <div>
            <h2
              id="publish-catalogues-heading"
              className="font-display text-lg font-bold text-white"
            >
              Publish Catalogues
            </h2>
            <p className="text-xs text-[#94A3B8]">
              Select catalogues to show on your store website
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-[#94A3B8] hover:bg-[#14223D] hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 flex-1 overflow-y-auto space-y-2.5">
          {catalogues.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#1E355E] bg-[#081020] px-4 py-8 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#0D1729] text-[#00C6E8]">
                <BookOpen className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="mt-3 text-sm font-semibold text-white">
                No catalogues created yet
              </p>
              <p className="mt-1 text-xs text-[#94A3B8]">
                Create a catalogue in the Catalogues tab first, then select it
                here to publish.
              </p>
            </div>
          ) : (
            catalogues.map((cat) => {
              const checked = draftIds.includes(cat.id);
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => toggleCatalogue(cat.id)}
                  className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-3.5 text-left transition-colors ${
                    checked
                      ? 'border-[#00C6E8] bg-[#122446]'
                      : 'border-[#1B2E52] bg-[#081020] hover:border-[#2B497E]'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-white truncate">
                      {cat.name}
                    </p>
                    <p className="mt-0.5 text-xs tabular-nums text-[#94A3B8]">
                      {cat.productCount}{' '}
                      {cat.productCount === 1 ? 'product' : 'products'}
                    </p>
                  </div>

                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border ${
                      checked
                        ? 'border-[#00C6E8] bg-gradient-to-r from-[#1261FF] to-[#00C6E8] text-white'
                        : 'border-[#2B497E] bg-[#0D1729] text-transparent'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div className="mt-5 flex items-center justify-end gap-2.5 border-t border-[#162747] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#1E355E] bg-[#081020] px-4 text-sm font-semibold text-[#CBD5E1] hover:text-white"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onSaveSelection(draftIds)}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-5 text-sm font-bold text-white shadow-[0_10px_24px_-8px_rgba(0,198,232,0.55)] hover:brightness-110"
          >
            Save ({draftIds.length})
          </button>
        </div>
      </div>
    </div>
  );
}

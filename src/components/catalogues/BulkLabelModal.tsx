import { Check, Plus, Tag, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { CatalogueItem, CatalogueLabel } from '../../types/dashboard';

interface BulkLabelModalProps {
  mode: 'add' | 'remove' | null;
  selectedCatalogues: CatalogueItem[];
  labels: CatalogueLabel[];
  isSubmitting?: boolean;
  onClose: () => void;
  onConfirm: (labelIds: string[]) => Promise<void> | void;
  onOpenCreateLabel: () => void;
}

export function BulkLabelModal({
  mode,
  selectedCatalogues,
  labels,
  isSubmitting = false,
  onClose,
  onConfirm,
  onOpenCreateLabel,
}: BulkLabelModalProps) {
  const [chosenLabelIds, setChosenLabelIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!mode) return;
    setChosenLabelIds([]);
    setError(null);
  }, [mode]);

  useEffect(() => {
    if (!mode) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, onClose]);

  const appliedCountByLabel = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const label of labels) counts[label.id] = 0;
    for (const cat of selectedCatalogues) {
      for (const id of cat.labelIds ?? []) {
        if (id in counts) counts[id] += 1;
      }
    }
    return counts;
  }, [labels, selectedCatalogues]);

  const visibleLabels = useMemo(() => {
    if (mode !== 'remove') return labels;
    return labels.filter((lbl) => (appliedCountByLabel[lbl.id] ?? 0) > 0);
  }, [mode, labels, appliedCountByLabel]);

  if (!mode) return null;

  const toggleLabel = (labelId: string) => {
    setError(null);
    setChosenLabelIds((prev) =>
      prev.includes(labelId)
        ? prev.filter((id) => id !== labelId)
        : [...prev, labelId]
    );
  };

  const handleSubmit = async () => {
    if (chosenLabelIds.length === 0) {
      setError(
        mode === 'add'
          ? 'Select at least one label to apply.'
          : 'Select at least one label to remove.'
      );
      return;
    }
    try {
      await onConfirm(chosenLabelIds);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update labels.');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bulk-label-heading"
      className="fixed inset-0 z-[70] flex items-end justify-center bg-[#020612]/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[86dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-[#1B2E52] bg-[#0D1729] shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-[#152544] px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2
              id="bulk-label-heading"
              className="font-display text-lg font-bold text-white"
            >
              {mode === 'add' ? 'Add Catalogue Labels' : 'Remove Catalogue Labels'}
            </h2>
            <p className="mt-0.5 text-xs tabular-nums text-[#94A3B8]">
              {selectedCatalogues.length}{' '}
              {selectedCatalogues.length === 1 ? 'catalogue' : 'catalogues'}{' '}
              selected
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#94A3B8] hover:bg-[#142340] hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4 sm:px-6">
          {visibleLabels.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#1E355E] bg-[#081020] px-4 py-8 text-center">
              <p className="text-sm font-semibold text-white">
                {mode === 'add'
                  ? 'No labels created yet'
                  : 'No labels currently applied to selected catalogues'}
              </p>
              <p className="mt-1 text-xs text-[#94A3B8]">
                {mode === 'add'
                  ? 'Create a label below to organize these catalogues.'
                  : 'Select catalogues that already have labels assigned.'}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {visibleLabels.map((label) => {
                const checked = chosenLabelIds.includes(label.id);
                const appliedCount = appliedCountByLabel[label.id] ?? 0;

                return (
                  <button
                    key={label.id}
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    onClick={() => toggleLabel(label.id)}
                    className={`flex min-h-[50px] w-full items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-left transition-colors ${
                      checked
                        ? mode === 'remove'
                          ? 'border-rose-500/60 bg-rose-950/25 text-white'
                          : 'border-[#00C6E8]/60 bg-[#1261FF]/15 text-white'
                        : 'border-[#1B2E52] bg-[#081020]/85 text-[#CBD5E1] hover:border-[#00C6E8]/40 hover:text-white'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Tag
                        className={`h-4 w-4 shrink-0 ${
                          checked
                            ? mode === 'remove'
                              ? 'text-rose-400'
                              : 'text-[#00C6E8]'
                            : 'text-[#64748B]'
                        }`}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">
                          {label.name}
                        </p>
                        {appliedCount > 0 && (
                          <p className="text-[11px] tabular-nums text-[#94A3B8]">
                            Applied to {appliedCount} of {selectedCatalogues.length}
                          </p>
                        )}
                      </div>
                    </div>

                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                        checked
                          ? mode === 'remove'
                            ? 'border-rose-400 bg-rose-600 text-white'
                            : 'border-[#00C6E8] bg-gradient-to-r from-[#1261FF] to-[#00C6E8] text-white'
                          : 'border-[#334155] bg-[#0D1729]'
                      }`}
                    >
                      {checked && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {mode === 'add' && (
            <button
              type="button"
              onClick={onOpenCreateLabel}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#1E355E] bg-[#081020]/60 px-4 text-xs sm:text-sm font-semibold text-[#00C6E8] hover:border-[#00C6E8]/60"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Create New Label</span>
            </button>
          )}

          {error && (
            <p role="alert" className="text-xs font-medium text-rose-400">
              {error}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[#152544] bg-[#081020]/90 px-5 py-4 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#1B2E52] bg-[#0D1729] px-5 text-sm font-semibold text-[#CBD5E1] hover:text-white"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isSubmitting || visibleLabels.length === 0}
            onClick={handleSubmit}
            className={`inline-flex min-h-[44px] items-center justify-center rounded-xl px-5 text-sm font-semibold text-white disabled:opacity-50 ${
              mode === 'remove'
                ? 'bg-rose-600 hover:bg-rose-500'
                : 'bg-gradient-to-r from-[#1261FF] to-[#00C6E8] hover:brightness-110'
            }`}
          >
            {isSubmitting
              ? 'Applying...'
              : mode === 'add'
                ? 'Apply Labels'
                : 'Remove Labels'}
          </button>
        </div>
      </div>
    </div>
  );
}

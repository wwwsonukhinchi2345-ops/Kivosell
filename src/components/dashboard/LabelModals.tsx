import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Check,
  ChevronRight,
  Pencil,
  Plus,
  Search,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type { CatalogueItem, CatalogueLabel } from '../../types/dashboard';

interface CreateLabelModalProps {
  isOpen: boolean;
  existingLabels: CatalogueLabel[];
  onClose: () => void;
  onCreateLabel: (name: string) => { ok: boolean; error?: string };
}

export function CreateLabelModal({
  isOpen,
  existingLabels,
  onClose,
  onCreateLabel,
}: CreateLabelModalProps) {
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setName('');
    setError(null);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter a label name.');
      return;
    }

    const isDuplicate = existingLabels.some(
      (label) => label.name.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (isDuplicate) {
      setError('A label with this name already exists.');
      return;
    }

    const result = onCreateLabel(trimmed);
    if (!result.ok) {
      setError(result.error ?? 'Could not create label.');
      return;
    }
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-label-heading"
      className="fixed inset-0 z-[75] flex items-end justify-center bg-[#020612]/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-t-3xl border border-[#1B2E52] bg-[#0D1729] p-5 shadow-2xl sm:rounded-3xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#1261FF]/25 to-[#00C6E8]/20 text-[#00C6E8]">
              <Tag className="h-4 w-4" aria-hidden="true" />
            </span>
            <h2
              id="create-label-heading"
              className="font-display text-lg font-bold text-white"
            >
              Create New Label
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-[#94A3B8] transition-colors hover:bg-[#142340] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="new-catalogue-label-input"
              className="block text-xs font-semibold uppercase tracking-wider text-[#94A3B8]"
            >
              Label Name
            </label>
            <input
              id="new-catalogue-label-input"
              type="text"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                if (error) setError(null);
              }}
              placeholder="e.g. Wholesale, Festive, Amit"
              maxLength={40}
              autoFocus
              className="mt-2 h-12 w-full rounded-xl border border-[#1B2E52] bg-[#081020] px-4 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
            />
            {error && (
              <p role="alert" className="mt-2 text-xs font-medium text-rose-400">
                {error}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#1B2E52] bg-[#081020] px-5 text-sm font-semibold text-[#CBD5E1] transition-colors hover:border-[#00C6E8]/40 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-6 text-sm font-semibold text-white shadow-[0_8px_22px_-6px_rgba(0,198,232,0.55)] transition-[filter,transform] hover:brightness-110 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface ManageLabelsModalProps {
  isOpen: boolean;
  labels: CatalogueLabel[];
  catalogues: CatalogueItem[];
  onClose: () => void;
  onOpenCreateLabel: () => void;
  onOpenLabelDetails: (labelId: string) => void;
  onRenameLabel: (
    labelId: string,
    newName: string
  ) => { ok: boolean; error?: string };
  onDeleteLabel: (labelId: string) => void;
}

export function ManageLabelsModal({
  isOpen,
  labels,
  catalogues,
  onClose,
  onOpenCreateLabel,
  onOpenLabelDetails,
  onRenameLabel,
  onDeleteLabel,
}: ManageLabelsModalProps) {
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingLabelId, setEditingLabelId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [pendingDeleteLabel, setPendingDeleteLabel] =
    useState<CatalogueLabel | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setIsEditMode(false);
      setEditingLabelId(null);
      setEditingName('');
      setEditError(null);
      setPendingDeleteLabel(null);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (pendingDeleteLabel) {
          setPendingDeleteLabel(null);
        } else if (editingLabelId) {
          setEditingLabelId(null);
          setEditError(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, pendingDeleteLabel, editingLabelId, onClose]);

  const catalogueCountsByLabel = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const label of labels) {
      counts[label.id] = 0;
    }
    for (const cat of catalogues) {
      for (const lid of cat.labelIds ?? []) {
        if (lid in counts) {
          counts[lid] += 1;
        }
      }
    }
    return counts;
  }, [labels, catalogues]);

  if (!isOpen) return null;

  const startRename = (label: CatalogueLabel) => {
    setEditingLabelId(label.id);
    setEditingName(label.name);
    setEditError(null);
  };

  const handleRenameSubmit = (event: FormEvent, labelId: string) => {
    event.preventDefault();
    const result = onRenameLabel(labelId, editingName);
    if (!result.ok) {
      setEditError(result.error ?? 'Could not rename label.');
      return;
    }
    setEditingLabelId(null);
    setEditingName('');
    setEditError(null);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="manage-labels-heading"
      className="fixed inset-0 z-[60] flex items-end justify-center bg-[#020612]/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-[#1B2E52] bg-[#0D1729] shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#152544] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#1261FF]/25 to-[#00C6E8]/20 text-[#00C6E8]">
              <Tag className="h-4 w-4" aria-hidden="true" />
            </span>
            <h2
              id="manage-labels-heading"
              className="font-display text-lg font-bold text-white truncate"
            >
              Catalogue Labels
            </h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {labels.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setIsEditMode((prev) => !prev);
                  setEditingLabelId(null);
                  setEditError(null);
                }}
                className={`inline-flex min-h-[40px] items-center justify-center rounded-xl px-3.5 text-xs sm:text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] ${
                  isEditMode
                    ? 'bg-gradient-to-r from-[#1261FF] to-[#00C6E8] text-white'
                    : 'border border-[#1B2E52] bg-[#081020] text-[#00C6E8] hover:border-[#00C6E8]/50'
                }`}
              >
                {isEditMode ? 'Done' : 'Edit'}
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Catalogue Labels"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-[#94A3B8] transition-colors hover:bg-[#142340] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Label List */}
        <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6">
          {labels.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#1E355E] bg-[#081020]/70 px-5 py-10 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-[#1B2E52] bg-[#0D1729] text-[#00C6E8]">
                <Tag className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="mt-3 font-display text-base font-semibold text-white">
                No catalogue labels yet
              </p>
              <p className="mt-1 text-xs sm:text-sm text-[#94A3B8]">
                Create labels to group and filter your catalogues by customer,
                season, or category.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#152544] rounded-2xl border border-[#1B2E52] bg-[#081020]/70">
              {labels.map((label) => {
                const count = catalogueCountsByLabel[label.id] ?? 0;
                const isRenaming = isEditMode && editingLabelId === label.id;

                return (
                  <li key={label.id} className="px-3.5 py-2.5 sm:px-4">
                    {isRenaming ? (
                      <form
                        onSubmit={(event) => handleRenameSubmit(event, label.id)}
                        className="space-y-2"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={editingName}
                            onChange={(event) => {
                              setEditingName(event.target.value);
                              if (editError) setEditError(null);
                            }}
                            maxLength={40}
                            autoFocus
                            aria-label={`Rename label ${label.name}`}
                            className="h-10 min-w-0 flex-1 rounded-xl border border-[#00C6E8]/60 bg-[#0D1729] px-3 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                          />
                          <button
                            type="submit"
                            aria-label="Save label name"
                            className="inline-flex h-10 items-center justify-center rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-3.5 text-xs font-semibold text-white hover:brightness-110"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingLabelId(null);
                              setEditError(null);
                            }}
                            aria-label="Cancel rename"
                            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#1B2E52] bg-[#0D1729] text-[#94A3B8] hover:text-white"
                          >
                            <X className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                        {editError && (
                          <p
                            role="alert"
                            className="text-xs font-medium text-rose-400"
                          >
                            {editError}
                          </p>
                        )}
                      </form>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm sm:text-[15px] font-semibold text-white">
                            {label.name}
                          </p>
                          <p className="text-xs tabular-nums text-[#94A3B8]">
                            {count} {count === 1 ? 'catalogue' : 'catalogues'}
                          </p>
                        </div>

                        {isEditMode ? (
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => startRename(label)}
                              aria-label={`Rename ${label.name}`}
                              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#1B2E52] bg-[#0D1729] text-[#00C6E8] transition-colors hover:border-[#00C6E8]/50 hover:text-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8]"
                            >
                              <Pencil className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDeleteLabel(label)}
                              aria-label={`Delete ${label.name}`}
                              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-rose-500/30 bg-rose-950/30 text-rose-400 transition-colors hover:bg-rose-950/60 hover:text-rose-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onOpenLabelDetails(label.id)}
                            aria-label={`Open ${label.name} catalogues`}
                            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#94A3B8] transition-colors hover:bg-[#142340] hover:text-[#00C6E8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8]"
                          >
                            <ChevronRight
                              className="h-5 w-5"
                              aria-hidden="true"
                            />
                          </button>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer: Create New Label */}
        <div className="border-t border-[#152544] bg-[#081020]/90 px-5 py-4 sm:px-6">
          <button
            type="button"
            onClick={onOpenCreateLabel}
            className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-5 text-sm font-semibold text-white shadow-[0_10px_24px_-8px_rgba(0,198,232,0.55)] transition-[filter,transform] hover:brightness-110 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Create New Label</span>
          </button>
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      {pendingDeleteLabel && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="delete-label-title"
          aria-describedby="delete-label-desc"
          className="fixed inset-0 z-[80] flex items-center justify-center bg-[#020612]/80 p-4 backdrop-blur-sm"
          onClick={(e) => {
            e.stopPropagation();
            setPendingDeleteLabel(null);
          }}
        >
          <div
            className="w-full max-w-sm rounded-3xl border border-[#1B2E52] bg-[#0D1729] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-500/35 bg-rose-950/50 text-rose-400">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3
                id="delete-label-title"
                className="font-display text-base sm:text-lg font-bold text-white"
              >
                Delete label &ldquo;{pendingDeleteLabel.name}&rdquo;?
              </h3>
            </div>

            <p
              id="delete-label-desc"
              className="mt-3 text-sm leading-relaxed text-[#94A3B8]"
            >
              This label will be removed from any assigned catalogues. Your
              catalogues themselves will not be deleted.
            </p>

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setPendingDeleteLabel(null)}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#1B2E52] bg-[#081020] px-4 text-sm font-semibold text-[#CBD5E1] hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteLabel(pendingDeleteLabel.id);
                  setPendingDeleteLabel(null);
                }}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-rose-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-rose-500"
              >
                Delete Label
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface LabelDetailsModalProps {
  label: CatalogueLabel | null;
  catalogues: CatalogueItem[];
  onBackToManage: () => void;
  onClose: () => void;
  onToggleCatalogueInLabel: (catalogueId: string, labelId: string) => void;
}

export function LabelDetailsModal({
  label,
  catalogues,
  onBackToManage,
  onClose,
  onToggleCatalogueInLabel,
}: LabelDetailsModalProps) {
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    setSearchQuery('');
  }, [label?.id]);

  useEffect(() => {
    if (!label) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [label, onClose]);

  const { assignedCatalogues, availableCatalogues } = useMemo(() => {
    if (!label) {
      return { assignedCatalogues: [], availableCatalogues: [] };
    }
    const q = searchQuery.trim().toLowerCase();
    const matches = (cat: CatalogueItem) =>
      !q || cat.name.toLowerCase().includes(q);

    const assigned: CatalogueItem[] = [];
    const available: CatalogueItem[] = [];

    for (const cat of catalogues) {
      if (!matches(cat)) continue;
      if (cat.labelIds?.includes(label.id)) {
        assigned.push(cat);
      } else {
        available.push(cat);
      }
    }

    return {
      assignedCatalogues: assigned,
      availableCatalogues: available,
    };
  }, [label, catalogues, searchQuery]);

  if (!label) return null;

  const totalAssigned = catalogues.filter((cat) =>
    cat.labelIds?.includes(label.id)
  ).length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="label-details-heading"
      className="fixed inset-0 z-[65] flex items-end justify-center bg-[#020612]/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-[#1B2E52] bg-[#0D1729] shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-2 border-b border-[#152544] px-4 py-3.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={onBackToManage}
              aria-label="Back to Catalogue Labels"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#CBD5E1] transition-colors hover:bg-[#142340] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8]"
            >
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <h2
                id="label-details-heading"
                className="font-display text-base sm:text-lg font-bold text-white truncate"
              >
                {label.name}
              </h2>
              <p className="text-xs tabular-nums text-[#94A3B8]">
                {totalAssigned}{' '}
                {totalAssigned === 1 ? 'catalogue' : 'catalogues'} assigned
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Label Details"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#94A3B8] transition-colors hover:bg-[#142340] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Search Bar */}
        <div className="border-b border-[#152544] px-4 py-3 sm:px-6">
          <div className="relative flex items-center">
            <Search
              className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#94A3B8]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search catalogues..."
              className="h-11 w-full rounded-xl border border-[#1B2E52] bg-[#081020] pl-10 pr-9 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2 inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#94A3B8] hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Assigned & Available Catalogues */}
        <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4 sm:px-6">
          {catalogues.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#1E355E] bg-[#081020]/70 px-5 py-10 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-[#1B2E52] bg-[#0D1729] text-[#00C6E8]">
                <BookOpen className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="mt-3 font-display text-base font-semibold text-white">
                No catalogues created yet
              </p>
              <p className="mt-1 text-xs sm:text-sm text-[#94A3B8]">
                Create a catalogue from the Dashboard first, then assign it to
                &ldquo;{label.name}&rdquo;.
              </p>
            </div>
          ) : (
            <>
              {/* Assigned Section */}
              <section aria-label="Assigned catalogues">
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#94A3B8]">
                  Assigned to {label.name} ({assignedCatalogues.length})
                </h3>

                {assignedCatalogues.length === 0 ? (
                  <p className="rounded-xl border border-[#152544] bg-[#081020]/50 px-4 py-3 text-xs sm:text-sm text-[#94A3B8]">
                    {searchQuery.trim()
                      ? 'No assigned catalogues match your search.'
                      : 'No catalogues assigned to this label yet.'}
                  </p>
                ) : (
                  <ul className="divide-y divide-[#152544] rounded-2xl border border-[#1B2E52] bg-[#081020]/80">
                    {assignedCatalogues.map((cat) => (
                      <li
                        key={cat.id}
                        className="flex items-center justify-between gap-3 px-3.5 py-3"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-white">
                            {cat.name}
                          </p>
                          <p className="text-xs tabular-nums text-[#94A3B8]">
                            {cat.productCount}{' '}
                            {cat.productCount === 1 ? 'Product' : 'Products'}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            onToggleCatalogueInLabel(cat.id, label.id)
                          }
                          className="inline-flex min-h-[38px] shrink-0 items-center justify-center rounded-xl border border-rose-500/30 bg-rose-950/30 px-3 text-xs font-semibold text-rose-300 transition-colors hover:bg-rose-950/60 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                        >
                          Remove
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {/* Available Catalogues to Add */}
              <section aria-label="Add existing catalogues">
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#94A3B8]">
                  Add Existing Catalogues ({availableCatalogues.length})
                </h3>

                {availableCatalogues.length === 0 ? (
                  <p className="rounded-xl border border-[#152544] bg-[#081020]/50 px-4 py-3 text-xs sm:text-sm text-[#94A3B8]">
                    {searchQuery.trim()
                      ? 'No unassigned catalogues match your search.'
                      : 'All existing catalogues are already assigned to this label.'}
                  </p>
                ) : (
                  <ul className="divide-y divide-[#152544] rounded-2xl border border-[#1B2E52] bg-[#081020]/80">
                    {availableCatalogues.map((cat) => (
                      <li
                        key={cat.id}
                        className="flex items-center justify-between gap-3 px-3.5 py-3"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-white">
                            {cat.name}
                          </p>
                          <p className="text-xs tabular-nums text-[#94A3B8]">
                            {cat.productCount}{' '}
                            {cat.productCount === 1 ? 'Product' : 'Products'}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            onToggleCatalogueInLabel(cat.id, label.id)
                          }
                          className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-3.5 text-xs font-semibold text-white shadow-[0_6px_16px_-6px_rgba(0,198,232,0.5)] hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Add</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

interface AssignCatalogueLabelsModalProps {
  catalogue: CatalogueItem | null;
  labels: CatalogueLabel[];
  onClose: () => void;
  onSaveLabels: (catalogueId: string, labelIds: string[]) => void;
  onOpenCreateLabel?: () => void;
}

export function AssignCatalogueLabelsModal({
  catalogue,
  labels,
  onClose,
  onSaveLabels,
  onOpenCreateLabel,
}: AssignCatalogueLabelsModalProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    if (!catalogue) return;
    setSelectedIds(catalogue.labelIds ?? []);
  }, [catalogue]);

  useEffect(() => {
    if (!catalogue) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [catalogue, onClose]);

  if (!catalogue) return null;

  const toggleId = (labelId: string) => {
    setSelectedIds((prev) =>
      prev.includes(labelId)
        ? prev.filter((id) => id !== labelId)
        : [...prev, labelId]
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="assign-labels-heading"
      className="fixed inset-0 z-[65] flex items-end justify-center bg-[#020612]/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[86dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-[#1B2E52] bg-[#0D1729] shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#152544] px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2
              id="assign-labels-heading"
              className="font-display text-base sm:text-lg font-bold text-white truncate"
            >
              Assign Labels
            </h2>
            <p className="mt-0.5 text-xs text-[#94A3B8] truncate">
              {catalogue.name.trim() || 'Untitled Catalogue'}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#94A3B8] transition-colors hover:bg-[#142340] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Checklist */}
        <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6">
          {labels.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#1E355E] bg-[#081020]/70 px-4 py-8 text-center">
              <p className="text-sm font-semibold text-white">
                No labels available
              </p>
              <p className="mt-1 text-xs text-[#94A3B8]">
                Create a label first to organize this catalogue.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {labels.map((label) => {
                const isChecked = selectedIds.includes(label.id);
                return (
                  <button
                    key={label.id}
                    type="button"
                    role="checkbox"
                    aria-checked={isChecked}
                    onClick={() => toggleId(label.id)}
                    className={`flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] ${
                      isChecked
                        ? 'border-[#00C6E8]/60 bg-[#1261FF]/15 text-white'
                        : 'border-[#1B2E52] bg-[#081020]/80 text-[#CBD5E1] hover:border-[#00C6E8]/35 hover:text-white'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <Tag
                        className={`h-4 w-4 shrink-0 ${
                          isChecked ? 'text-[#00C6E8]' : 'text-[#64748B]'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="truncate text-sm font-semibold">
                        {label.name}
                      </span>
                    </span>

                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                        isChecked
                          ? 'border-[#00C6E8] bg-gradient-to-r from-[#1261FF] to-[#00C6E8] text-white'
                          : 'border-[#334155] bg-[#0D1729]'
                      }`}
                    >
                      {isChecked && (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {onOpenCreateLabel && (
            <button
              type="button"
              onClick={onOpenCreateLabel}
              className="mt-3 inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#1E355E] bg-[#081020]/50 px-4 text-xs sm:text-sm font-semibold text-[#00C6E8] transition-colors hover:border-[#00C6E8]/60 hover:bg-[#0D1729]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Create New Label</span>
            </button>
          )}
        </div>

        {/* Footer */}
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
            onClick={() => {
              onSaveLabels(catalogue.id, selectedIds);
              onClose();
            }}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-6 text-sm font-semibold text-white shadow-[0_8px_20px_-6px_rgba(0,198,232,0.55)] hover:brightness-110"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}

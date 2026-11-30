import { BookOpen, Check, ImagePlus, Plus, Trash2, Upload, X } from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import type {
  Catalogue,
  CatalogueLabel,
  CatalogueVisibility,
} from '../../../types/portal';

export interface CatalogueFormValues {
  title: string;
  description: string;
  coverImage: string;
  visibility: CatalogueVisibility;
  labelIds: string[];
}

interface CatalogueFormModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  initialCatalogue?: Catalogue | null;
  availableLabels: CatalogueLabel[];
  defaultLabelId?: string | null;
  onClose: () => void;
  onSubmit: (values: CatalogueFormValues) => void;
  onOpenCreateLabel: () => void;
}

export function isSafeCoverImageUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('data:image/')) return true;
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function CatalogueFormModal({
  isOpen,
  mode,
  initialCatalogue,
  availableLabels,
  defaultLabelId,
  onClose,
  onSubmit,
  onOpenCreateLabel,
}: CatalogueFormModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [coverImage, setCoverImage] = useState('');
  const [visibility, setVisibility] = useState<CatalogueVisibility>('published');
  const [selectedLabelIds, setSelectedLabelIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const titleInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (mode === 'edit' && initialCatalogue) {
      setTitle(initialCatalogue.name);
      setDescription(initialCatalogue.description ?? '');
      setCoverImage(initialCatalogue.coverImage ?? '');
      setVisibility(
        initialCatalogue.visibility === 'draft' ? 'draft' : 'published'
      );
      setSelectedLabelIds(initialCatalogue.labelIds ?? []);
    } else {
      setTitle('');
      setDescription('');
      setCoverImage('');
      setVisibility('published');
      setSelectedLabelIds(
        defaultLabelId && defaultLabelId !== 'all' ? [defaultLabelId] : []
      );
    }
    setError(null);
    const frame = window.requestAnimationFrame(() => {
      titleInputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [isOpen, mode, initialCatalogue, defaultLabelId]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleFileSelected = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (PNG, JPG, WebP).');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Cover image must be smaller than 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCoverImage(reader.result);
        setError(null);
      }
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  const toggleLabel = (labelId: string) => {
    setSelectedLabelIds((prev) =>
      prev.includes(labelId)
        ? prev.filter((id) => id !== labelId)
        : [...prev, labelId]
    );
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Please enter a catalogue title.');
      titleInputRef.current?.focus();
      return;
    }
    if (!isSafeCoverImageUrl(coverImage)) {
      setError('Cover image URL must start with https://, http://, or /.');
      return;
    }

    onSubmit({
      title: trimmedTitle,
      description: description.trim(),
      coverImage: coverImage.trim(),
      visibility,
      labelIds: selectedLabelIds,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="catalogue-form-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#020612]/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        noValidate
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-[#1E2D47] bg-[#0D1729] shadow-2xl sm:rounded-3xl"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#1E2D47] px-5 py-4 sm:px-6">
          <div>
            <h2
              id="catalogue-form-modal-title"
              className="font-display text-lg font-bold text-white"
            >
              {mode === 'create' ? 'Create Catalogue' : 'Edit Catalogue Details'}
            </h2>
            <p className="mt-0.5 text-xs text-[#94A3B8]">
              {mode === 'create'
                ? 'Organize products under a custom catalogue tailored to your business.'
                : 'Update title, cover image, description, visibility, or labels.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#94A3B8] hover:bg-[#101C32] hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Fields */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
          {/* Title */}
          <div>
            <label
              htmlFor="portal-catalogue-title"
              className="block text-xs font-semibold text-[#CBD5E1]"
            >
              Catalogue Title <span className="text-[#00C6E8]">*</span>
            </label>
            <input
              ref={titleInputRef}
              id="portal-catalogue-title"
              type="text"
              maxLength={80}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError(null);
              }}
              placeholder="e.g. Bucket, Mug, Plastic Products, Steel Products"
              className="mt-1.5 h-11 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
            />
          </div>

          {/* Cover Image */}
          <div>
            <span className="block text-xs font-semibold text-[#CBD5E1]">
              Catalogue Cover Image (Optional)
            </span>

            <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#1E2D47] bg-[#050B18]">
                {coverImage && isSafeCoverImageUrl(coverImage) ? (
                  <img
                    src={coverImage}
                    alt={title || 'Catalogue cover preview'}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <BookOpen
                    className="h-6 w-6 text-[#00C6E8]"
                    aria-hidden="true"
                  />
                )}
              </div>

              <div className="flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileSelected}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#1E2D47] bg-[#101C32] px-3 text-xs font-semibold text-white hover:border-[#00C6E8]/50 hover:text-[#00C6E8]"
                  >
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Upload Image</span>
                  </button>

                  {coverImage && (
                    <button
                      type="button"
                      onClick={() => setCoverImage('')}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs font-semibold text-rose-300 hover:border-rose-500/40"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>

                <div className="relative">
                  <ImagePlus
                    className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#94A3B8]"
                    aria-hidden="true"
                  />
                  <input
                    type="url"
                    value={coverImage.startsWith('data:') ? '' : coverImage}
                    onChange={(e) => {
                      setCoverImage(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="Or paste cover image URL (https://...)"
                    className="h-9 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] pl-8 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Description */}
          <div>
            <label
              htmlFor="portal-catalogue-description"
              className="block text-xs font-semibold text-[#CBD5E1]"
            >
              Description (Optional)
            </label>
            <textarea
              id="portal-catalogue-description"
              rows={3}
              maxLength={300}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add wholesale range notes, sizing overview, or customer info..."
              className="mt-1.5 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
            />
          </div>

          {/* Visibility */}
          <div>
            <span className="block text-xs font-semibold text-[#CBD5E1]">
              Visibility Status
            </span>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              {(
                [
                  {
                    id: 'published',
                    title: 'Published',
                    hint: 'Visible on public KivoSell Store',
                  },
                  {
                    id: 'draft',
                    title: 'Draft',
                    hint: 'Hidden inside merchant portal',
                  },
                ] as const
              ).map((opt) => {
                const active = visibility === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setVisibility(opt.id)}
                    className={`rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                      active
                        ? 'border-[#00C6E8] bg-[#101C32]'
                        : 'border-[#1E2D47] bg-[#050B18] hover:border-[#00C6E8]/40'
                    }`}
                  >
                    <p
                      className={`text-xs sm:text-sm font-semibold ${
                        active ? 'text-[#00C6E8]' : 'text-white'
                      }`}
                    >
                      {opt.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#94A3B8]">
                      {opt.hint}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Labels */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="block text-xs font-semibold text-[#CBD5E1]">
                Catalogue Labels (Optional)
              </span>
              <button
                type="button"
                onClick={onOpenCreateLabel}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#00C6E8] hover:underline"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Create Label</span>
              </button>
            </div>

            {availableLabels.length === 0 ? (
              <p className="mt-1.5 text-xs text-[#94A3B8]">
                No labels created yet. Click Create Label to add one.
              </p>
            ) : (
              <div className="mt-2 flex flex-wrap gap-2">
                {availableLabels.map((lbl) => {
                  const selected = selectedLabelIds.includes(lbl.id);
                  return (
                    <button
                      key={lbl.id}
                      type="button"
                      onClick={() => toggleLabel(lbl.id)}
                      className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors ${
                        selected
                          ? 'border-[#00C6E8] bg-gradient-to-r from-[#1261FF] to-[#00C6E8] text-white'
                          : 'border-[#1E2D47] bg-[#050B18] text-[#CBD5E1] hover:border-[#00C6E8]/50'
                      }`}
                    >
                      {selected && (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{lbl.name}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-rose-500/40 bg-rose-950/35 px-3.5 py-2.5 text-xs font-medium text-rose-200"
            >
              {error}
            </p>
          )}
        </div>

        {/* Footer Buttons */}
        <div className="flex items-center justify-end gap-2.5 border-t border-[#1E2D47] bg-[#091224] px-5 py-4 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[42px] items-center justify-center rounded-xl border border-[#1E2D47] bg-[#101C32] px-4 text-xs sm:text-sm font-semibold text-[#CBD5E1] hover:text-white"
          >
            Cancel
          </button>

          <button
            type="submit"
            className="inline-flex min-h-[42px] items-center justify-center rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-5 text-xs sm:text-sm font-semibold text-white shadow-[0_8px_22px_-8px_rgba(0,198,232,0.55)] hover:brightness-110"
          >
            {mode === 'create' ? 'Create Catalogue' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}

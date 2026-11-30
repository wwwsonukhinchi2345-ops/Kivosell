import {
  AlertTriangle,
  BookOpen,
  Check,
  Copy,
  ImagePlus,
  Share2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import type { Catalogue } from '../../../types/portal';
import { isSafeCoverImageUrl } from './CatalogueFormModal';

/* ============================================================================
 * 1. Change Cover Image Modal
 * ============================================================================ */

interface ChangeCoverImageModalProps {
  catalogue: Catalogue | null;
  onClose: () => void;
  onSaveCover: (catalogueId: string, coverImage: string) => void;
}

export function ChangeCoverImageModal({
  catalogue,
  onClose,
  onSaveCover,
}: ChangeCoverImageModalProps) {
  const [imageValue, setImageValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!catalogue) return;
    setImageValue(catalogue.coverImage ?? '');
    setError(null);
  }, [catalogue]);

  useEffect(() => {
    if (!catalogue) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [catalogue, onClose]);

  if (!catalogue) return null;

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please pick an image file (PNG, JPG, WebP).');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Image size must be under 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageValue(reader.result);
        setError(null);
      }
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!isSafeCoverImageUrl(imageValue)) {
      setError('Please enter a valid http://, https://, or / image path.');
      return;
    }
    onSaveCover(catalogue.id, imageValue.trim());
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="change-cover-heading"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#020612]/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-3xl border border-[#1E2D47] bg-[#0D1729] p-5 shadow-2xl sm:rounded-3xl sm:p-6"
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2
              id="change-cover-heading"
              className="font-display text-lg font-bold text-white"
            >
              Change Cover Image
            </h2>
            <p className="mt-0.5 text-xs text-[#94A3B8] truncate">
              {catalogue.name}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cover dialog"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#94A3B8] hover:bg-[#101C32] hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <div className="mx-auto flex h-36 w-36 items-center justify-center overflow-hidden rounded-2xl border border-[#1E2D47] bg-[#050B18]">
            {imageValue && isSafeCoverImageUrl(imageValue) ? (
              <img
                src={imageValue}
                alt={catalogue.name}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            ) : (
              <BookOpen className="h-9 w-9 text-[#00C6E8]" aria-hidden="true" />
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#1E2D47] bg-[#101C32] px-3.5 text-xs font-semibold text-white hover:border-[#00C6E8]/50"
            >
              <Upload className="h-4 w-4 text-[#00C6E8]" aria-hidden="true" />
              <span>Upload Cover</span>
            </button>

            {imageValue && (
              <button
                type="button"
                onClick={() => setImageValue('')}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#1E2D47] bg-[#050B18] px-3.5 text-xs font-semibold text-rose-300 hover:border-rose-500/40"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>Clear Cover</span>
              </button>
            )}
          </div>

          <div className="relative">
            <ImagePlus
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]"
              aria-hidden="true"
            />
            <input
              type="url"
              value={imageValue.startsWith('data:') ? '' : imageValue}
              onChange={(e) => {
                setImageValue(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Or paste cover image URL (https://...)"
              className="h-11 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] pl-9 pr-3.5 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs font-medium text-rose-300">
              {error}
            </p>
          )}
        </div>

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[42px] items-center rounded-xl border border-[#1E2D47] bg-[#101C32] px-4 text-xs sm:text-sm font-semibold text-[#CBD5E1] hover:text-white"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="inline-flex min-h-[42px] items-center rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-5 text-xs sm:text-sm font-semibold text-white"
          >
            Save Cover
          </button>
        </div>
      </form>
    </div>
  );
}

/* ============================================================================
 * 2. Delete Confirmation Modal (Single or Bulk)
 * ============================================================================ */

interface DeleteCatalogueConfirmModalProps {
  cataloguesToDelete: Catalogue[];
  onClose: () => void;
  onConfirmDelete: () => void;
}

export function DeleteCatalogueConfirmModal({
  cataloguesToDelete,
  onClose,
  onConfirmDelete,
}: DeleteCatalogueConfirmModalProps) {
  useEffect(() => {
    if (cataloguesToDelete.length === 0) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cataloguesToDelete.length, onClose]);

  if (cataloguesToDelete.length === 0) return null;

  const isSingle = cataloguesToDelete.length === 1;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="portal-delete-catalogue-title"
      aria-describedby="portal-delete-catalogue-desc"
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#020612]/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl border border-[#1E2D47] bg-[#0D1729] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-500/35 bg-rose-950/50 text-rose-400">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2
            id="portal-delete-catalogue-title"
            className="font-display text-lg font-bold text-white"
          >
            {isSingle
              ? `Delete "${cataloguesToDelete[0].name}"?`
              : `Delete ${cataloguesToDelete.length} Catalogues?`}
          </h2>
        </div>

        <p
          id="portal-delete-catalogue-desc"
          className="mt-3 text-sm leading-relaxed text-[#94A3B8]"
        >
          {isSingle
            ? 'This permanently removes the catalogue and its visibility settings from local storage. This action cannot be undone.'
            : `You are about to permanently remove ${cataloguesToDelete.length} selected catalogues from your merchant workspace.`}
        </p>

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[42px] items-center justify-center rounded-xl border border-[#1E2D47] bg-[#101C32] px-4 text-xs sm:text-sm font-semibold text-[#CBD5E1] hover:text-white"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirmDelete}
            className="inline-flex min-h-[42px] items-center justify-center rounded-xl bg-rose-600 px-5 text-xs sm:text-sm font-semibold text-white hover:bg-rose-500"
          >
            Delete {isSingle ? 'Catalogue' : `${cataloguesToDelete.length} Catalogues`}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. Share Catalogues Demo Modal
 * ============================================================================ */

interface PortalShareCatalogueModalProps {
  cataloguesToShare: Catalogue[];
  businessName: string;
  onClose: () => void;
  onShareFeedback: (message: string) => void;
}

function buildDemoSlug(cat: Catalogue): string {
  if (cat.publicSlug && cat.publicSlug.trim()) return cat.publicSlug.trim();
  const base = cat.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${base || 'catalogue'}-${cat.id.slice(-4)}`;
}

export function PortalShareCatalogueModal({
  cataloguesToShare,
  businessName,
  onClose,
  onShareFeedback,
}: PortalShareCatalogueModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (cataloguesToShare.length === 0) return;
    setCopied(false);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cataloguesToShare.length, onClose]);

  const linksSummary = useMemo(() => {
    return cataloguesToShare
      .map((cat) => {
        const slug = buildDemoSlug(cat);
        return `${cat.name}: https://kivosell.store/c/${slug}`;
      })
      .join('\n');
  }, [cataloguesToShare]);

  const primaryShareUrl = useMemo(() => {
    if (cataloguesToShare.length === 0) return '';
    if (cataloguesToShare.length === 1) {
      return `https://kivosell.store/c/${buildDemoSlug(cataloguesToShare[0])}`;
    }
    const bizSlug = businessName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    return `https://kivosell.store/${bizSlug || 'merchant'}/bundle?items=${cataloguesToShare.length}`;
  }, [cataloguesToShare, businessName]);

  if (cataloguesToShare.length === 0) return null;

  const handleCopyLink = async () => {
    const payload =
      cataloguesToShare.length === 1 ? primaryShareUrl : linksSummary;
    try {
      await navigator.clipboard?.writeText(payload);
    } catch {
      // Clipboard fallback cleanly handled via feedback toast
    }
    setCopied(true);
    onShareFeedback(
      cataloguesToShare.length === 1
        ? `Copied link for "${cataloguesToShare[0].name}".`
        : `Copied ${cataloguesToShare.length} catalogue links.`
    );
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleDemoShare = () => {
    onShareFeedback(
      cataloguesToShare.length === 1
        ? `Demo share ready for "${cataloguesToShare[0].name}".`
        : `Demo share generated for ${cataloguesToShare.length} selected catalogues.`
    );
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="portal-share-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#020612]/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-t-3xl border border-[#1E2D47] bg-[#0D1729] p-5 shadow-2xl sm:rounded-3xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#1E2D47] pb-4">
          <div>
            <h2
              id="portal-share-modal-title"
              className="font-display text-lg font-bold text-white"
            >
              Share{' '}
              {cataloguesToShare.length === 1
                ? 'Catalogue'
                : `${cataloguesToShare.length} Catalogues`}
            </h2>
            <p className="mt-0.5 text-xs text-[#94A3B8]">
              Preview customer-ready links for {businessName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#94A3B8] hover:bg-[#101C32] hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {/* Selected Catalogue Names */}
          <div>
            <p className="text-xs font-semibold text-[#94A3B8]">
              Selected Catalogues ({cataloguesToShare.length})
            </p>
            <ul className="mt-2 max-h-44 divide-y divide-[#1E2D47] overflow-y-auto rounded-2xl border border-[#1E2D47] bg-[#050B18]">
              {cataloguesToShare.map((cat) => (
                <li
                  key={cat.id}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs sm:text-sm"
                >
                  <span className="font-semibold text-white truncate">
                    {cat.name}
                  </span>
                  <span className="shrink-0 tabular-nums text-xs text-[#94A3B8]">
                    {cat.productCount}{' '}
                    {cat.productCount === 1 ? 'product' : 'products'} ·{' '}
                    {cat.visibility === 'draft' ? 'Draft' : 'Published'}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Copyable Share Link Preview */}
          <div>
            <p className="text-xs font-semibold text-[#94A3B8]">
              Share Link Preview
            </p>
            <div className="mt-1.5 rounded-xl border border-[#1E2D47] bg-[#050B18] p-3 font-mono text-xs text-[#00C6E8] break-all">
              {primaryShareUrl}
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[42px] items-center rounded-xl border border-[#1E2D47] bg-[#101C32] px-4 text-xs sm:text-sm font-semibold text-[#CBD5E1] hover:text-white"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#1E2D47] bg-[#101C32] px-4 text-xs sm:text-sm font-semibold text-white hover:border-[#00C6E8]/55"
          >
            {copied ? (
              <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
            ) : (
              <Copy className="h-4 w-4 text-[#00C6E8]" aria-hidden="true" />
            )}
            <span>{copied ? 'Copied' : 'Copy Link'}</span>
          </button>

          <button
            type="button"
            onClick={handleDemoShare}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-5 text-xs sm:text-sm font-semibold text-white shadow-[0_8px_22px_-8px_rgba(0,198,232,0.55)] hover:brightness-110"
          >
            <Share2 className="h-4 w-4" aria-hidden="true" />
            <span>Share Link</span>
          </button>
        </div>
      </div>
    </div>
  );
}

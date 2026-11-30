import {
  AlertTriangle,
  Check,
  CheckCircle2,
  FolderPlus,
  Image as ImageIcon,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { ProductFormPayload } from '../products/ProductFormView';
import type {
  GlobalImportFieldSelection,
  GlobalProductImportRecord,
  GlobalProductItem,
} from '../../../types/globalProduct';
import type { Catalogue, ProductStatus } from '../../../types/portal';
import {
  buildImportedProductPayload,
  DEFAULT_GLOBAL_IMPORT_FIELDS,
} from '../../../utils/globalProductStorage';
import { resolveGlobalProductGallery } from './globalProductAssets';

interface GlobalProductImportModalProps {
  template: GlobalProductItem;
  catalogues: Catalogue[];
  existingImport: GlobalProductImportRecord | null;
  initialFieldSelection?: GlobalImportFieldSelection;
  onClose: () => void;
  onConfirmImport: (payload: ProductFormPayload) => void;
  onViewInMyProducts: (merchantProductId: string) => void;
  onOpenCataloguesToCreate: () => void;
}

export function GlobalProductImportModal({
  template,
  catalogues,
  existingImport,
  initialFieldSelection,
  onClose,
  onConfirmImport,
  onViewInMyProducts,
  onOpenCataloguesToCreate,
}: GlobalProductImportModalProps) {
  const fieldSelection = initialFieldSelection ?? DEFAULT_GLOBAL_IMPORT_FIELDS;
  const availableGallery = resolveGlobalProductGallery(template);

  const [productName, setProductName] = useState(template.name);
  const [description, setDescription] = useState(
    fieldSelection.includeDescription ? template.description : ''
  );
  const [sellingPrice, setSellingPrice] = useState(
    fieldSelection.includeSellingPrice
      ? String(template.suggestedSellingPrice)
      : '0'
  );
  const [sku, setSku] = useState(template.skuCode);
  const [destinationCatalogueId, setDestinationCatalogueId] = useState(
    catalogues[0]?.id || ''
  );
  const [status, setStatus] = useState<ProductStatus>('active');
  const [selectedImageIds, setSelectedImageIds] = useState<string[]>(() =>
    fieldSelection.includeImages ? availableGallery.map((img) => img.id) : []
  );
  const [error, setError] = useState<string | null>(null);

  const toggleImage = (id: string) => {
    setSelectedImageIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (existingImport) {
      setError(
        `This global template has already been imported as "${existingImport.productName}". Open it in My Products instead of creating an accidental duplicate.`
      );
      return;
    }

    const trimmedName = productName.trim();
    if (!trimmedName) {
      setError('Product Name is required.');
      return;
    }

    const numericPrice = Number(sellingPrice);
    if (!Number.isFinite(numericPrice) || numericPrice < 0) {
      setError('Enter a valid non-negative Selling Price.');
      return;
    }

    if (!destinationCatalogueId) {
      setError('Please select a destination catalogue.');
      return;
    }

    const chosenImages = availableGallery
      .filter((img) => selectedImageIds.includes(img.id))
      .map((img, idx) => ({
        ...img,
        isPrimary: idx === 0,
        order: idx,
      }));

    const payload = buildImportedProductPayload({
      template,
      productName: trimmedName,
      description,
      sellingPrice: numericPrice,
      sku: sku.trim() || template.skuCode,
      destinationCatalogueId,
      selectedImages: chosenImages,
      fieldSelection: {
        ...fieldSelection,
        includeImages: chosenImages.length > 0,
        includeDescription: description.trim().length > 0,
      },
      status,
    });

    onConfirmImport(payload);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Import ${template.name}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <form
        onSubmit={handleSubmit}
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#1E2D47] bg-[#101C32] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#1E2D47] px-5 py-4 sm:px-6">
          <div>
            <p className="text-xs font-medium text-[#00C6E8]">
              Import to My Products & Catalogue
            </p>
            <h2 className="mt-0.5 font-display text-lg font-bold text-white">
              Customize Product Before Import
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close import modal"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#1E2D47] bg-[#0D1729] text-[#94A3B8] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
          {existingImport && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/40 bg-emerald-950/25 p-3.5 text-xs text-emerald-200">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <div>
                  <p className="font-bold text-white">
                    Duplicate Protection Active
                  </p>
                  <p>
                    Already imported into{' '}
                    <strong>{existingImport.destinationCatalogueName}</strong>.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  onViewInMyProducts(existingImport.merchantProductId)
                }
                className="inline-flex min-h-[36px] items-center rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                View in My Products
              </button>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-500/45 bg-rose-950/35 px-4 py-3 text-xs text-rose-200"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
              Product Name <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              required
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
                Selling Price (₹) <span className="text-rose-400">*</span>
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                required
                value={sellingPrice}
                onChange={(e) => setSellingPrice(e.target.value)}
                className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-sm tabular-nums text-white focus:border-[#00C6E8] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
                SKU Code
              </label>
              <input
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value.toUpperCase())}
                className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 font-mono text-sm uppercase text-white focus:border-[#00C6E8] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
                Product Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ProductStatus)}
                className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
              >
                <option value="active">Active</option>
                <option value="draft">Draft</option>
              </select>
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-semibold text-[#94A3B8]">
                Destination Catalogue <span className="text-rose-400">*</span>
              </label>
              {catalogues.length === 0 && (
                <button
                  type="button"
                  onClick={onOpenCataloguesToCreate}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#00C6E8] hover:underline"
                >
                  <FolderPlus className="h-3.5 w-3.5" />
                  <span>Create Catalogue First</span>
                </button>
              )}
            </div>
            <select
              value={destinationCatalogueId}
              onChange={(e) => setDestinationCatalogueId(e.target.value)}
              className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
            >
              {catalogues.length === 0 ? (
                <option value="">No catalogues available</option>
              ) : (
                catalogues.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name} ({cat.productCount} products ·{' '}
                    {cat.visibility === 'published' ? 'Published' : 'Draft'})
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
              Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
            />
          </div>

          {/* Select Images */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#94A3B8]">
                Select Product Images ({selectedImageIds.length}/
                {availableGallery.length} selected)
              </span>
              <span className="text-[#64748B]">First checked = Primary</span>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {availableGallery.map((img, idx) => {
                const checked = selectedImageIds.includes(img.id);
                return (
                  <label
                    key={img.id}
                    className={`flex cursor-pointer items-center gap-3 rounded-xl border p-2.5 transition ${
                      checked
                        ? 'border-[#00C6E8] bg-[#0D1729]'
                        : 'border-[#1E2D47] bg-[#0D1729]/60 opacity-70'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleImage(img.id)}
                      className="h-4 w-4 shrink-0 accent-[#1261FF]"
                    />
                    <div className="h-12 w-14 shrink-0 overflow-hidden rounded-lg bg-[#101C32]">
                      {img.url ? (
                        <img
                          src={img.url}
                          alt={template.galleryLabels[idx] || template.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <ImageIcon className="m-auto h-5 w-5 text-[#64748B]" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-white">
                        {template.galleryLabels[idx] || `Product View ${idx + 1}`}
                      </p>
                      <p className="text-[11px] text-[#94A3B8]">
                        {idx === 0 ? 'Primary Display Photo' : 'Gallery Photo'}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-[#1E2D47] bg-[#0D1729] p-3 text-xs text-[#94A3B8]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#00C6E8]" />
            <p>
              Only your approved product name, description, specs, images, and selling price are public-facing. No private supplier or internal cost data is exposed on your Public Store.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-[#1E2D47] bg-[#0D1729] px-5 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[40px] items-center rounded-xl border border-[#1E2D47] bg-[#101C32] px-4 text-xs font-semibold text-[#94A3B8] hover:text-white"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={Boolean(existingImport) || !destinationCatalogueId}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#1261FF] px-5 text-xs font-semibold text-white hover:bg-[#1D6BFF] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Check className="h-4 w-4" />
            <span>Import Product</span>
          </button>
        </div>
      </form>
    </div>
  );
}

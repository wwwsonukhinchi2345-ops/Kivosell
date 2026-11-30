import {
  Check,
  CheckCircle2,
  Package,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type {
  GlobalImportFieldSelection,
  GlobalProductImportRecord,
  GlobalProductItem,
} from '../../../types/globalProduct';
import { DEFAULT_GLOBAL_IMPORT_FIELDS } from '../../../utils/globalProductStorage';
import { formatMoney } from '../../payments/paymentUtils';
import { resolveGlobalProductGallery } from './globalProductAssets';

interface GlobalProductDetailsModalProps {
  product: GlobalProductItem;
  existingImport: GlobalProductImportRecord | null;
  onClose: () => void;
  onProceedToImport: (selection: GlobalImportFieldSelection) => void;
  onViewInMyProducts: (merchantProductId: string) => void;
}

export function GlobalProductDetailsModal({
  product,
  existingImport,
  onClose,
  onProceedToImport,
  onViewInMyProducts,
}: GlobalProductDetailsModalProps) {
  const gallery = resolveGlobalProductGallery(product);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selection, setSelection] = useState<GlobalImportFieldSelection>({
    ...DEFAULT_GLOBAL_IMPORT_FIELDS,
  });

  const activeImage = gallery[activeImageIdx] ?? gallery[0];

  const toggleField = (key: keyof GlobalImportFieldSelection) => {
    setSelection((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Product details for ${product.name}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#1E2D47] bg-[#101C32] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#1E2D47] px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#94A3B8]">
              {product.category} · Code {product.skuCode} · Demo Template
            </p>
            <h2 className="mt-1 font-display text-lg font-bold text-white sm:text-xl">
              {product.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product details"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#1E2D47] bg-[#0D1729] text-[#94A3B8] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-6 overflow-y-auto p-5 sm:p-6 lg:grid-cols-12">
          {/* Left: Images */}
          <div className="space-y-3 lg:col-span-5">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-[#1E2D47] bg-[#0D1729]">
              {activeImage ? (
                <img
                  src={activeImage.url}
                  alt={product.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#1261FF]/20 to-[#00C6E8]/10 text-[#94A3B8]">
                  <Package className="h-8 w-8 text-[#00C6E8]" />
                  <span className="text-xs">{product.name}</span>
                </div>
              )}
            </div>

            {gallery.length > 1 && (
              <div className="grid grid-cols-2 gap-2.5">
                {gallery.map((img, idx) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`overflow-hidden rounded-xl border text-left transition ${
                      idx === activeImageIdx
                        ? 'border-[#00C6E8] ring-1 ring-[#00C6E8]'
                        : 'border-[#1E2D47] opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={img.url}
                      alt={
                        product.galleryLabels[idx] ||
                        `${product.name} view ${idx + 1}`
                      }
                      referrerPolicy="no-referrer"
                      className="h-16 w-full object-cover"
                    />
                    <p className="truncate bg-[#0D1729] px-2 py-1 text-[11px] text-[#94A3B8]">
                      {product.galleryLabels[idx] || `Image ${idx + 1}`}
                    </p>
                  </button>
                ))}
              </div>
            )}

            <div className="rounded-xl border border-[#1E2D47] bg-[#0D1729] p-3.5 text-xs text-[#94A3B8] flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#00C6E8]" />
              <p>
                Customer Privacy Rule: Demo catalog templates exclude manufacturer names, supplier contacts, and internal purchase costs so only merchant-approved info appears on your Public Store.
              </p>
            </div>
          </div>

          {/* Right: Specs, Pricing, Select Fields */}
          <div className="space-y-5 lg:col-span-7">
            <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[#1E2D47] pb-4">
              <div>
                <p className="text-xs text-[#94A3B8]">
                  Suggested Selling Price (Demo)
                </p>
                <div className="mt-1 flex items-baseline gap-2.5">
                  <span className="font-display text-2xl font-bold tabular-nums text-white">
                    {formatMoney(product.suggestedSellingPrice)}
                  </span>
                  {product.suggestedMrp && (
                    <span className="text-xs tabular-nums text-[#64748B] line-through">
                      MRP {formatMoney(product.suggestedMrp)}
                    </span>
                  )}
                  <span className="text-xs text-[#94A3B8]">
                    / {product.unit} · MOQ {product.minimumOrderQuantity}
                  </span>
                </div>
              </div>

              {existingImport && (
                <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>
                    Imported to {existingImport.destinationCatalogueName}
                  </span>
                </div>
              )}
            </div>

            <div>
              <h3 className="text-xs font-semibold text-[#94A3B8]">
                Product Description
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-white/90">
                {product.description}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-[#94A3B8]">
                  Available Specifications
                </h3>
                <div className="divide-y divide-[#1E2D47] rounded-xl border border-[#1E2D47] bg-[#0D1729]">
                  {product.specifications.map((spec) => (
                    <div
                      key={spec.key}
                      className="flex items-center justify-between gap-3 px-3.5 py-2 text-xs"
                    >
                      <span className="text-[#94A3B8]">{spec.key}</span>
                      <span className="font-semibold text-white">
                        {spec.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-[#94A3B8]">
                  Product Attributes
                </h3>
                <div className="divide-y divide-[#1E2D47] rounded-xl border border-[#1E2D47] bg-[#0D1729]">
                  {product.attributes.map((attr) => (
                    <div
                      key={attr.name}
                      className="flex items-center justify-between gap-3 px-3.5 py-2 text-xs"
                    >
                      <span className="text-[#94A3B8]">{attr.name}</span>
                      <span className="font-semibold text-white">
                        {attr.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Select Information to Import */}
            <div className="space-y-2.5 rounded-xl border border-[#1E2D47] bg-[#0D1729] p-4">
              <p className="text-xs font-bold text-white">
                Select Information to Import
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {(
                  [
                    {
                      key: 'includeDescription',
                      label: 'Product Description',
                    },
                    {
                      key: 'includeSellingPrice',
                      label: 'Suggested Selling Price & MRP',
                    },
                    {
                      key: 'includeSpecifications',
                      label: `Specifications (${product.specifications.length})`,
                    },
                    {
                      key: 'includeAttributes',
                      label: `Product Attributes (${product.attributes.length})`,
                    },
                    {
                      key: 'includeUnitAndMoq',
                      label: `Unit (${product.unit}) & MOQ (${product.minimumOrderQuantity})`,
                    },
                    {
                      key: 'includeImages',
                      label: `Product Images (${gallery.length})`,
                    },
                  ] as const
                ).map((item) => (
                  <label
                    key={item.key}
                    className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-xs text-white hover:bg-[#101C32]"
                  >
                    <input
                      type="checkbox"
                      checked={selection[item.key]}
                      onChange={() => toggleField(item.key)}
                      className="h-4 w-4 accent-[#1261FF]"
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1E2D47] bg-[#0D1729] px-5 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[40px] items-center rounded-xl border border-[#1E2D47] bg-[#101C32] px-4 text-xs font-semibold text-[#94A3B8] hover:text-white"
          >
            Close
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            {existingImport ? (
              <button
                type="button"
                onClick={() => onViewInMyProducts(existingImport.merchantProductId)}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-emerald-600 px-5 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>View in My Products</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onProceedToImport(selection)}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#1261FF] px-5 text-xs font-semibold text-white hover:bg-[#1D6BFF]"
              >
                <Check className="h-4 w-4" />
                <span>Import Selected Information</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

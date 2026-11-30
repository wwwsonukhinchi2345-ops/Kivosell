import { Check, Package, ShieldCheck, Store, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { PublicProductPreviewData } from '../../../types/portal';
import {
  formatDiscountBadgeLabel,
  STOCK_AVAILABILITY_LABELS,
} from '../../../utils/productAdvancedEdit';
import { formatMoney } from '../../payments/paymentUtils';

interface ProductPreviewModalProps {
  previewProduct: PublicProductPreviewData | null;
  storeName: string;
  catalogueNames: string[];
  onClose: () => void;
}

/**
 * Customer-facing Public Product Preview.
 * Accepts strictly sanitized PublicProductPreviewData — private merchant fields
 * (manufacturerName, supplierName, internalPurchaseCost, internalNotes) are never passed here.
 */
export function ProductPreviewModal({
  previewProduct,
  storeName,
  catalogueNames,
  onClose,
}: ProductPreviewModalProps) {
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    null
  );

  useEffect(() => {
    if (!previewProduct) return;
    const primaryIdx = previewProduct.images.findIndex((i) => i.isPrimary);
    setSelectedImageIdx(primaryIdx >= 0 ? primaryIdx : 0);
    setSelectedVariantId(previewProduct.variants[0]?.id ?? null);
  }, [previewProduct]);

  useEffect(() => {
    if (!previewProduct) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewProduct, onClose]);

  if (!previewProduct) return null;

  const activeImage =
    previewProduct.images[selectedImageIdx] ?? previewProduct.images[0] ?? null;
  const activeVariant =
    previewProduct.variants.find((v) => v.id === selectedVariantId) ?? null;

  const displayedPrice =
    previewProduct.sellingPrice + (activeVariant?.additionalPrice ?? 0);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="public-product-preview-title"
      className="fixed inset-0 z-[70] flex items-end justify-center bg-[#020612]/85 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl border border-[#1E2D47] bg-[#0D1729] shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Preview Top Banner */}
        <div className="flex items-center justify-between gap-3 border-b border-[#1E2D47] bg-[#091224] px-5 py-3.5 sm:px-6">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#00C6E8]">
              <Store className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">
                Customer-Facing Product Preview · {storeName}
              </span>
            </div>
            <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#94A3B8]">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
              <span>
                Private manufacturer, supplier, and internal cost fields are hidden from buyers.
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close product preview"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#94A3B8] hover:bg-[#101C32] hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Storefront Card Layout */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
            {/* Gallery Column */}
            <div className="md:col-span-5 space-y-3">
              <div className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-2xl border border-[#1E2D47] bg-[#050B18]">
                {activeImage ? (
                  <img
                    src={activeImage.url}
                    alt={previewProduct.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Package
                    className="h-12 w-12 text-[#1E3A6E]"
                    aria-hidden="true"
                  />
                )}
              </div>

              {previewProduct.images.length > 1 && (
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                  {previewProduct.images.map((img, idx) => (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => setSelectedImageIdx(idx)}
                      className={`h-14 w-14 shrink-0 overflow-hidden rounded-xl border transition-colors ${
                        idx === selectedImageIdx
                          ? 'border-[#00C6E8]'
                          : 'border-[#1E2D47] opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={img.url}
                        alt={`${previewProduct.name} angle ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Customer Details Column */}
            <div className="md:col-span-7 space-y-4">
              <div>
                {catalogueNames.length > 0 && (
                  <p className="text-xs font-medium text-[#94A3B8]">
                    {catalogueNames.join(' · ')}
                  </p>
                )}
                <h2
                  id="public-product-preview-title"
                  className="mt-1 font-display text-xl sm:text-2xl font-bold text-white"
                >
                  {previewProduct.name}
                </h2>
              </div>

              <div className="flex flex-wrap items-baseline gap-2.5 border-b border-[#1E2D47] pb-4 tabular-nums">
                <span className="font-display text-2xl font-bold text-[#00C6E8]">
                  {formatMoney(displayedPrice, 'INR')}
                </span>
                <span className="text-xs font-medium text-[#94A3B8]">
                  per {previewProduct.unit}
                </span>
                {previewProduct.basePrice !== undefined &&
                  previewProduct.basePrice > previewProduct.sellingPrice && (
                    <span className="text-sm text-[#64748B] line-through">
                      {formatMoney(
                        previewProduct.basePrice +
                          (activeVariant?.additionalPrice ?? 0),
                        'INR'
                      )}
                    </span>
                  )}
                {previewProduct.mrp &&
                  previewProduct.mrp > displayedPrice && (
                    <span className="text-sm text-[#64748B] line-through">
                      {formatMoney(previewProduct.mrp, 'INR')}
                    </span>
                  )}
                {formatDiscountBadgeLabel(previewProduct.discount) && (
                  <span className="rounded-lg border border-emerald-400/35 bg-emerald-950/40 px-2 py-0.5 text-xs font-bold text-emerald-300">
                    {formatDiscountBadgeLabel(previewProduct.discount)}
                  </span>
                )}
              </div>

              {/* Customer-Visible Variants */}
              {previewProduct.variants.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-[#CBD5E1]">
                    Available Options
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {previewProduct.variants.map((variant) => {
                      const active = variant.id === activeVariant?.id;
                      return (
                        <button
                          key={variant.id}
                          type="button"
                          onClick={() => setSelectedVariantId(variant.id)}
                          className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors ${
                            active
                              ? 'border-[#00C6E8] bg-gradient-to-r from-[#1261FF] to-[#00C6E8] text-white'
                              : 'border-[#1E2D47] bg-[#050B18] text-[#CBD5E1] hover:border-[#00C6E8]/50'
                          }`}
                        >
                          {active && (
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span>{variant.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Description */}
              {previewProduct.description && (
                <div>
                  <p className="text-xs font-semibold text-[#CBD5E1]">
                    Description
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-[#94A3B8]">
                    {previewProduct.description}
                  </p>
                </div>
              )}

              {/* Public Specifications */}
              <div className="rounded-2xl border border-[#1E2D47] bg-[#050B18] p-4">
                <p className="text-xs font-semibold text-[#CBD5E1]">
                  Product Specifications
                </p>
                <dl className="mt-2.5 space-y-2 text-xs">
                  <div className="flex justify-between gap-4 border-b border-[#1E2D47]/70 pb-1.5">
                    <dt className="text-[#94A3B8]">Minimum Order Qty</dt>
                    <dd className="font-semibold tabular-nums text-white">
                      {previewProduct.minimumOrderQuantity} {previewProduct.unit}
                    </dd>
                  </div>
                  {previewProduct.maximumOrderQuantity && (
                    <div className="flex justify-between gap-4 border-b border-[#1E2D47]/70 pb-1.5">
                      <dt className="text-[#94A3B8]">Maximum Order Qty</dt>
                      <dd className="font-semibold tabular-nums text-white">
                        {previewProduct.maximumOrderQuantity} {previewProduct.unit}
                      </dd>
                    </div>
                  )}
                  <div className="flex justify-between gap-4 border-b border-[#1E2D47]/70 pb-1.5">
                    <dt className="text-[#94A3B8]">Unit</dt>
                    <dd className="font-semibold text-white">
                      {previewProduct.unit}
                    </dd>
                  </div>
                  {previewProduct.weight && (
                    <div className="flex justify-between gap-4 border-b border-[#1E2D47]/70 pb-1.5">
                      <dt className="text-[#94A3B8]">Weight</dt>
                      <dd className="font-semibold text-white">
                        {previewProduct.weight}
                      </dd>
                    </div>
                  )}
                  {previewProduct.stockAvailabilityStatus && (
                    <div className="flex justify-between gap-4 border-b border-[#1E2D47]/70 pb-1.5">
                      <dt className="text-[#94A3B8]">Availability</dt>
                      <dd className="font-semibold text-white">
                        {STOCK_AVAILABILITY_LABELS[previewProduct.stockAvailabilityStatus]}
                      </dd>
                    </div>
                  )}
                  {previewProduct.subcategories &&
                    previewProduct.subcategories.length > 0 && (
                      <div className="flex justify-between gap-4 border-b border-[#1E2D47]/70 pb-1.5">
                        <dt className="text-[#94A3B8]">Subcategories</dt>
                        <dd className="font-semibold text-white text-right">
                          {previewProduct.subcategories.join(', ')}
                        </dd>
                      </div>
                    )}
                  {previewProduct.specifications.map((spec, idx) => (
                    <div
                      key={`${spec.key}-${idx}`}
                      className="flex justify-between gap-4 border-b border-[#1E2D47]/70 pb-1.5 last:border-b-0 last:pb-0"
                    >
                      <dt className="text-[#94A3B8]">{spec.key}</dt>
                      <dd className="font-semibold text-white">{spec.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end border-t border-[#1E2D47] bg-[#091224] px-5 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[40px] items-center rounded-xl border border-[#1E2D47] bg-[#101C32] px-5 text-xs sm:text-sm font-semibold text-white hover:border-[#00C6E8]/50"
          >
            Close Preview
          </button>
        </div>
      </div>
    </div>
  );
}

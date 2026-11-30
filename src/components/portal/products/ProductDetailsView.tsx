import {
  ArrowLeft,
  BookOpen,
  Calendar,
  Copy,
  Edit3,
  Eye,
  Lock,
  Package,
  Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Catalogue, Product } from '../../../types/portal';
import {
  formatDiscountBadgeLabel,
  STOCK_AVAILABILITY_LABELS,
} from '../../../utils/productAdvancedEdit';
import { formatMoney } from '../../payments/paymentUtils';

interface ProductDetailsViewProps {
  product: Product;
  catalogues: Catalogue[];
  onBack: () => void;
  onEdit: (product: Product) => void;
  onDuplicate: (product: Product) => void;
  onDelete: (product: Product) => void;
  onToggleStatus: (product: Product) => void;
  onPreviewPublic: (product: Product) => void;
}

function formatReadableDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function ProductDetailsView({
  product,
  catalogues,
  onBack,
  onEdit,
  onDuplicate,
  onDelete,
  onToggleStatus,
  onPreviewPublic,
}: ProductDetailsViewProps) {
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);

  useEffect(() => {
    const primaryIdx = product.images.findIndex((i) => i.isPrimary);
    setSelectedImageIdx(primaryIdx >= 0 ? primaryIdx : 0);
  }, [product.id, product.images]);

  const activeImage =
    product.images[selectedImageIdx] ?? product.images[0] ?? null;

  const catalogueMap = new Map(catalogues.map((c) => [c.id, c]));
  const assignedCatalogues = product.catalogueIds
    .map((id) => catalogueMap.get(id))
    .filter((c): c is Catalogue => Boolean(c));

  const marginPerUnit =
    product.privateInfo.internalPurchaseCost !== null
      ? product.sellingPrice - product.privateInfo.internalPurchaseCost
      : null;

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#1E2D47] bg-[#101C32] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to products list"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#1E2D47] bg-[#0D1729] text-[#CBD5E1] hover:border-[#00C6E8]/50 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#94A3B8]">
              Products / <span className="text-[#00C6E8]">Product Details</span>
            </p>
            <h1 className="font-display text-lg sm:text-2xl font-bold text-white truncate">
              {product.name}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onPreviewPublic(product)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#00C6E8]/50 bg-[#0D1729] px-3.5 text-xs font-semibold text-[#00C6E8] hover:bg-[#1261FF]/15 whitespace-nowrap"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Preview Product</span>
          </button>

          <button
            type="button"
            onClick={() => onDuplicate(product)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 text-xs font-semibold text-white hover:border-[#00C6E8]/50 whitespace-nowrap"
          >
            <Copy className="h-3.5 w-3.5 text-[#00C6E8]" aria-hidden="true" />
            <span>Duplicate Product</span>
          </button>

          <button
            type="button"
            onClick={() => onEdit(product)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-4 text-xs font-semibold text-white hover:brightness-110 whitespace-nowrap"
          >
            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Edit Product</span>
          </button>

          <button
            type="button"
            onClick={() => onDelete(product)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-950/35 px-3.5 text-xs font-semibold text-rose-200 hover:bg-rose-950/60 whitespace-nowrap"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Delete Product</span>
          </button>
        </div>
      </div>

      {/* Main Two-Column Details Layout */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12 items-start">
        {/* Left: Gallery & Private Business Info */}
        <div className="xl:col-span-5 space-y-5">
          {/* Gallery */}
          <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 space-y-3">
            <div className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-2xl border border-[#1E2D47] bg-[#050B18]">
              {activeImage ? (
                <img
                  src={activeImage.url}
                  alt={product.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="text-center px-4">
                  <Package
                    className="mx-auto h-12 w-12 text-[#1E3A6E]"
                    aria-hidden="true"
                  />
                  <p className="mt-2 text-xs text-[#94A3B8]">
                    Upload product images to showcase your products.
                  </p>
                </div>
              )}
            </div>

            {product.images.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                {product.images.map((img, idx) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setSelectedImageIdx(idx)}
                    className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border transition-colors ${
                      idx === selectedImageIdx
                        ? 'border-[#00C6E8]'
                        : 'border-[#1E2D47] opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={img.url}
                      alt={`${product.name} angle ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Private Wholesale Business Information (Merchant Only) */}
          <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 space-y-3.5">
            <div className="flex items-start gap-2.5 border-b border-[#1E2D47] pb-3">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#00C6E8]" aria-hidden="true" />
              <div>
                <h2 className="font-display text-sm sm:text-base font-bold text-white">
                  Private Business Information
                </h2>
                <p className="text-[11px] text-[#94A3B8]">
                  Merchant-only data. Hidden from public catalogue previews.
                </p>
              </div>
            </div>

            <dl className="space-y-2.5 text-xs sm:text-sm">
              <div className="flex justify-between gap-4 border-b border-[#1E2D47]/70 pb-2">
                <dt className="text-[#94A3B8]">Manufacturer Name</dt>
                <dd className="font-medium text-white text-right">
                  {product.privateInfo.manufacturerName || 'Not specified'}
                </dd>
              </div>
              <div className="flex justify-between gap-4 border-b border-[#1E2D47]/70 pb-2">
                <dt className="text-[#94A3B8]">Brand Name</dt>
                <dd className="font-medium text-white text-right">
                  {product.privateInfo.brandName || 'Not specified'}
                </dd>
              </div>
              <div className="flex justify-between gap-4 border-b border-[#1E2D47]/70 pb-2">
                <dt className="text-[#94A3B8]">Supplier Name</dt>
                <dd className="font-medium text-white text-right">
                  {product.privateInfo.supplierName || 'Not specified'}
                </dd>
              </div>
              <div className="flex justify-between gap-4 border-b border-[#1E2D47]/70 pb-2 tabular-nums">
                <dt className="text-[#94A3B8]">Internal Purchase Cost</dt>
                <dd className="font-semibold text-white text-right">
                  {product.privateInfo.internalPurchaseCost !== null
                    ? formatMoney(product.privateInfo.internalPurchaseCost, 'INR')
                    : 'Not specified'}
                </dd>
              </div>
              {marginPerUnit !== null && (
                <div className="flex justify-between gap-4 border-b border-[#1E2D47]/70 pb-2 tabular-nums">
                  <dt className="text-[#94A3B8]">Gross Margin / {product.unit}</dt>
                  <dd
                    className={`font-bold text-right ${
                      marginPerUnit >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {formatMoney(marginPerUnit, 'INR')}
                  </dd>
                </div>
              )}
              <div>
                <dt className="text-[#94A3B8]">Internal Notes</dt>
                <dd className="mt-1 rounded-xl border border-[#1E2D47] bg-[#050B18] p-3 text-xs leading-relaxed text-[#CBD5E1]">
                  {product.privateInfo.internalNotes || 'No internal notes recorded.'}
                </dd>
              </div>
            </dl>
          </section>
        </div>

        {/* Right: Pricing, Inventory, Catalogues, Variants, Specs */}
        <div className="xl:col-span-7 space-y-5">
          {/* Core Summary */}
          <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#1E2D47] pb-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className={`text-xs font-bold uppercase tracking-wide ${
                      product.status === 'active'
                        ? 'text-emerald-400'
                        : 'text-amber-300'
                    }`}
                  >
                    {product.status === 'active' ? 'Active' : 'Draft'}
                  </span>
                  {product.stockAvailabilityStatus && (
                    <span
                      className={`text-xs font-semibold ${
                        product.stockAvailabilityStatus === 'in-stock'
                          ? 'text-emerald-300'
                          : product.stockAvailabilityStatus === 'low-stock'
                            ? 'text-amber-300'
                            : 'text-rose-300'
                      }`}
                    >
                      · {STOCK_AVAILABILITY_LABELS[product.stockAvailabilityStatus]}
                    </span>
                  )}
                  {product.sku && (
                    <span className="font-mono text-xs text-[#94A3B8]">
                      · SKU: {product.sku}
                    </span>
                  )}
                  {product.weight && (
                    <span className="text-xs text-[#94A3B8]">
                      · {product.weight}
                    </span>
                  )}
                </div>
                <div className="mt-2 flex flex-wrap items-baseline gap-3 tabular-nums">
                  <span className="font-display text-2xl sm:text-3xl font-bold text-[#00C6E8]">
                    {formatMoney(product.sellingPrice, 'INR')}
                  </span>
                  <span className="text-xs sm:text-sm text-[#94A3B8]">
                    per {product.unit}
                  </span>
                  {product.basePrice !== undefined &&
                    product.basePrice > product.sellingPrice && (
                      <span className="text-sm text-[#64748B] line-through">
                        {formatMoney(product.basePrice, 'INR')}
                      </span>
                    )}
                  {product.mrp !== null && product.mrp > product.sellingPrice && (
                    <span className="text-sm text-[#64748B] line-through">
                      MRP {formatMoney(product.mrp, 'INR')}
                    </span>
                  )}
                  {formatDiscountBadgeLabel(product.discount) && (
                    <span className="rounded-lg border border-emerald-400/35 bg-emerald-950/40 px-2 py-0.5 text-xs font-bold text-emerald-300">
                      {formatDiscountBadgeLabel(product.discount)}
                    </span>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onToggleStatus(product)}
                className="inline-flex min-h-[38px] items-center rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 text-xs font-semibold text-white hover:border-[#00C6E8]/50"
              >
                {product.status === 'active' ? 'Move to Draft' : 'Mark Active'}
              </button>
            </div>

            {product.description && (
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wide text-[#94A3B8]">
                  Description
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[#CBD5E1]">
                  {product.description}
                </p>
              </div>
            )}

            {/* Key Stats Grid */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 pt-1">
              <div className="rounded-xl border border-[#1E2D47] bg-[#0D1729] p-3">
                <p className="text-[11px] text-[#94A3B8]">Stock / Available</p>
                <p
                  className={`mt-1 font-display text-base font-bold tabular-nums ${
                    product.stockQuantity === 0 ? 'text-rose-400' : 'text-white'
                  }`}
                >
                  {product.stockQuantity === 0
                    ? 'Out of Stock'
                    : `${product.availableStock ?? product.stockQuantity} / ${product.stockQuantity} ${product.unit}`}
                </p>
                {typeof product.lowStockAlert === 'number' && (
                  <p className="mt-0.5 text-[10px] tabular-nums text-[#64748B]">
                    Alert ≤ {product.lowStockAlert}
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-[#1E2D47] bg-[#0D1729] p-3">
                <p className="text-[11px] text-[#94A3B8]">Order Qty Limits</p>
                <p className="mt-1 font-display text-base font-bold tabular-nums text-white">
                  Min {product.minimumOrderQuantity}
                  {product.maximumOrderQuantity
                    ? ` · Max ${product.maximumOrderQuantity}`
                    : ''}
                </p>
                <p className="mt-0.5 text-[10px] text-[#64748B]">
                  {product.maximumOrderQuantity ? product.unit : `${product.unit} · No max`}
                </p>
              </div>

              <div className="rounded-xl border border-[#1E2D47] bg-[#0D1729] p-3">
                <p className="text-[11px] text-[#94A3B8]">Created Date</p>
                <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-white">
                  <Calendar className="h-3.5 w-3.5 text-[#00C6E8]" aria-hidden="true" />
                  <span>{formatReadableDate(product.createdAt)}</span>
                </p>
              </div>

              <div className="rounded-xl border border-[#1E2D47] bg-[#0D1729] p-3">
                <p className="text-[11px] text-[#94A3B8]">Last Updated</p>
                <p className="mt-1 text-xs font-semibold text-white">
                  {formatReadableDate(product.updatedAt)}
                </p>
              </div>
            </div>

            {/* Subcategories & Assigned Catalogues */}
            <div className="grid grid-cols-1 gap-4 border-t border-[#1E2D47] pt-4 sm:grid-cols-2">
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wide text-[#94A3B8]">
                  Assigned Catalogues
                </h2>
                {assignedCatalogues.length === 0 ? (
                  <p className="mt-1.5 text-xs text-[#64748B]">
                    Unassigned — not linked to any catalogue yet.
                  </p>
                ) : (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {assignedCatalogues.map((cat) => (
                      <span
                        key={cat.id}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        <BookOpen className="h-3.5 w-3.5 text-[#00C6E8]" aria-hidden="true" />
                        <span>{cat.name}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wide text-[#94A3B8]">
                  Subcategories
                </h2>
                {!product.subcategories || product.subcategories.length === 0 ? (
                  <p className="mt-1.5 text-xs text-[#64748B]">
                    No subcategories assigned.
                  </p>
                ) : (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {product.subcategories.map((sub) => (
                      <span
                        key={sub}
                        className="inline-flex items-center rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 py-1.5 text-xs font-semibold text-[#CBD5E1]"
                      >
                        {sub}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Variants Table */}
          <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6">
            <h2 className="font-display text-base font-bold text-white">
              Product Variants ({product.variants.length})
            </h2>
            {product.variants.length === 0 ? (
              <p className="mt-2 text-xs text-[#94A3B8]">
                No size or configuration variants defined for this product.
              </p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-[#1E2D47] text-xs font-semibold text-[#94A3B8]">
                      <th className="py-2 pr-3">Variant</th>
                      <th className="py-2 pr-3">SKU</th>
                      <th className="py-2 pr-3 text-right">Final Price</th>
                      <th className="py-2 pr-3 text-right">Stock</th>
                      <th className="py-2 text-right">Availability</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1E2D47] tabular-nums">
                    {product.variants.map((v) => (
                      <tr key={v.id}>
                        <td className="py-2.5 pr-3 font-semibold text-white">
                          {v.name}
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-xs text-[#94A3B8]">
                          {v.sku || '—'}
                        </td>
                        <td className="py-2.5 pr-3 text-right font-semibold text-[#00C6E8]">
                          {formatMoney(
                            product.sellingPrice + v.additionalPrice,
                            'INR'
                          )}
                        </td>
                        <td className="py-2.5 pr-3 text-right text-white">
                          {v.stockQuantity}
                        </td>
                        <td
                          className={`py-2.5 text-right font-semibold ${
                            v.isAvailable ? 'text-emerald-400' : 'text-amber-300'
                          }`}
                        >
                          {v.isAvailable ? 'Available' : 'Hidden'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Public Specifications */}
          {product.specifications.length > 0 && (
            <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6">
              <h2 className="font-display text-base font-bold text-white">
                Public Specifications
              </h2>
              <dl className="mt-3 space-y-2 text-xs sm:text-sm">
                {product.specifications.map((spec, idx) => (
                  <div
                    key={`${spec.key}-${idx}`}
                    className="flex justify-between gap-4 border-b border-[#1E2D47]/70 pb-2 last:border-b-0 last:pb-0"
                  >
                    <dt className="text-[#94A3B8]">{spec.key}</dt>
                    <dd className="font-semibold text-white text-right">
                      {spec.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

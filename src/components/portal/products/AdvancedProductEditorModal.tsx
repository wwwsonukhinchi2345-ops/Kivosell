import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Boxes,
  Check,
  CheckCircle2,
  EyeOff,
  Layers,
  Lock,
  Package,
  Percent,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type {
  Catalogue,
  Product,
  ProductDiscount,
  ProductDiscountType,
  ProductImage,
  ProductSpecification,
  ProductStatus,
  ProductStockAvailabilityStatus,
  ProductSubcategory,
  ProductVariant,
} from '../../../types/portal';
import {
  applyPriceAdjustment,
  buildBulkProductEditResults,
  buildSingleProductEditResult,
  calculateFinalSellingPrice,
  createEmptyBulkPatch,
  deriveStockAvailabilityStatus,
  formatDiscountBadgeLabel,
  roundCurrency,
  STOCK_AVAILABILITY_LABELS,
  summarizeBulkEditChanges,
  validateInventoryInputs,
  type BulkProductEditPatch,
  type PriceAdjustmentMode,
  type SingleProductEditValues,
} from '../../../utils/productAdvancedEdit';
import { createProductVariantId } from '../../../utils/productStorage';
import { formatMoney } from '../../payments/paymentUtils';
import { ProductImageManager } from './ProductImageManager';
import { ProductSubcategorySelector } from './ProductSubcategorySelector';

export type AdvancedEditorTabId = 'basic' | 'inventory' | 'more';

interface AdvancedProductEditorModalProps {
  isOpen: boolean;
  items: Product[];
  catalogues: Catalogue[];
  subcategories: ProductSubcategory[];
  onClose: () => void;
  onSaveProducts: (updatedProducts: Product[], toastMessage: string) => void;
  onAddSubcategory: (name: string) => { ok: boolean; error?: string };
  onRenameSubcategory: (
    subcategoryId: string,
    nextName: string
  ) => { ok: boolean; error?: string };
  onDeleteSubcategory: (subcategoryId: string) => void;
}

function createInitialSingleState(product: Product): SingleProductEditValues {
  const basePrice =
    typeof product.basePrice === 'number' && product.basePrice >= 0
      ? product.basePrice
      : product.sellingPrice;
  const discount: ProductDiscount = product.discount
    ? { ...product.discount }
    : { type: 'none', value: 0, offerLabel: '' };
  const stockQuantity = Math.max(0, product.stockQuantity);
  const availableStock =
    typeof product.availableStock === 'number'
      ? Math.min(stockQuantity, Math.max(0, product.availableStock))
      : stockQuantity;
  const lowStockAlert =
    typeof product.lowStockAlert === 'number'
      ? Math.max(0, product.lowStockAlert)
      : 10;

  return {
    name: product.name,
    basePrice,
    discount,
    mrp: product.mrp,
    weight: product.weight ?? '',
    unit: product.unit || 'Piece',
    description: product.description ?? '',
    subcategories: [...(product.subcategories ?? [])],
    status: product.status,
    catalogueIds: [...product.catalogueIds],
    sku: product.sku ?? '',
    stockQuantity,
    availableStock,
    lowStockAlert,
    minimumOrderQuantity: Math.max(1, product.minimumOrderQuantity),
    maximumOrderQuantity: product.maximumOrderQuantity ?? null,
    stockAvailabilityStatus:
      product.stockAvailabilityStatus ??
      deriveStockAvailabilityStatus(
        stockQuantity,
        availableStock,
        lowStockAlert
      ),
    images: product.images.map((img) => ({ ...img })),
    variants: product.variants.map((v) => ({ ...v })),
    specifications: product.specifications.map((s) => ({ ...s })),
    privateInfo: { ...product.privateInfo },
  };
}

export function AdvancedProductEditorModal({
  isOpen,
  items,
  catalogues,
  subcategories,
  onClose,
  onSaveProducts,
  onAddSubcategory,
  onRenameSubcategory,
  onDeleteSubcategory,
}: AdvancedProductEditorModalProps) {
  const isBulkMode = items.length > 1;
  const singleSource = items.length === 1 ? items[0] : null;

  const [activeTab, setActiveTab] = useState<AdvancedEditorTabId>('basic');
  const [singleState, setSingleState] = useState<SingleProductEditValues | null>(
    null
  );
  const [singleAdjustMode, setSingleAdjustMode] =
    useState<PriceAdjustmentMode>('inc-pct');
  const [singleAdjustAmount, setSingleAdjustAmount] = useState<string>('');

  const [bulkPatch, setBulkPatch] = useState<BulkProductEditPatch>(() =>
    createEmptyBulkPatch()
  );
  const [bulkFixedPriceInput, setBulkFixedPriceInput] = useState<string>('');
  const [bulkAdjustMode, setBulkAdjustMode] =
    useState<PriceAdjustmentMode>('inc-pct');
  const [bulkAdjustAmountInput, setBulkAdjustAmountInput] =
    useState<string>('');
  const [bulkDiscountType, setBulkDiscountType] =
    useState<ProductDiscountType>('percentage');
  const [bulkDiscountValueInput, setBulkDiscountValueInput] =
    useState<string>('');
  const [bulkOfferValueType, setBulkOfferValueType] = useState<
    'percentage' | 'flat'
  >('percentage');
  const [bulkOfferLabelInput, setBulkOfferLabelInput] = useState<string>('');
  const [bulkCostInput, setBulkCostInput] = useState<string>('');

  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [showBulkConfirm, setShowBulkConfirm] = useState(false);

  // Sync form state whenever opened with target item(s)
  const itemsSignature = items.map((p) => `${p.id}:${p.updatedAt}`).join('|');
  useEffect(() => {
    if (!isOpen || items.length === 0) return;
    setActiveTab('basic');
    setValidationErrors([]);
    setShowBulkConfirm(false);
    setSingleAdjustAmount('');

    if (items.length === 1) {
      setSingleState(createInitialSingleState(items[0]));
      setBulkPatch(createEmptyBulkPatch());
    } else {
      setSingleState(null);
      setBulkPatch(createEmptyBulkPatch());
      setBulkFixedPriceInput('');
      setBulkAdjustAmountInput('');
      setBulkDiscountType('percentage');
      setBulkDiscountValueInput('');
      setBulkOfferValueType('percentage');
      setBulkOfferLabelInput('');
      setBulkCostInput('');
    }
  }, [isOpen, itemsSignature]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showBulkConfirm) {
          setShowBulkConfirm(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, showBulkConfirm, onClose]);

  const validCatalogueIdSet = useMemo(
    () => new Set(catalogues.map((c) => c.id)),
    [catalogues]
  );

  // Live preview calculations for single item
  const singleFinalSellingPrice = useMemo(() => {
    if (!singleState) return 0;
    return calculateFinalSellingPrice(
      singleState.basePrice,
      singleState.discount
    );
  }, [singleState]);

  const singleDiscountSavings = useMemo(() => {
    if (!singleState) return 0;
    return roundCurrency(
      Math.max(0, singleState.basePrice - singleFinalSellingPrice)
    );
  }, [singleState, singleFinalSellingPrice]);

  // Live preview of bulk updates (first 6 items + all items)
  const bulkPreviewProducts = useMemo(() => {
    if (!isBulkMode) return [];
    return buildBulkProductEditResults(items, bulkPatch);
  }, [isBulkMode, items, bulkPatch]);

  const bulkChangeSummary = useMemo(
    () => (isBulkMode ? summarizeBulkEditChanges(bulkPatch) : []),
    [isBulkMode, bulkPatch]
  );

  if (!isOpen || items.length === 0) return null;

  const headerTitle = `Edit ${items.length} ${items.length === 1 ? 'Item' : 'Items'}`;
  const headerSubtitle =
    items.length === 1
      ? items[0].name
      : items.length <= 2
        ? items.map((p) => p.name).join(' · ')
        : `${items[0].name}, ${items[1].name} +${items.length - 2} more`;

  const handleApplySinglePriceAdjustment = () => {
    if (!singleState) return;
    const amt = Number.parseFloat(singleAdjustAmount);
    if (!Number.isFinite(amt) || amt <= 0) return;
    const nextBase = applyPriceAdjustment(
      singleState.basePrice,
      singleAdjustMode,
      amt
    );
    setSingleState((prev) => (prev ? { ...prev, basePrice: nextBase } : prev));
    setSingleAdjustAmount('');
  };

  const handleSaveSingle = () => {
    if (!singleSource || !singleState) return;
    const errors: string[] = [];
    if (!singleState.name.trim()) {
      errors.push('Product title is required.');
    }
    if (!Number.isFinite(singleState.basePrice) || singleState.basePrice < 0) {
      errors.push('Product price must be 0 or greater.');
    }
    if (
      singleState.mrp !== null &&
      singleState.mrp > 0 &&
      singleState.mrp < singleFinalSellingPrice
    ) {
      errors.push('MRP cannot be lower than the final selling price.');
    }
    const invErrors = validateInventoryInputs({
      stockQuantity: singleState.stockQuantity,
      availableStock: singleState.availableStock,
      lowStockAlert: singleState.lowStockAlert,
      minimumOrderQuantity: singleState.minimumOrderQuantity,
      maximumOrderQuantity: singleState.maximumOrderQuantity,
    });
    errors.push(...invErrors);

    if (errors.length > 0) {
      setValidationErrors(errors);
      if (
        !singleState.name.trim() ||
        singleState.basePrice < 0
      ) {
        setActiveTab('basic');
      } else if (invErrors.length > 0) {
        setActiveTab('inventory');
      }
      return;
    }

    setValidationErrors([]);
    const updated = buildSingleProductEditResult(
      singleSource,
      singleState,
      validCatalogueIdSet
    );
    onSaveProducts([updated], `Updated "${updated.name}".`);
    onClose();
  };

  const handleInitiateBulkSave = () => {
    const errors: string[] = [];
    if (bulkChangeSummary.length === 0) {
      errors.push(
        'Enable and configure at least one field before saving bulk updates.'
      );
    }

    if (
      bulkPatch.pricingAction.mode === 'set-fixed' &&
      (!Number.isFinite(bulkPatch.pricingAction.price) ||
        bulkPatch.pricingAction.price < 0)
    ) {
      errors.push('Uniform base price must be 0 or greater.');
    }
    if (
      bulkPatch.pricingAction.mode === 'adjust' &&
      (!Number.isFinite(bulkPatch.pricingAction.amount) ||
        bulkPatch.pricingAction.amount < 0)
    ) {
      errors.push('Bulk price adjustment value must be 0 or greater.');
    }
    if (
      bulkPatch.discountAction.mode === 'apply' &&
      (!Number.isFinite(bulkPatch.discountAction.discount.value) ||
        bulkPatch.discountAction.discount.value <= 0)
    ) {
      errors.push('Bulk discount value must be greater than 0.');
    }
    if (bulkPatch.applyStockQuantity && bulkPatch.stockQuantity < 0) {
      errors.push('Stock quantity must be 0 or greater.');
    }
    if (bulkPatch.applyAvailableStock && bulkPatch.availableStock < 0) {
      errors.push('Available stock must be 0 or greater.');
    }
    if (bulkPatch.applyLowStockAlert && bulkPatch.lowStockAlert < 0) {
      errors.push('Low stock alert threshold must be 0 or greater.');
    }
    if (
      bulkPatch.applyMinimumOrderQuantity &&
      bulkPatch.minimumOrderQuantity < 1
    ) {
      errors.push('Minimum Order Quantity must be at least 1.');
    }
    if (
      bulkPatch.applyMaximumOrderQuantity &&
      bulkPatch.maximumOrderQuantity !== null
    ) {
      if (bulkPatch.maximumOrderQuantity < 1) {
        errors.push('Maximum Order Quantity must be at least 1.');
      } else if (
        bulkPatch.applyMinimumOrderQuantity &&
        bulkPatch.maximumOrderQuantity < bulkPatch.minimumOrderQuantity
      ) {
        errors.push(
          'Maximum Order Quantity cannot be less than Minimum Order Quantity.'
        );
      }
    }

    if (errors.length > 0) {
      setValidationErrors(errors);
      return;
    }

    setValidationErrors([]);
    setShowBulkConfirm(true);
  };

  const handleConfirmBulkSave = () => {
    onSaveProducts(
      bulkPreviewProducts,
      `Applied bulk edits to ${bulkPreviewProducts.length} products.`
    );
    setShowBulkConfirm(false);
    onClose();
  };

  const marginPerUnit =
    singleState && singleState.privateInfo.internalPurchaseCost !== null
      ? roundCurrency(
          singleFinalSellingPrice - singleState.privateInfo.internalPurchaseCost
        )
      : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="advanced-product-editor-title"
      className="fixed inset-0 z-[75] flex justify-end bg-[#020612]/85 backdrop-blur-sm"
      onClick={onClose}
    >
      {/* Full-screen on Mobile, Side Drawer on Desktop */}
      <div
        className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-[#0D1729] md:max-w-3xl lg:max-w-4xl md:border-l md:border-[#1E2D47] md:shadow-[0_24px_80px_-12px_rgba(2,6,23,0.95)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Dynamic Header */}
        <header className="shrink-0 border-b border-[#1E2D47] bg-[#091224] px-4 py-3.5 sm:px-6">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#1261FF]/20 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[#00C6E8]">
                  <SlidersHorizontal className="h-3 w-3" aria-hidden="true" />
                  <span>{isBulkMode ? 'Bulk Editor' : 'Product Editor'}</span>
                </span>
                <span className="text-[11px] font-medium text-[#94A3B8]">
                  {isBulkMode
                    ? 'Changes apply only to enabled fields'
                    : 'Single Item Mode'}
                </span>
              </div>
              <h2
                id="advanced-product-editor-title"
                className="mt-1 font-display text-lg sm:text-xl font-bold text-white truncate"
              >
                {headerTitle}
              </h2>
              <p className="text-xs text-[#94A3B8] truncate">{headerSubtitle}</p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close product editor"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#1E2D47] bg-[#0D1729] text-[#CBD5E1] hover:border-[#00C6E8]/50 hover:text-white"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          {/* 3-Tab Switcher: Basic Info | Inventory | More */}
          <div
            role="tablist"
            aria-label="Product editor sections"
            className="mt-3.5 grid grid-cols-3 gap-1.5 rounded-xl border border-[#1E2D47] bg-[#050B18] p-1"
          >
            {(
              [
                { id: 'basic', label: 'Basic Info', icon: Tag },
                { id: 'inventory', label: 'Inventory', icon: Boxes },
                { id: 'more', label: 'More', icon: Layers },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-gradient-to-r from-[#1261FF] to-[#00C6E8] text-white shadow-sm'
                      : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </header>

        {/* Scrollable Tab Body */}
        <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6 space-y-5">
          {validationErrors.length > 0 && (
            <div
              role="alert"
              className="rounded-2xl border border-rose-500/45 bg-rose-950/35 p-4 text-xs text-rose-200 space-y-1"
            >
              <div className="flex items-center gap-2 font-semibold text-rose-100">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Please review the following validation issues:</span>
              </div>
              <ul className="list-disc pl-5 space-y-0.5">
                {validationErrors.map((err) => (
                  <li key={err}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 1: BASIC INFO                                              */}
          {/* ============================================================== */}
          {activeTab === 'basic' && !isBulkMode && singleState && (
            <div className="space-y-5">
              {/* Product Title & Status */}
              <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-4 sm:p-5 space-y-4">
                <h3 className="font-display text-sm sm:text-base font-bold text-white">
                  Title & Description
                </h3>

                <div>
                  <label className="block text-xs font-semibold text-[#CBD5E1]">
                    Product Title <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={singleState.name}
                    onChange={(e) =>
                      setSingleState((prev) =>
                        prev ? { ...prev, name: e.target.value } : prev
                      )
                    }
                    placeholder="e.g., 20L Heavy-Duty Plastic Bucket"
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#CBD5E1]">
                      Weight / Net Pack
                    </label>
                    <input
                      type="text"
                      value={singleState.weight}
                      onChange={(e) =>
                        setSingleState((prev) =>
                          prev ? { ...prev, weight: e.target.value } : prev
                        )
                      }
                      placeholder="e.g., 450 g, 1.2 kg, 500 ml"
                      className="mt-1.5 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#CBD5E1]">
                      Selling Unit
                    </label>
                    <select
                      value={singleState.unit}
                      onChange={(e) =>
                        setSingleState((prev) =>
                          prev ? { ...prev, unit: e.target.value } : prev
                        )
                      }
                      className="mt-1.5 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                    >
                      {[
                        'Piece',
                        'Pack',
                        'Box',
                        'Carton',
                        'Set',
                        'Dozen',
                        'Kg',
                        'Litre',
                      ].map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#CBD5E1]">
                      Product Status
                    </label>
                    <select
                      value={singleState.status}
                      onChange={(e) =>
                        setSingleState((prev) =>
                          prev
                            ? {
                                ...prev,
                                status: e.target.value as ProductStatus,
                              }
                            : prev
                        )
                      }
                      className="mt-1.5 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                    >
                      <option value="active">Active (Visible)</option>
                      <option value="draft">Draft (Hidden)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#CBD5E1]">
                    Product Description
                  </label>
                  <textarea
                    rows={3}
                    value={singleState.description}
                    onChange={(e) =>
                      setSingleState((prev) =>
                        prev ? { ...prev, description: e.target.value } : prev
                      )
                    }
                    placeholder="Material grade, wholesale pack details, usage..."
                    className="mt-1.5 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] p-3 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                  />
                </div>
              </section>

              {/* Pricing, Price Adjuster & Discounts */}
              <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-sm sm:text-base font-bold text-white">
                    Pricing & Discount Rules
                  </h3>
                  {singleState.discount.type !== 'none' &&
                    singleState.discount.value > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setSingleState((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  discount: {
                                    type: 'none',
                                    value: 0,
                                    offerLabel: '',
                                  },
                                }
                              : prev
                          )
                        }
                        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-950/35 px-3 text-xs font-semibold text-rose-200 hover:bg-rose-950/60"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Remove Discount</span>
                      </button>
                    )}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#CBD5E1]">
                      Product Price (₹) <span className="text-rose-400">*</span>
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={singleState.basePrice}
                      onChange={(e) => {
                        const parsed = Number.parseFloat(e.target.value);
                        setSingleState((prev) =>
                          prev
                            ? {
                                ...prev,
                                basePrice: Number.isFinite(parsed) ? parsed : 0,
                              }
                            : prev
                        );
                      }}
                      className="mt-1.5 h-11 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3.5 text-sm font-semibold tabular-nums text-white focus:border-[#00C6E8] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#CBD5E1]">
                      MRP / Reference Price (₹ optional)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={singleState.mrp ?? ''}
                      onChange={(e) => {
                        const val = e.target.value.trim();
                        const parsed = val === '' ? null : Number.parseFloat(val);
                        setSingleState((prev) =>
                          prev
                            ? {
                                ...prev,
                                mrp:
                                  parsed !== null && Number.isFinite(parsed)
                                    ? parsed
                                    : null,
                              }
                            : prev
                        );
                      }}
                      placeholder="Optional"
                      className="mt-1.5 h-11 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3.5 text-sm tabular-nums text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Quick Increase / Decrease Price Adjuster */}
                <div className="rounded-xl border border-[#1E2D47] bg-[#050B18] p-3.5 space-y-2.5">
                  <p className="text-xs font-semibold text-[#CBD5E1]">
                    Quick Increase / Decrease Price
                  </p>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <select
                      value={singleAdjustMode}
                      onChange={(e) =>
                        setSingleAdjustMode(e.target.value as PriceAdjustmentMode)
                      }
                      aria-label="Price adjustment type"
                      className="h-10 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-xs font-semibold text-white focus:border-[#00C6E8] focus:outline-none"
                    >
                      <option value="inc-pct">Increase by Percentage (+%)</option>
                      <option value="dec-pct">Decrease by Percentage (-%)</option>
                      <option value="inc-flat">Increase by Amount (+₹)</option>
                      <option value="dec-flat">Decrease by Amount (-₹)</option>
                    </select>

                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={singleAdjustAmount}
                      onChange={(e) => setSingleAdjustAmount(e.target.value)}
                      placeholder={
                        singleAdjustMode.endsWith('pct')
                          ? 'Enter % (e.g., 10)'
                          : 'Enter ₹ (e.g., 50)'
                      }
                      aria-label="Adjustment value"
                      className="h-10 flex-1 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-xs sm:text-sm tabular-nums text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                    />

                    <button
                      type="button"
                      onClick={handleApplySinglePriceAdjustment}
                      disabled={
                        !singleAdjustAmount ||
                        Number.parseFloat(singleAdjustAmount) <= 0
                      }
                      className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-[#00C6E8]/50 bg-[#1261FF]/20 px-4 text-xs font-semibold text-[#00C6E8] hover:bg-[#1261FF]/30 disabled:opacity-45 whitespace-nowrap"
                    >
                      Apply to Price
                    </button>
                  </div>
                </div>

                {/* Discount Type Selector */}
                <div className="space-y-3 border-t border-[#1E2D47] pt-4">
                  <label className="block text-xs font-semibold text-[#CBD5E1]">
                    Discount & Offer Configuration
                  </label>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {(
                      [
                        { id: 'none', label: 'No Discount' },
                        { id: 'percentage', label: 'Discount (%)' },
                        { id: 'flat', label: 'Flat Off (₹)' },
                        { id: 'offer', label: 'Offer Discount' },
                      ] as const
                    ).map((opt) => {
                      const active = singleState.discount.type === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            setSingleState((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    discount: {
                                      type: opt.id,
                                      value:
                                        opt.id === 'none'
                                          ? 0
                                          : prev.discount.value,
                                      offerValueType:
                                        opt.id === 'offer'
                                          ? prev.discount.offerValueType ||
                                            'percentage'
                                          : undefined,
                                      offerLabel:
                                        opt.id === 'offer'
                                          ? prev.discount.offerLabel || ''
                                          : '',
                                    },
                                  }
                                : prev
                            )
                          }
                          className={`min-h-[38px] rounded-xl border px-3 text-xs font-semibold transition-colors ${
                            active
                              ? 'border-[#00C6E8] bg-[#1261FF]/25 text-white'
                              : 'border-[#1E2D47] bg-[#050B18] text-[#94A3B8] hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  {singleState.discount.type !== 'none' && (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 rounded-xl border border-[#1E2D47] bg-[#050B18] p-3.5">
                      {singleState.discount.type === 'offer' && (
                        <>
                          <div>
                            <label className="block text-[11px] font-semibold text-[#CBD5E1]">
                              Offer Label
                            </label>
                            <input
                              type="text"
                              value={singleState.discount.offerLabel ?? ''}
                              onChange={(e) =>
                                setSingleState((prev) =>
                                  prev
                                    ? {
                                        ...prev,
                                        discount: {
                                          ...prev.discount,
                                          offerLabel: e.target.value,
                                        },
                                      }
                                    : prev
                                )
                              }
                              placeholder="e.g., Festive Wholesale Deal"
                              className="mt-1 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-xs text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-[#CBD5E1]">
                              Offer Mode
                            </label>
                            <select
                              value={
                                singleState.discount.offerValueType || 'percentage'
                              }
                              onChange={(e) =>
                                setSingleState((prev) =>
                                  prev
                                    ? {
                                        ...prev,
                                        discount: {
                                          ...prev.discount,
                                          offerValueType: e.target.value as
                                            | 'percentage'
                                            | 'flat',
                                        },
                                      }
                                    : prev
                                )
                              }
                              className="mt-1 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-xs text-white focus:border-[#00C6E8] focus:outline-none"
                            >
                              <option value="percentage">Percentage (%)</option>
                              <option value="flat">Fixed Amount (₹)</option>
                            </select>
                          </div>
                        </>
                      )}

                      <div>
                        <label className="block text-[11px] font-semibold text-[#CBD5E1]">
                          {singleState.discount.type === 'flat' ||
                          (singleState.discount.type === 'offer' &&
                            singleState.discount.offerValueType === 'flat')
                            ? 'Discount Amount (₹)'
                            : 'Discount Percentage (%)'}
                        </label>
                        <input
                          type="number"
                          min="0"
                          max={
                            singleState.discount.type === 'percentage' ||
                            (singleState.discount.type === 'offer' &&
                              singleState.discount.offerValueType !== 'flat')
                              ? '100'
                              : undefined
                          }
                          step="0.01"
                          value={singleState.discount.value}
                          onChange={(e) => {
                            const val = Number.parseFloat(e.target.value);
                            setSingleState((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    discount: {
                                      ...prev.discount,
                                      value: Number.isFinite(val)
                                        ? Math.max(0, val)
                                        : 0,
                                    },
                                  }
                                : prev
                            );
                          }}
                          className="mt-1 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-xs sm:text-sm font-semibold tabular-nums text-white focus:border-[#00C6E8] focus:outline-none"
                        />
                      </div>
                    </div>
                  )}

                  {/* Live Calculated Final Selling Price */}
                  <div className="flex flex-col gap-2 rounded-xl border border-[#00C6E8]/35 bg-[#091529] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-xs font-semibold text-[#CBD5E1]">
                        Final Selling Price after Discount
                      </p>
                      <p className="text-[11px] text-[#94A3B8]">
                        {singleDiscountSavings > 0
                          ? `Customer saves ${formatMoney(singleDiscountSavings, 'INR')} per ${singleState.unit}`
                          : 'No active discount applied'}
                      </p>
                    </div>
                    <div className="flex items-baseline gap-2.5 tabular-nums">
                      {singleDiscountSavings > 0 && (
                        <span className="text-sm text-[#64748B] line-through">
                          {formatMoney(singleState.basePrice, 'INR')}
                        </span>
                      )}
                      <span className="font-display text-xl sm:text-2xl font-bold text-[#00C6E8]">
                        {formatMoney(singleFinalSellingPrice, 'INR')}
                      </span>
                    </div>
                  </div>
                </div>
              </section>

              {/* Subcategories & Catalogues */}
              <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-4 sm:p-5 space-y-5">
                <ProductSubcategorySelector
                  availableSubcategories={subcategories}
                  selectedNames={singleState.subcategories}
                  onToggleName={(name) =>
                    setSingleState((prev) => {
                      if (!prev) return prev;
                      const exists = prev.subcategories.some(
                        (s) => s.toLowerCase() === name.toLowerCase()
                      );
                      return {
                        ...prev,
                        subcategories: exists
                          ? prev.subcategories.filter(
                              (s) => s.toLowerCase() !== name.toLowerCase()
                            )
                          : [...prev.subcategories, name],
                      };
                    })
                  }
                  onAddSubcategory={onAddSubcategory}
                  onRenameSubcategory={onRenameSubcategory}
                  onDeleteSubcategory={(subId) => {
                    const target = subcategories.find((s) => s.id === subId);
                    onDeleteSubcategory(subId);
                    if (target) {
                      setSingleState((prev) =>
                        prev
                          ? {
                              ...prev,
                              subcategories: prev.subcategories.filter(
                                (s) =>
                                  s.toLowerCase() !== target.name.toLowerCase()
                              ),
                            }
                          : prev
                      );
                    }
                  }}
                />

                <div className="border-t border-[#1E2D47] pt-4 space-y-2.5">
                  <div className="flex items-center gap-1.5">
                    <BookOpen
                      className="h-3.5 w-3.5 text-[#00C6E8]"
                      aria-hidden="true"
                    />
                    <span className="text-xs font-semibold text-[#CBD5E1]">
                      Assigned Catalogues ({singleState.catalogueIds.length})
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {catalogues.map((cat) => {
                      const active = singleState.catalogueIds.includes(cat.id);
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() =>
                            setSingleState((prev) => {
                              if (!prev) return prev;
                              const nextIds = active
                                ? prev.catalogueIds.filter((id) => id !== cat.id)
                                : [...prev.catalogueIds, cat.id];
                              return { ...prev, catalogueIds: nextIds };
                            })
                          }
                          className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors ${
                            active
                              ? 'border-[#00C6E8] bg-[#1261FF]/20 text-white'
                              : 'border-[#1E2D47] bg-[#050B18] text-[#94A3B8] hover:text-white'
                          }`}
                        >
                          {active && (
                            <Check
                              className="h-3.5 w-3.5 text-[#00C6E8]"
                              aria-hidden="true"
                            />
                          )}
                          <span>{cat.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </section>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 1: BASIC INFO (BULK MULTI-PRODUCT MODE)                    */}
          {/* ============================================================== */}
          {activeTab === 'basic' && isBulkMode && (
            <div className="space-y-5">
              <div className="rounded-2xl border border-[#00C6E8]/35 bg-[#091529] px-4 py-3 text-xs text-[#CBD5E1]">
                <strong className="text-[#00C6E8]">Safe Bulk Editing:</strong>{' '}
                Only fields you explicitly enable below will be updated across{' '}
                <strong className="text-white">{items.length} products</strong>.
                Individual product titles, SKUs, and untouched fields remain
                preserved.
              </div>

              {/* Bulk Pricing Adjustment */}
              <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-4 sm:p-5 space-y-4">
                <h3 className="font-display text-sm sm:text-base font-bold text-white">
                  Bulk Price Increase / Decrease
                </h3>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {(
                    [
                      { id: 'none', label: 'Keep Existing Prices' },
                      { id: 'adjust', label: 'Increase / Decrease Price' },
                      { id: 'set-fixed', label: 'Set Uniform Base Price' },
                    ] as const
                  ).map((opt) => {
                    const active = bulkPatch.pricingAction.mode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          if (opt.id === 'none') {
                            setBulkPatch((prev) => ({
                              ...prev,
                              pricingAction: { mode: 'none' },
                            }));
                          } else if (opt.id === 'adjust') {
                            const amt =
                              Number.parseFloat(bulkAdjustAmountInput) || 0;
                            setBulkPatch((prev) => ({
                              ...prev,
                              pricingAction: {
                                mode: 'adjust',
                                adjustMode: bulkAdjustMode,
                                amount: amt,
                              },
                            }));
                          } else {
                            const price =
                              Number.parseFloat(bulkFixedPriceInput) || 0;
                            setBulkPatch((prev) => ({
                              ...prev,
                              pricingAction: { mode: 'set-fixed', price },
                            }));
                          }
                        }}
                        className={`min-h-[38px] rounded-xl border px-3 text-xs font-semibold transition-colors ${
                          active
                            ? 'border-[#00C6E8] bg-[#1261FF]/25 text-white'
                            : 'border-[#1E2D47] bg-[#050B18] text-[#94A3B8] hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                {bulkPatch.pricingAction.mode === 'adjust' && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 rounded-xl border border-[#1E2D47] bg-[#050B18] p-3.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#CBD5E1]">
                        Adjustment Method
                      </label>
                      <select
                        value={bulkAdjustMode}
                        onChange={(e) => {
                          const mode = e.target.value as PriceAdjustmentMode;
                          setBulkAdjustMode(mode);
                          setBulkPatch((prev) => ({
                            ...prev,
                            pricingAction: {
                              mode: 'adjust',
                              adjustMode: mode,
                              amount:
                                Number.parseFloat(bulkAdjustAmountInput) || 0,
                            },
                          }));
                        }}
                        className="mt-1 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-xs font-semibold text-white focus:border-[#00C6E8] focus:outline-none"
                      >
                        <option value="inc-pct">Increase by Percentage (+%)</option>
                        <option value="dec-pct">Decrease by Percentage (-%)</option>
                        <option value="inc-flat">Increase by Fixed Amount (+₹)</option>
                        <option value="dec-flat">Decrease by Fixed Amount (-₹)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-[#CBD5E1]">
                        {bulkAdjustMode.endsWith('pct')
                          ? 'Percentage (%)'
                          : 'Amount (₹)'}
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={bulkAdjustAmountInput}
                        onChange={(e) => {
                          const val = e.target.value;
                          setBulkAdjustAmountInput(val);
                          const parsed = Number.parseFloat(val);
                          setBulkPatch((prev) => ({
                            ...prev,
                            pricingAction: {
                              mode: 'adjust',
                              adjustMode: bulkAdjustMode,
                              amount:
                                Number.isFinite(parsed) && parsed >= 0
                                  ? parsed
                                  : 0,
                            },
                          }));
                        }}
                        placeholder={
                          bulkAdjustMode.endsWith('pct') ? 'e.g., 10' : 'e.g., 25'
                        }
                        className="mt-1 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-sm font-semibold tabular-nums text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                {bulkPatch.pricingAction.mode === 'set-fixed' && (
                  <div className="rounded-xl border border-[#1E2D47] bg-[#050B18] p-3.5">
                    <label className="block text-[11px] font-semibold text-[#CBD5E1]">
                      Uniform Base Price for Selected Items (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={bulkFixedPriceInput}
                      onChange={(e) => {
                        const val = e.target.value;
                        setBulkFixedPriceInput(val);
                        const parsed = Number.parseFloat(val);
                        setBulkPatch((prev) => ({
                          ...prev,
                          pricingAction: {
                            mode: 'set-fixed',
                            price:
                              Number.isFinite(parsed) && parsed >= 0
                                ? parsed
                                : 0,
                          },
                        }));
                      }}
                      placeholder="e.g., 299"
                      className="mt-1 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-sm font-semibold tabular-nums text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                    />
                  </div>
                )}

                {/* Bulk Discount & Remove Discount */}
                <div className="border-t border-[#1E2D47] pt-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-[#CBD5E1]">
                      Bulk Discount & Offer Controls
                    </p>
                    <Percent
                      className="h-3.5 w-3.5 text-[#00C6E8]"
                      aria-hidden="true"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {(
                      [
                        { id: 'none', label: 'Keep Existing Discounts' },
                        { id: 'apply', label: 'Apply Bulk / Offer Discount' },
                        { id: 'remove', label: 'Remove All Discounts' },
                      ] as const
                    ).map((opt) => {
                      const active = bulkPatch.discountAction.mode === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            if (opt.id === 'none') {
                              setBulkPatch((prev) => ({
                                ...prev,
                                discountAction: { mode: 'none' },
                              }));
                            } else if (opt.id === 'remove') {
                              setBulkPatch((prev) => ({
                                ...prev,
                                discountAction: { mode: 'remove' },
                              }));
                            } else {
                              const parsed =
                                Number.parseFloat(bulkDiscountValueInput) || 0;
                              setBulkPatch((prev) => ({
                                ...prev,
                                discountAction: {
                                  mode: 'apply',
                                  discount: {
                                    type: bulkDiscountType,
                                    value: Math.max(0, parsed),
                                    offerValueType:
                                      bulkDiscountType === 'offer'
                                        ? bulkOfferValueType
                                        : undefined,
                                    offerLabel:
                                      bulkDiscountType === 'offer'
                                        ? bulkOfferLabelInput
                                        : '',
                                  },
                                },
                              }));
                            }
                          }}
                          className={`min-h-[38px] rounded-xl border px-3 text-xs font-semibold transition-colors ${
                            active
                              ? opt.id === 'remove'
                                ? 'border-rose-400 bg-rose-950/50 text-rose-100'
                                : 'border-[#00C6E8] bg-[#1261FF]/25 text-white'
                              : 'border-[#1E2D47] bg-[#050B18] text-[#94A3B8] hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  {bulkPatch.discountAction.mode === 'apply' && (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 rounded-xl border border-[#1E2D47] bg-[#050B18] p-3.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#CBD5E1]">
                          Discount Type
                        </label>
                        <select
                          value={bulkDiscountType}
                          onChange={(e) => {
                            const nextType = e.target.value as ProductDiscountType;
                            setBulkDiscountType(nextType);
                            const parsed =
                              Number.parseFloat(bulkDiscountValueInput) || 0;
                            setBulkPatch((prev) => ({
                              ...prev,
                              discountAction: {
                                mode: 'apply',
                                discount: {
                                  type: nextType,
                                  value: Math.max(0, parsed),
                                  offerValueType:
                                    nextType === 'offer'
                                      ? bulkOfferValueType
                                      : undefined,
                                  offerLabel:
                                    nextType === 'offer'
                                      ? bulkOfferLabelInput
                                      : '',
                                },
                              },
                            }));
                          }}
                          className="mt-1 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-xs text-white focus:border-[#00C6E8] focus:outline-none"
                        >
                          <option value="percentage">Bulk Discount (%)</option>
                          <option value="flat">Bulk Flat Off (₹)</option>
                          <option value="offer">Offer Discount</option>
                        </select>
                      </div>

                      {bulkDiscountType === 'offer' && (
                        <div>
                          <label className="block text-[11px] font-semibold text-[#CBD5E1]">
                            Offer Label
                          </label>
                          <input
                            type="text"
                            value={bulkOfferLabelInput}
                            onChange={(e) => {
                              const label = e.target.value;
                              setBulkOfferLabelInput(label);
                              setBulkPatch((prev) =>
                                prev.discountAction.mode === 'apply'
                                  ? {
                                      ...prev,
                                      discountAction: {
                                        mode: 'apply',
                                        discount: {
                                          ...prev.discountAction.discount,
                                          offerLabel: label,
                                        },
                                      },
                                    }
                                  : prev
                              );
                            }}
                            placeholder="e.g., Monsoon Wholesale Offer"
                            className="mt-1 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-xs text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                          />
                        </div>
                      )}

                      <div>
                        <label className="block text-[11px] font-semibold text-[#CBD5E1]">
                          {bulkDiscountType === 'flat'
                            ? 'Flat Discount (₹)'
                            : bulkDiscountType === 'offer'
                              ? 'Offer Discount (%)'
                              : 'Percentage (%)'}
                        </label>
                        <input
                          type="number"
                          min="0"
                          max={bulkDiscountType === 'flat' ? undefined : '100'}
                          step="0.01"
                          value={bulkDiscountValueInput}
                          onChange={(e) => {
                            const val = e.target.value;
                            setBulkDiscountValueInput(val);
                            const parsed = Number.parseFloat(val);
                            setBulkPatch((prev) => ({
                              ...prev,
                              discountAction: {
                                mode: 'apply',
                                discount: {
                                  type: bulkDiscountType,
                                  value:
                                    Number.isFinite(parsed) && parsed >= 0
                                      ? parsed
                                      : 0,
                                  offerValueType:
                                    bulkDiscountType === 'offer'
                                      ? bulkOfferValueType
                                      : undefined,
                                  offerLabel:
                                    bulkDiscountType === 'offer'
                                      ? bulkOfferLabelInput
                                      : '',
                                },
                              },
                            }));
                          }}
                          placeholder="e.g., 15"
                          className="mt-1 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-sm font-semibold tabular-nums text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                        />
                      </div>
                    </div>
                  )}

                  {/* Live Bulk Price Preview */}
                  {(bulkPatch.pricingAction.mode !== 'none' ||
                    bulkPatch.discountAction.mode !== 'none') && (
                    <div className="rounded-xl border border-[#00C6E8]/35 bg-[#050B18] p-3.5 space-y-2">
                      <p className="text-xs font-semibold text-[#00C6E8]">
                        Live Price Preview ({items.length} Selected Items)
                      </p>
                      <div className="max-h-44 overflow-y-auto divide-y divide-[#1E2D47] text-xs">
                        {items.slice(0, 6).map((orig, idx) => {
                          const next = bulkPreviewProducts[idx];
                          return (
                            <div
                              key={orig.id}
                              className="flex items-center justify-between gap-3 py-2"
                            >
                              <span className="truncate font-medium text-white max-w-[200px]">
                                {orig.name}
                              </span>
                              <div className="flex items-center gap-2 tabular-nums shrink-0">
                                <span className="text-[#94A3B8]">
                                  {formatMoney(orig.sellingPrice, 'INR')}
                                </span>
                                <ArrowRight
                                  className="h-3 w-3 text-[#00C6E8]"
                                  aria-hidden="true"
                                />
                                <span className="font-bold text-[#00C6E8]">
                                  {formatMoney(next.sellingPrice, 'INR')}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                        {items.length > 6 && (
                          <p className="pt-2 text-[11px] text-[#94A3B8]">
                            +{items.length - 6} more selected products will update
                            with the same formula.
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </section>

              {/* Bulk Weight, Status, Description & Subcategories */}
              <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-4 sm:p-5 space-y-4">
                <h3 className="font-display text-sm sm:text-base font-bold text-white">
                  Common Metadata & Subcategories
                </h3>

                {/* Opt-in Weight */}
                <div className="rounded-xl border border-[#1E2D47] bg-[#050B18] p-3.5 space-y-2.5">
                  <label className="flex items-center gap-2.5 text-xs font-semibold text-white cursor-pointer">
                    <input
                      type="checkbox"
                      checked={bulkPatch.applyWeight}
                      onChange={(e) =>
                        setBulkPatch((prev) => ({
                          ...prev,
                          applyWeight: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 rounded accent-[#00C6E8]"
                    />
                    <span>Update Weight across {items.length} items</span>
                  </label>
                  {bulkPatch.applyWeight && (
                    <input
                      type="text"
                      value={bulkPatch.weight}
                      onChange={(e) =>
                        setBulkPatch((prev) => ({
                          ...prev,
                          weight: e.target.value,
                        }))
                      }
                      placeholder="e.g., 500 g or 1.2 kg"
                      className="h-10 w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                    />
                  )}
                </div>

                {/* Opt-in Status */}
                <div className="rounded-xl border border-[#1E2D47] bg-[#050B18] p-3.5 space-y-2.5">
                  <label className="flex items-center gap-2.5 text-xs font-semibold text-white cursor-pointer">
                    <input
                      type="checkbox"
                      checked={bulkPatch.applyStatus}
                      onChange={(e) =>
                        setBulkPatch((prev) => ({
                          ...prev,
                          applyStatus: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 rounded accent-[#00C6E8]"
                    />
                    <span>Update Visibility Status across {items.length} items</span>
                  </label>
                  {bulkPatch.applyStatus && (
                    <select
                      value={bulkPatch.status}
                      onChange={(e) =>
                        setBulkPatch((prev) => ({
                          ...prev,
                          status: e.target.value as ProductStatus,
                        }))
                      }
                      className="h-10 w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                    >
                      <option value="active">Active (Visible)</option>
                      <option value="draft">Draft (Hidden)</option>
                    </select>
                  )}
                </div>

                {/* Opt-in Description */}
                <div className="rounded-xl border border-[#1E2D47] bg-[#050B18] p-3.5 space-y-2.5">
                  <label className="flex items-center gap-2.5 text-xs font-semibold text-white cursor-pointer">
                    <input
                      type="checkbox"
                      checked={bulkPatch.applyDescription}
                      onChange={(e) =>
                        setBulkPatch((prev) => ({
                          ...prev,
                          applyDescription: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 rounded accent-[#00C6E8]"
                    />
                    <span>Update Product Description across {items.length} items</span>
                  </label>
                  {bulkPatch.applyDescription && (
                    <textarea
                      rows={3}
                      value={bulkPatch.description}
                      onChange={(e) =>
                        setBulkPatch((prev) => ({
                          ...prev,
                          description: e.target.value,
                        }))
                      }
                      placeholder="Common wholesale product description..."
                      className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] p-3 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                    />
                  )}
                </div>

                {/* Bulk Subcategory Assignment */}
                <div className="rounded-xl border border-[#1E2D47] bg-[#050B18] p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white">
                      Bulk Subcategory Assignment
                    </span>
                    <select
                      value={bulkPatch.subcategoryAction.mode}
                      onChange={(e) =>
                        setBulkPatch((prev) => ({
                          ...prev,
                          subcategoryAction: {
                            ...prev.subcategoryAction,
                            mode: e.target.value as
                              | 'none'
                              | 'add'
                              | 'replace'
                              | 'remove',
                          },
                        }))
                      }
                      aria-label="Bulk subcategory action"
                      className="h-9 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-xs font-semibold text-white focus:border-[#00C6E8] focus:outline-none"
                    >
                      <option value="none">Keep Unchanged</option>
                      <option value="add">Add Selected Subcategories</option>
                      <option value="replace">Replace Subcategories</option>
                      <option value="remove">Remove Selected Subcategories</option>
                    </select>
                  </div>

                  {bulkPatch.subcategoryAction.mode !== 'none' && (
                    <ProductSubcategorySelector
                      availableSubcategories={subcategories}
                      selectedNames={bulkPatch.subcategoryAction.subcategories}
                      onToggleName={(name) =>
                        setBulkPatch((prev) => {
                          const exists =
                            prev.subcategoryAction.subcategories.some(
                              (s) => s.toLowerCase() === name.toLowerCase()
                            );
                          return {
                            ...prev,
                            subcategoryAction: {
                              ...prev.subcategoryAction,
                              subcategories: exists
                                ? prev.subcategoryAction.subcategories.filter(
                                    (s) => s.toLowerCase() !== name.toLowerCase()
                                  )
                                : [...prev.subcategoryAction.subcategories, name],
                            },
                          };
                        })
                      }
                      onAddSubcategory={onAddSubcategory}
                      onRenameSubcategory={onRenameSubcategory}
                      onDeleteSubcategory={onDeleteSubcategory}
                    />
                  )}
                </div>
              </section>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 2: INVENTORY                                               */}
          {/* ============================================================== */}
          {activeTab === 'inventory' && !isBulkMode && singleState && (
            <div className="space-y-5">
              <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-sm sm:text-base font-bold text-white">
                      Stock Control & Order Limits
                    </h3>
                    <p className="text-xs text-[#94A3B8]">
                      Manage live stock, low-stock alerts, SKU, and wholesale MOQ/MaxOQ rules.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setSingleState((prev) => {
                        if (!prev) return prev;
                        return {
                          ...prev,
                          stockAvailabilityStatus: deriveStockAvailabilityStatus(
                            prev.stockQuantity,
                            prev.availableStock,
                            prev.lowStockAlert
                          ),
                        };
                      })
                    }
                    className="inline-flex min-h-[34px] items-center rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs font-semibold text-[#00C6E8] hover:border-[#00C6E8]/50"
                  >
                    Auto-Detect Stock Status
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#CBD5E1]">
                      SKU / Product Code
                    </label>
                    <input
                      type="text"
                      value={singleState.sku}
                      onChange={(e) =>
                        setSingleState((prev) =>
                          prev ? { ...prev, sku: e.target.value } : prev
                        )
                      }
                      placeholder="e.g., KS-BKT-20L"
                      className="mt-1.5 h-11 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3.5 font-mono text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#CBD5E1]">
                      Stock Availability Status
                    </label>
                    <select
                      value={singleState.stockAvailabilityStatus}
                      onChange={(e) =>
                        setSingleState((prev) =>
                          prev
                            ? {
                                ...prev,
                                stockAvailabilityStatus: e.target
                                  .value as ProductStockAvailabilityStatus,
                              }
                            : prev
                        )
                      }
                      className="mt-1.5 h-11 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3.5 text-sm font-semibold text-white focus:border-[#00C6E8] focus:outline-none"
                    >
                      <option value="in-stock">In Stock</option>
                      <option value="low-stock">Low Stock</option>
                      <option value="out-of-stock">Out of Stock</option>
                      <option value="discontinued">Discontinued</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#CBD5E1]">
                      Stock Quantity
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={singleState.stockQuantity}
                      onChange={(e) => {
                        const qty = Math.max(
                          0,
                          Math.floor(Number.parseInt(e.target.value, 10) || 0)
                        );
                        setSingleState((prev) => {
                          if (!prev) return prev;
                          const nextAvail = Math.min(qty, prev.availableStock);
                          return {
                            ...prev,
                            stockQuantity: qty,
                            availableStock:
                              prev.availableStock === prev.stockQuantity
                                ? qty
                                : nextAvail,
                            stockAvailabilityStatus:
                              deriveStockAvailabilityStatus(
                                qty,
                                prev.availableStock === prev.stockQuantity
                                  ? qty
                                  : nextAvail,
                                prev.lowStockAlert,
                                prev.stockAvailabilityStatus === 'discontinued'
                                  ? 'discontinued'
                                  : undefined
                              ),
                          };
                        });
                      }}
                      className="mt-1.5 h-11 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3.5 text-sm font-semibold tabular-nums text-white focus:border-[#00C6E8] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#CBD5E1]">
                      Available Stock (Sellable)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max={singleState.stockQuantity}
                      step="1"
                      value={singleState.availableStock}
                      onChange={(e) => {
                        const avail = Math.max(
                          0,
                          Math.floor(Number.parseInt(e.target.value, 10) || 0)
                        );
                        setSingleState((prev) =>
                          prev
                            ? {
                                ...prev,
                                availableStock: avail,
                                stockAvailabilityStatus:
                                  deriveStockAvailabilityStatus(
                                    prev.stockQuantity,
                                    avail,
                                    prev.lowStockAlert,
                                    prev.stockAvailabilityStatus ===
                                      'discontinued'
                                      ? 'discontinued'
                                      : undefined
                                  ),
                              }
                            : prev
                        );
                      }}
                      className="mt-1.5 h-11 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3.5 text-sm font-semibold tabular-nums text-white focus:border-[#00C6E8] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#CBD5E1]">
                      Low Stock Alert Threshold
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={singleState.lowStockAlert}
                      onChange={(e) => {
                        const threshold = Math.max(
                          0,
                          Math.floor(Number.parseInt(e.target.value, 10) || 0)
                        );
                        setSingleState((prev) =>
                          prev
                            ? {
                                ...prev,
                                lowStockAlert: threshold,
                                stockAvailabilityStatus:
                                  deriveStockAvailabilityStatus(
                                    prev.stockQuantity,
                                    prev.availableStock,
                                    threshold,
                                    prev.stockAvailabilityStatus ===
                                      'discontinued'
                                      ? 'discontinued'
                                      : undefined
                                  ),
                              }
                            : prev
                        );
                      }}
                      className="mt-1.5 h-11 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3.5 text-sm tabular-nums text-white focus:border-[#00C6E8] focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#CBD5E1]">
                        Minimum Order Qty
                      </label>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={singleState.minimumOrderQuantity}
                        onChange={(e) => {
                          const moq = Math.max(
                            1,
                            Math.floor(Number.parseInt(e.target.value, 10) || 1)
                          );
                          setSingleState((prev) =>
                            prev ? { ...prev, minimumOrderQuantity: moq } : prev
                          );
                        }}
                        className="mt-1.5 h-11 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-sm tabular-nums text-white focus:border-[#00C6E8] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#CBD5E1]">
                        Maximum Order Qty
                      </label>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={singleState.maximumOrderQuantity ?? ''}
                        onChange={(e) => {
                          const raw = e.target.value.trim();
                          const maxOq =
                            raw === ''
                              ? null
                              : Math.max(1, Math.floor(Number.parseInt(raw, 10) || 1));
                          setSingleState((prev) =>
                            prev
                              ? { ...prev, maximumOrderQuantity: maxOq }
                              : prev
                          );
                        }}
                        placeholder="No limit"
                        className="mt-1.5 h-11 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-sm tabular-nums text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              </section>
            </div>
          )}

          {activeTab === 'inventory' && isBulkMode && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[#1E2D47] bg-[#091529] px-4 py-3 text-xs text-[#CBD5E1]">
                SKU / Product Codes are kept unique per product in multi-item edit
                mode. Toggle any inventory control below to apply across{' '}
                <strong className="text-white">{items.length} products</strong>.
              </div>

              <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-4 sm:p-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {/* Stock Quantity */}
                <div className="rounded-xl border border-[#1E2D47] bg-[#050B18] p-3.5 space-y-2.5">
                  <label className="flex items-center gap-2.5 text-xs font-semibold text-white cursor-pointer">
                    <input
                      type="checkbox"
                      checked={bulkPatch.applyStockQuantity}
                      onChange={(e) =>
                        setBulkPatch((prev) => ({
                          ...prev,
                          applyStockQuantity: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 rounded accent-[#00C6E8]"
                    />
                    <span>Set Stock Quantity</span>
                  </label>
                  {bulkPatch.applyStockQuantity && (
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={bulkPatch.stockQuantity}
                      onChange={(e) =>
                        setBulkPatch((prev) => ({
                          ...prev,
                          stockQuantity: Math.max(
                            0,
                            Math.floor(Number.parseInt(e.target.value, 10) || 0)
                          ),
                        }))
                      }
                      className="h-10 w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-sm tabular-nums text-white focus:border-[#00C6E8] focus:outline-none"
                    />
                  )}
                </div>

                {/* Available Stock */}
                <div className="rounded-xl border border-[#1E2D47] bg-[#050B18] p-3.5 space-y-2.5">
                  <label className="flex items-center gap-2.5 text-xs font-semibold text-white cursor-pointer">
                    <input
                      type="checkbox"
                      checked={bulkPatch.applyAvailableStock}
                      onChange={(e) =>
                        setBulkPatch((prev) => ({
                          ...prev,
                          applyAvailableStock: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 rounded accent-[#00C6E8]"
                    />
                    <span>Set Available Stock</span>
                  </label>
                  {bulkPatch.applyAvailableStock && (
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={bulkPatch.availableStock}
                      onChange={(e) =>
                        setBulkPatch((prev) => ({
                          ...prev,
                          availableStock: Math.max(
                            0,
                            Math.floor(Number.parseInt(e.target.value, 10) || 0)
                          ),
                        }))
                      }
                      className="h-10 w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-sm tabular-nums text-white focus:border-[#00C6E8] focus:outline-none"
                    />
                  )}
                </div>

                {/* Low Stock Alert */}
                <div className="rounded-xl border border-[#1E2D47] bg-[#050B18] p-3.5 space-y-2.5">
                  <label className="flex items-center gap-2.5 text-xs font-semibold text-white cursor-pointer">
                    <input
                      type="checkbox"
                      checked={bulkPatch.applyLowStockAlert}
                      onChange={(e) =>
                        setBulkPatch((prev) => ({
                          ...prev,
                          applyLowStockAlert: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 rounded accent-[#00C6E8]"
                    />
                    <span>Set Low Stock Alert Threshold</span>
                  </label>
                  {bulkPatch.applyLowStockAlert && (
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={bulkPatch.lowStockAlert}
                      onChange={(e) =>
                        setBulkPatch((prev) => ({
                          ...prev,
                          lowStockAlert: Math.max(
                            0,
                            Math.floor(Number.parseInt(e.target.value, 10) || 0)
                          ),
                        }))
                      }
                      className="h-10 w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-sm tabular-nums text-white focus:border-[#00C6E8] focus:outline-none"
                    />
                  )}
                </div>

                {/* Stock Availability Status */}
                <div className="rounded-xl border border-[#1E2D47] bg-[#050B18] p-3.5 space-y-2.5">
                  <label className="flex items-center gap-2.5 text-xs font-semibold text-white cursor-pointer">
                    <input
                      type="checkbox"
                      checked={bulkPatch.applyStockAvailabilityStatus}
                      onChange={(e) =>
                        setBulkPatch((prev) => ({
                          ...prev,
                          applyStockAvailabilityStatus: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 rounded accent-[#00C6E8]"
                    />
                    <span>Set Stock Availability Status</span>
                  </label>
                  {bulkPatch.applyStockAvailabilityStatus && (
                    <select
                      value={bulkPatch.stockAvailabilityStatus}
                      onChange={(e) =>
                        setBulkPatch((prev) => ({
                          ...prev,
                          stockAvailabilityStatus: e.target
                            .value as ProductStockAvailabilityStatus,
                        }))
                      }
                      className="h-10 w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                    >
                      <option value="in-stock">In Stock</option>
                      <option value="low-stock">Low Stock</option>
                      <option value="out-of-stock">Out of Stock</option>
                      <option value="discontinued">Discontinued</option>
                    </select>
                  )}
                </div>

                {/* MOQ */}
                <div className="rounded-xl border border-[#1E2D47] bg-[#050B18] p-3.5 space-y-2.5">
                  <label className="flex items-center gap-2.5 text-xs font-semibold text-white cursor-pointer">
                    <input
                      type="checkbox"
                      checked={bulkPatch.applyMinimumOrderQuantity}
                      onChange={(e) =>
                        setBulkPatch((prev) => ({
                          ...prev,
                          applyMinimumOrderQuantity: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 rounded accent-[#00C6E8]"
                    />
                    <span>Set Minimum Order Quantity (MOQ)</span>
                  </label>
                  {bulkPatch.applyMinimumOrderQuantity && (
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={bulkPatch.minimumOrderQuantity}
                      onChange={(e) =>
                        setBulkPatch((prev) => ({
                          ...prev,
                          minimumOrderQuantity: Math.max(
                            1,
                            Math.floor(Number.parseInt(e.target.value, 10) || 1)
                          ),
                        }))
                      }
                      className="h-10 w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-sm tabular-nums text-white focus:border-[#00C6E8] focus:outline-none"
                    />
                  )}
                </div>

                {/* MaxOQ */}
                <div className="rounded-xl border border-[#1E2D47] bg-[#050B18] p-3.5 space-y-2.5">
                  <label className="flex items-center gap-2.5 text-xs font-semibold text-white cursor-pointer">
                    <input
                      type="checkbox"
                      checked={bulkPatch.applyMaximumOrderQuantity}
                      onChange={(e) =>
                        setBulkPatch((prev) => ({
                          ...prev,
                          applyMaximumOrderQuantity: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 rounded accent-[#00C6E8]"
                    />
                    <span>Set Maximum Order Quantity</span>
                  </label>
                  {bulkPatch.applyMaximumOrderQuantity && (
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={bulkPatch.maximumOrderQuantity ?? ''}
                      onChange={(e) => {
                        const raw = e.target.value.trim();
                        setBulkPatch((prev) => ({
                          ...prev,
                          maximumOrderQuantity:
                            raw === ''
                              ? null
                              : Math.max(
                                  1,
                                  Math.floor(Number.parseInt(raw, 10) || 1)
                                ),
                        }));
                      }}
                      placeholder="Leave blank for no limit"
                      className="h-10 w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-sm tabular-nums text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                    />
                  )}
                </div>
              </section>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 3: MORE (IMAGES, VARIANTS, ATTRIBUTES, PRIVATE SUPPLIER)   */}
          {/* ============================================================== */}
          {activeTab === 'more' && !isBulkMode && singleState && (
            <div className="space-y-5">
              {/* Product Images & Primary Image */}
              <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-4 sm:p-5">
                <ProductImageManager
                  images={singleState.images}
                  onChange={(nextImages: ProductImage[]) =>
                    setSingleState((prev) =>
                      prev ? { ...prev, images: nextImages } : prev
                    )
                  }
                />
              </section>

              {/* Product Variants */}
              <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-sm sm:text-base font-bold text-white">
                      Product Variants ({singleState.variants.length})
                    </h3>
                    <p className="text-xs text-[#94A3B8]">
                      Size, color, or capacity packs with price adjustments.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setSingleState((prev) =>
                        prev
                          ? {
                              ...prev,
                              variants: [
                                ...prev.variants,
                                {
                                  id: createProductVariantId(),
                                  name: '',
                                  sku: prev.sku
                                    ? `${prev.sku}-V${prev.variants.length + 1}`
                                    : '',
                                  additionalPrice: 0,
                                  stockQuantity: prev.stockQuantity,
                                  isAvailable: true,
                                },
                              ],
                            }
                          : prev
                      )
                    }
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs font-semibold text-[#00C6E8] hover:border-[#00C6E8]/50"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add Variant</span>
                  </button>
                </div>

                {singleState.variants.length === 0 ? (
                  <p className="text-xs text-[#64748B]">
                    No variants configured. Click "Add Variant" to add options.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {singleState.variants.map((variant, idx) => (
                      <div
                        key={variant.id}
                        className="grid grid-cols-1 gap-2 sm:grid-cols-12 rounded-xl border border-[#1E2D47] bg-[#050B18] p-3"
                      >
                        <input
                          type="text"
                          value={variant.name}
                          onChange={(e) =>
                            setSingleState((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    variants: prev.variants.map((v, i) =>
                                      i === idx
                                        ? { ...v, name: e.target.value }
                                        : v
                                    ),
                                  }
                                : prev
                            )
                          }
                          placeholder="Variant (e.g., 25L Red)"
                          aria-label={`Variant ${idx + 1} name`}
                          className="h-9 sm:col-span-4 rounded-lg border border-[#1E2D47] bg-[#0D1729] px-2.5 text-xs text-white focus:border-[#00C6E8] focus:outline-none"
                        />
                        <input
                          type="text"
                          value={variant.sku}
                          onChange={(e) =>
                            setSingleState((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    variants: prev.variants.map((v, i) =>
                                      i === idx ? { ...v, sku: e.target.value } : v
                                    ),
                                  }
                                : prev
                            )
                          }
                          placeholder="Variant SKU"
                          aria-label={`Variant ${idx + 1} SKU`}
                          className="h-9 sm:col-span-3 rounded-lg border border-[#1E2D47] bg-[#0D1729] px-2.5 font-mono text-xs text-white focus:border-[#00C6E8] focus:outline-none"
                        />
                        <input
                          type="number"
                          step="0.01"
                          value={variant.additionalPrice}
                          onChange={(e) =>
                            setSingleState((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    variants: prev.variants.map((v, i) =>
                                      i === idx
                                        ? {
                                            ...v,
                                            additionalPrice:
                                              Number.parseFloat(e.target.value) ||
                                              0,
                                          }
                                        : v
                                    ),
                                  }
                                : prev
                            )
                          }
                          placeholder="+₹ Price"
                          aria-label={`Variant ${idx + 1} additional price`}
                          className="h-9 sm:col-span-2 rounded-lg border border-[#1E2D47] bg-[#0D1729] px-2.5 text-xs tabular-nums text-white focus:border-[#00C6E8] focus:outline-none"
                        />
                        <input
                          type="number"
                          min="0"
                          step="1"
                          value={variant.stockQuantity}
                          onChange={(e) =>
                            setSingleState((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    variants: prev.variants.map((v, i) =>
                                      i === idx
                                        ? {
                                            ...v,
                                            stockQuantity: Math.max(
                                              0,
                                              Math.floor(
                                                Number.parseInt(
                                                  e.target.value,
                                                  10
                                                ) || 0
                                              )
                                            ),
                                          }
                                        : v
                                    ),
                                  }
                                : prev
                            )
                          }
                          placeholder="Stock"
                          aria-label={`Variant ${idx + 1} stock`}
                          className="h-9 sm:col-span-2 rounded-lg border border-[#1E2D47] bg-[#0D1729] px-2.5 text-xs tabular-nums text-white focus:border-[#00C6E8] focus:outline-none"
                        />
                        <div className="sm:col-span-1 flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              setSingleState((prev) =>
                                prev
                                  ? {
                                      ...prev,
                                      variants: prev.variants.filter(
                                        (_, i) => i !== idx
                                      ),
                                    }
                                  : prev
                              )
                            }
                            aria-label={`Remove variant ${idx + 1}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-rose-300 hover:bg-rose-950/50"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Product Attributes / Specifications */}
              <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-sm sm:text-base font-bold text-white">
                      Product Attributes ({singleState.specifications.length})
                    </h3>
                    <p className="text-xs text-[#94A3B8]">
                      Customer-visible specifications (Material, Dimensions, Warranty).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setSingleState((prev) =>
                        prev
                          ? {
                              ...prev,
                              specifications: [
                                ...prev.specifications,
                                { key: '', value: '' },
                              ],
                            }
                          : prev
                      )
                    }
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs font-semibold text-[#00C6E8] hover:border-[#00C6E8]/50"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add Attribute</span>
                  </button>
                </div>

                {singleState.specifications.length === 0 ? (
                  <p className="text-xs text-[#64748B]">
                    No attributes defined yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {singleState.specifications.map((spec, idx) => (
                      <div
                        key={idx}
                        className="flex flex-col gap-2 sm:flex-row sm:items-center"
                      >
                        <input
                          type="text"
                          value={spec.key}
                          onChange={(e) =>
                            setSingleState((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    specifications: prev.specifications.map(
                                      (s, i) =>
                                        i === idx
                                          ? { ...s, key: e.target.value }
                                          : s
                                    ),
                                  }
                                : prev
                            )
                          }
                          placeholder="Attribute (e.g., Material)"
                          className="h-9 flex-1 rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs text-white focus:border-[#00C6E8] focus:outline-none"
                        />
                        <input
                          type="text"
                          value={spec.value}
                          onChange={(e) =>
                            setSingleState((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    specifications: prev.specifications.map(
                                      (s, i) =>
                                        i === idx
                                          ? { ...s, value: e.target.value }
                                          : s
                                    ),
                                  }
                                : prev
                            )
                          }
                          placeholder="Value (e.g., Virgin PP)"
                          className="h-9 flex-1 rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs text-white focus:border-[#00C6E8] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setSingleState((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    specifications: prev.specifications.filter(
                                      (_, i) => i !== idx
                                    ),
                                  }
                                : prev
                            )
                          }
                          aria-label={`Remove attribute ${idx + 1}`}
                          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#1E2D47] bg-[#050B18] text-rose-300 hover:border-rose-500/40"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Private Merchant-Only Information */}
              <section className="rounded-2xl border border-amber-500/35 bg-[#101C32] p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#1E2D47] pb-3">
                  <div className="flex items-start gap-2.5">
                    <Lock
                      className="mt-0.5 h-4 w-4 shrink-0 text-amber-300"
                      aria-hidden="true"
                    />
                    <div>
                      <h3 className="font-display text-sm sm:text-base font-bold text-white">
                        Private Supplier, Purchase Cost & Internal Notes
                      </h3>
                      <p className="text-[11px] text-[#94A3B8]">
                        Strictly merchant-only. Hidden from customers and Public Store Preview.
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-lg border border-amber-400/35 bg-amber-950/35 px-2.5 py-1 text-[11px] font-semibold text-amber-200">
                    <EyeOff className="h-3 w-3" aria-hidden="true" />
                    <span>Private</span>
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#CBD5E1]">
                      Supplier Name
                    </label>
                    <input
                      type="text"
                      value={singleState.privateInfo.supplierName}
                      onChange={(e) =>
                        setSingleState((prev) =>
                          prev
                            ? {
                                ...prev,
                                privateInfo: {
                                  ...prev.privateInfo,
                                  supplierName: e.target.value,
                                },
                              }
                            : prev
                        )
                      }
                      placeholder="Wholesale distributor / vendor"
                      className="mt-1.5 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#CBD5E1]">
                      Manufacturer Name
                    </label>
                    <input
                      type="text"
                      value={singleState.privateInfo.manufacturerName}
                      onChange={(e) =>
                        setSingleState((prev) =>
                          prev
                            ? {
                                ...prev,
                                privateInfo: {
                                  ...prev.privateInfo,
                                  manufacturerName: e.target.value,
                                },
                              }
                            : prev
                        )
                      }
                      placeholder="Factory or manufacturer"
                      className="mt-1.5 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#CBD5E1]">
                      Brand / Private Label
                    </label>
                    <input
                      type="text"
                      value={singleState.privateInfo.brandName}
                      onChange={(e) =>
                        setSingleState((prev) =>
                          prev
                            ? {
                                ...prev,
                                privateInfo: {
                                  ...prev.privateInfo,
                                  brandName: e.target.value,
                                },
                              }
                            : prev
                        )
                      }
                      placeholder="Internal brand reference"
                      className="mt-1.5 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#CBD5E1]">
                      Internal Purchase Cost (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={singleState.privateInfo.internalPurchaseCost ?? ''}
                      onChange={(e) => {
                        const raw = e.target.value.trim();
                        const cost =
                          raw === '' ? null : Number.parseFloat(raw);
                        setSingleState((prev) =>
                          prev
                            ? {
                                ...prev,
                                privateInfo: {
                                  ...prev.privateInfo,
                                  internalPurchaseCost:
                                    cost !== null && Number.isFinite(cost)
                                      ? Math.max(0, cost)
                                      : null,
                                },
                              }
                            : prev
                        );
                      }}
                      placeholder="Your procurement cost"
                      className="mt-1.5 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-sm tabular-nums text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                    />
                    {marginPerUnit !== null && (
                      <p
                        className={`mt-1 text-[11px] font-semibold tabular-nums ${
                          marginPerUnit >= 0
                            ? 'text-emerald-400'
                            : 'text-rose-400'
                        }`}
                      >
                        Net Margin: {formatMoney(marginPerUnit, 'INR')} /{' '}
                        {singleState.unit}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#CBD5E1]">
                    Internal Notes
                  </label>
                  <textarea
                    rows={3}
                    value={singleState.privateInfo.internalNotes}
                    onChange={(e) =>
                      setSingleState((prev) =>
                        prev
                          ? {
                              ...prev,
                              privateInfo: {
                                ...prev.privateInfo,
                                internalNotes: e.target.value,
                              },
                            }
                          : prev
                      )
                    }
                    placeholder="Private reorder lead time, supplier terms, floor rack..."
                    className="mt-1.5 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] p-3 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                  />
                </div>
              </section>
            </div>
          )}

          {activeTab === 'more' && isBulkMode && (
            <div className="space-y-5">
              {/* Bulk Product Images */}
              <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-sm sm:text-base font-bold text-white">
                      Bulk Product Images
                    </h3>
                    <p className="text-xs text-[#94A3B8]">
                      Append new images or replace existing galleries across {items.length} items.
                    </p>
                  </div>
                  <select
                    value={bulkPatch.bulkImagesAction.mode}
                    onChange={(e) =>
                      setBulkPatch((prev) => ({
                        ...prev,
                        bulkImagesAction: {
                          ...prev.bulkImagesAction,
                          mode: e.target.value as 'none' | 'append' | 'replace',
                        },
                      }))
                    }
                    aria-label="Bulk images mode"
                    className="h-9 rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs font-semibold text-white focus:border-[#00C6E8] focus:outline-none"
                  >
                    <option value="none">Keep Existing Images</option>
                    <option value="append">Append Images</option>
                    <option value="replace">Replace All Images</option>
                  </select>
                </div>

                {bulkPatch.bulkImagesAction.mode !== 'none' && (
                  <ProductImageManager
                    images={bulkPatch.bulkImagesAction.images}
                    onChange={(nextImages: ProductImage[]) =>
                      setBulkPatch((prev) => ({
                        ...prev,
                        bulkImagesAction: {
                          ...prev.bulkImagesAction,
                          images: nextImages,
                        },
                      }))
                    }
                  />
                )}
              </section>

              {/* Bulk Add Variant & Attribute */}
              <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-4 sm:p-5 space-y-4">
                <h3 className="font-display text-sm sm:text-base font-bold text-white">
                  Bulk Variants & Attributes
                </h3>

                <div className="rounded-xl border border-[#1E2D47] bg-[#050B18] p-3.5 space-y-3">
                  <label className="flex items-center gap-2.5 text-xs font-semibold text-white cursor-pointer">
                    <input
                      type="checkbox"
                      checked={bulkPatch.bulkVariantToAdd.enabled}
                      onChange={(e) =>
                        setBulkPatch((prev) => ({
                          ...prev,
                          bulkVariantToAdd: {
                            ...prev.bulkVariantToAdd,
                            enabled: e.target.checked,
                          },
                        }))
                      }
                      className="h-4 w-4 rounded accent-[#00C6E8]"
                    />
                    <span>Add a common variant to {items.length} products</span>
                  </label>
                  {bulkPatch.bulkVariantToAdd.enabled && (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      <input
                        type="text"
                        value={bulkPatch.bulkVariantToAdd.variantName}
                        onChange={(e) =>
                          setBulkPatch((prev) => ({
                            ...prev,
                            bulkVariantToAdd: {
                              ...prev.bulkVariantToAdd,
                              variantName: e.target.value,
                            },
                          }))
                        }
                        placeholder="Variant name (e.g., Export Pack)"
                        className="h-9 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-xs text-white focus:border-[#00C6E8] focus:outline-none"
                      />
                      <input
                        type="number"
                        step="0.01"
                        value={bulkPatch.bulkVariantToAdd.additionalPrice}
                        onChange={(e) =>
                          setBulkPatch((prev) => ({
                            ...prev,
                            bulkVariantToAdd: {
                              ...prev.bulkVariantToAdd,
                              additionalPrice:
                                Number.parseFloat(e.target.value) || 0,
                            },
                          }))
                        }
                        placeholder="+₹ Extra price"
                        className="h-9 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-xs tabular-nums text-white focus:border-[#00C6E8] focus:outline-none"
                      />
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={bulkPatch.bulkVariantToAdd.stockQuantity}
                        onChange={(e) =>
                          setBulkPatch((prev) => ({
                            ...prev,
                            bulkVariantToAdd: {
                              ...prev.bulkVariantToAdd,
                              stockQuantity: Math.max(
                                0,
                                Math.floor(
                                  Number.parseInt(e.target.value, 10) || 0
                                )
                              ),
                            },
                          }))
                        }
                        placeholder="Variant stock"
                        className="h-9 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-xs tabular-nums text-white focus:border-[#00C6E8] focus:outline-none"
                      />
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-[#1E2D47] bg-[#050B18] p-3.5 space-y-3">
                  <label className="flex items-center gap-2.5 text-xs font-semibold text-white cursor-pointer">
                    <input
                      type="checkbox"
                      checked={bulkPatch.bulkSpecToAdd.enabled}
                      onChange={(e) =>
                        setBulkPatch((prev) => ({
                          ...prev,
                          bulkSpecToAdd: {
                            ...prev.bulkSpecToAdd,
                            enabled: e.target.checked,
                          },
                        }))
                      }
                      className="h-4 w-4 rounded accent-[#00C6E8]"
                    />
                    <span>Add / Update a product attribute across {items.length} products</span>
                  </label>
                  {bulkPatch.bulkSpecToAdd.enabled && (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        value={bulkPatch.bulkSpecToAdd.key}
                        onChange={(e) =>
                          setBulkPatch((prev) => ({
                            ...prev,
                            bulkSpecToAdd: {
                              ...prev.bulkSpecToAdd,
                              key: e.target.value,
                            },
                          }))
                        }
                        placeholder="Attribute Name (e.g., Material)"
                        className="h-9 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-xs text-white focus:border-[#00C6E8] focus:outline-none"
                      />
                      <input
                        type="text"
                        value={bulkPatch.bulkSpecToAdd.value}
                        onChange={(e) =>
                          setBulkPatch((prev) => ({
                            ...prev,
                            bulkSpecToAdd: {
                              ...prev.bulkSpecToAdd,
                              value: e.target.value,
                            },
                          }))
                        }
                        placeholder="Attribute Value (e.g., Food-Grade PP)"
                        className="h-9 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-xs text-white focus:border-[#00C6E8] focus:outline-none"
                      />
                    </div>
                  )}
                </div>
              </section>

              {/* Bulk Private Merchant Info */}
              <section className="rounded-2xl border border-amber-500/35 bg-[#101C32] p-4 sm:p-5 space-y-4">
                <div className="flex items-start justify-between gap-2 border-b border-[#1E2D47] pb-3">
                  <div className="flex items-start gap-2.5">
                    <Lock
                      className="mt-0.5 h-4 w-4 shrink-0 text-amber-300"
                      aria-hidden="true"
                    />
                    <div>
                      <h3 className="font-display text-sm sm:text-base font-bold text-white">
                        Bulk Private Supplier, Purchase Cost & Internal Notes
                      </h3>
                      <p className="text-[11px] text-[#94A3B8]">
                        Strictly hidden from customers and Public Storefront.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Supplier / Manufacturer / Brand */}
                <div className="rounded-xl border border-[#1E2D47] bg-[#050B18] p-3.5 space-y-3">
                  <label className="flex items-center gap-2.5 text-xs font-semibold text-white cursor-pointer">
                    <input
                      type="checkbox"
                      checked={bulkPatch.applyPrivateSupplier}
                      onChange={(e) =>
                        setBulkPatch((prev) => ({
                          ...prev,
                          applyPrivateSupplier: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 rounded accent-[#00C6E8]"
                    />
                    <span>Update Private Supplier / Manufacturer / Brand</span>
                  </label>
                  {bulkPatch.applyPrivateSupplier && (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      <input
                        type="text"
                        value={bulkPatch.supplierName}
                        onChange={(e) =>
                          setBulkPatch((prev) => ({
                            ...prev,
                            supplierName: e.target.value,
                          }))
                        }
                        placeholder="Supplier Name"
                        className="h-9 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-xs text-white focus:border-[#00C6E8] focus:outline-none"
                      />
                      <input
                        type="text"
                        value={bulkPatch.manufacturerName}
                        onChange={(e) =>
                          setBulkPatch((prev) => ({
                            ...prev,
                            manufacturerName: e.target.value,
                          }))
                        }
                        placeholder="Manufacturer Name"
                        className="h-9 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-xs text-white focus:border-[#00C6E8] focus:outline-none"
                      />
                      <input
                        type="text"
                        value={bulkPatch.brandName}
                        onChange={(e) =>
                          setBulkPatch((prev) => ({
                            ...prev,
                            brandName: e.target.value,
                          }))
                        }
                        placeholder="Brand Name"
                        className="h-9 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-xs text-white focus:border-[#00C6E8] focus:outline-none"
                      />
                    </div>
                  )}
                </div>

                {/* Purchase Cost */}
                <div className="rounded-xl border border-[#1E2D47] bg-[#050B18] p-3.5 space-y-2.5">
                  <label className="flex items-center gap-2.5 text-xs font-semibold text-white cursor-pointer">
                    <input
                      type="checkbox"
                      checked={bulkPatch.applyInternalPurchaseCost}
                      onChange={(e) =>
                        setBulkPatch((prev) => ({
                          ...prev,
                          applyInternalPurchaseCost: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 rounded accent-[#00C6E8]"
                    />
                    <span>Set Internal Purchase Cost (₹)</span>
                  </label>
                  {bulkPatch.applyInternalPurchaseCost && (
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={bulkCostInput}
                      onChange={(e) => {
                        const val = e.target.value;
                        setBulkCostInput(val);
                        const parsed =
                          val.trim() === '' ? null : Number.parseFloat(val);
                        setBulkPatch((prev) => ({
                          ...prev,
                          internalPurchaseCost:
                            parsed !== null && Number.isFinite(parsed)
                              ? Math.max(0, parsed)
                              : null,
                        }));
                      }}
                      placeholder="e.g., 145"
                      className="h-10 w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-sm tabular-nums text-white focus:border-[#00C6E8] focus:outline-none"
                    />
                  )}
                </div>

                {/* Internal Notes */}
                <div className="rounded-xl border border-[#1E2D47] bg-[#050B18] p-3.5 space-y-2.5">
                  <label className="flex items-center gap-2.5 text-xs font-semibold text-white cursor-pointer">
                    <input
                      type="checkbox"
                      checked={bulkPatch.applyInternalNotes}
                      onChange={(e) =>
                        setBulkPatch((prev) => ({
                          ...prev,
                          applyInternalNotes: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 rounded accent-[#00C6E8]"
                    />
                    <span>Update Internal Notes</span>
                  </label>
                  {bulkPatch.applyInternalNotes && (
                    <textarea
                      rows={3}
                      value={bulkPatch.internalNotes}
                      onChange={(e) =>
                        setBulkPatch((prev) => ({
                          ...prev,
                          internalNotes: e.target.value,
                        }))
                      }
                      placeholder="Merchant-only notes..."
                      className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] p-3 text-xs text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                    />
                  )}
                </div>
              </section>
            </div>
          )}
        </div>

        {/* Sticky Footer */}
        <footer className="shrink-0 flex flex-wrap items-center justify-between gap-3 border-t border-[#1E2D47] bg-[#091224] px-4 py-3.5 sm:px-6">
          <div className="text-xs text-[#94A3B8]">
            {isBulkMode ? (
              <span>
                <strong className="text-white">{bulkChangeSummary.length}</strong>{' '}
                bulk {bulkChangeSummary.length === 1 ? 'change' : 'changes'}{' '}
                staged for {items.length} items
              </span>
            ) : (
              singleState && (
                <span className="tabular-nums">
                  Final Price:{' '}
                  <strong className="text-[#00C6E8]">
                    {formatMoney(singleFinalSellingPrice, 'INR')}
                  </strong>
                  {formatDiscountBadgeLabel(singleState.discount) && (
                    <span className="ml-2 text-emerald-400">
                      ({formatDiscountBadgeLabel(singleState.discount)})
                    </span>
                  )}
                </span>
              )
            )}
          </div>

          <div className="flex items-center gap-2.5 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[42px] items-center rounded-xl border border-[#1E2D47] bg-[#101C32] px-4 text-xs sm:text-sm font-semibold text-white hover:border-[#00C6E8]/50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={isBulkMode ? handleInitiateBulkSave : handleSaveSingle}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-5 text-xs sm:text-sm font-semibold text-white shadow-[0_8px_22px_-8px_rgba(0,198,232,0.55)] hover:brightness-110"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>
                {isBulkMode
                  ? `Review & Apply (${items.length})`
                  : 'Save Product Changes'}
              </span>
            </button>
          </div>
        </footer>

        {/* Bulk Confirmation Overlay */}
        {isBulkMode && showBulkConfirm && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="bulk-edit-confirm-title"
            className="absolute inset-0 z-20 flex items-center justify-center bg-[#020612]/90 p-4 backdrop-blur-sm"
          >
            <div className="w-full max-w-lg rounded-2xl border border-[#1E2D47] bg-[#0D1729] p-5 sm:p-6 shadow-2xl space-y-4">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1261FF]/20 text-[#00C6E8]">
                  <Package className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h3
                    id="bulk-edit-confirm-title"
                    className="font-display text-base sm:text-lg font-bold text-white"
                  >
                    Confirm Bulk Update for {items.length} Items
                  </h3>
                  <p className="mt-0.5 text-xs text-[#94A3B8]">
                    Review the exact changes below. Untouched fields on individual products will not be altered.
                  </p>
                </div>
              </div>

              <ul className="max-h-56 space-y-1.5 overflow-y-auto rounded-xl border border-[#1E2D47] bg-[#050B18] p-3.5 text-xs text-[#CBD5E1]">
                {bulkChangeSummary.map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <Check
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#00C6E8]"
                      aria-hidden="true"
                    />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setShowBulkConfirm(false)}
                  className="inline-flex min-h-[40px] items-center rounded-xl border border-[#1E2D47] bg-[#101C32] px-4 text-xs font-semibold text-white hover:border-[#00C6E8]/50"
                >
                  Back to Editor
                </button>
                <button
                  type="button"
                  onClick={handleConfirmBulkSave}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-5 text-xs font-semibold text-white hover:brightness-110"
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>Confirm & Apply to {items.length} Items</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

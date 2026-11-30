import type {
  Product,
  ProductDiscount,
  ProductImage,
  ProductPrivateInformation,
  ProductSpecification,
  ProductStatus,
  ProductStockAvailabilityStatus,
  ProductSubcategory,
  ProductVariant,
} from '../types/portal';
import {
  createProductVariantId,
  normalizeProductImages,
  normalizeProductRecord,
} from './productStorage';

const SUBCATEGORIES_STORAGE_KEY = 'kivosell_product_subcategories_v1';

const DEFAULT_WHOLESALE_SUBCATEGORIES = [
  'Plastic Buckets',
  'Mugs & Tumblers',
  'Water Bottles',
  'Kitchen Storage',
  'Heavy Duty Drums',
  'Household Utility',
  'Crockery & Dining',
];

export function createSubcategoryId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `subcat-${crypto.randomUUID()}`;
  }
  return `subcat-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function loadProductSubcategories(
  products: Product[] = []
): ProductSubcategory[] {
  const fromProducts = new Set<string>();
  for (const p of products) {
    for (const s of p.subcategories ?? []) {
      const trimmed = s.trim();
      if (trimmed) fromProducts.add(trimmed);
    }
  }

  if (typeof window === 'undefined') {
    const base = Array.from(
      new Set([...DEFAULT_WHOLESALE_SUBCATEGORIES, ...fromProducts])
    );
    const now = new Date().toISOString();
    return base.map((name, idx) => ({
      id: `subcat-default-${idx + 1}`,
      name,
      createdAt: now,
    }));
  }

  try {
    const raw = window.localStorage.getItem(SUBCATEGORIES_STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const cleaned: ProductSubcategory[] = [];
        const seenLower = new Set<string>();
        for (const item of parsed) {
          if (
            item &&
            typeof item === 'object' &&
            typeof (item as ProductSubcategory).name === 'string'
          ) {
            const trimmed = (item as ProductSubcategory).name.trim();
            if (trimmed && !seenLower.has(trimmed.toLowerCase())) {
              seenLower.add(trimmed.toLowerCase());
              cleaned.push({
                id:
                  typeof (item as ProductSubcategory).id === 'string'
                    ? (item as ProductSubcategory).id
                    : createSubcategoryId(),
                name: trimmed,
                createdAt:
                  typeof (item as ProductSubcategory).createdAt === 'string'
                    ? (item as ProductSubcategory).createdAt
                    : new Date().toISOString(),
              });
            }
          }
        }
        // Merge any product-assigned subcategories that weren't in the list yet
        const now = new Date().toISOString();
        for (const pname of fromProducts) {
          if (!seenLower.has(pname.toLowerCase())) {
            seenLower.add(pname.toLowerCase());
            cleaned.push({
              id: createSubcategoryId(),
              name: pname,
              createdAt: now,
            });
          }
        }
        return cleaned;
      }
    }
  } catch {
    // Fall through to starter defaults
  }

  const now = new Date().toISOString();
  const initialNames = Array.from(
    new Set([...DEFAULT_WHOLESALE_SUBCATEGORIES, ...fromProducts])
  );
  const starter = initialNames.map((name, idx) => ({
    id: `subcat-default-${idx + 1}`,
    name,
    createdAt: now,
  }));
  saveProductSubcategories(starter);
  return starter;
}

export function saveProductSubcategories(
  subcategories: ProductSubcategory[]
): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      SUBCATEGORIES_STORAGE_KEY,
      JSON.stringify(subcategories)
    );
  } catch {
    // Ignore storage quota issues safely
  }
}

export function roundCurrency(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.round(value * 100) / 100);
}

export function calculateFinalSellingPrice(
  basePrice: number,
  discount?: ProductDiscount | null
): number {
  const safeBase = roundCurrency(Math.max(0, basePrice));
  if (!discount || discount.type === 'none' || discount.value <= 0) {
    return safeBase;
  }

  if (discount.type === 'percentage') {
    const pct = Math.min(100, Math.max(0, discount.value));
    return roundCurrency(safeBase * (1 - pct / 100));
  }

  if (discount.type === 'flat') {
    return roundCurrency(Math.max(0, safeBase - Math.max(0, discount.value)));
  }

  // Offer discount supports percentage (default) or flat reduction with an optional offer label
  const offerMode = discount.offerValueType === 'flat' ? 'flat' : 'percentage';
  if (offerMode === 'flat') {
    return roundCurrency(Math.max(0, safeBase - Math.max(0, discount.value)));
  }
  const pct = Math.min(100, Math.max(0, discount.value));
  return roundCurrency(safeBase * (1 - pct / 100));
}

export function formatDiscountBadgeLabel(
  discount?: ProductDiscount | null
): string | null {
  if (!discount || discount.type === 'none' || discount.value <= 0) {
    return null;
  }
  if (discount.type === 'percentage') {
    return `${roundCurrency(discount.value)}% OFF`;
  }
  if (discount.type === 'flat') {
    return `₹${roundCurrency(discount.value)} OFF`;
  }
  const suffix =
    discount.offerValueType === 'flat'
      ? `₹${roundCurrency(discount.value)} OFF`
      : `${roundCurrency(discount.value)}% OFF`;
  return discount.offerLabel?.trim()
    ? `${discount.offerLabel.trim()} · ${suffix}`
    : `Offer · ${suffix}`;
}

export type PriceAdjustmentMode =
  | 'inc-pct'
  | 'dec-pct'
  | 'inc-flat'
  | 'dec-flat';

export function applyPriceAdjustment(
  currentBasePrice: number,
  mode: PriceAdjustmentMode,
  amount: number
): number {
  const safePrice = Math.max(0, Number.isFinite(currentBasePrice) ? currentBasePrice : 0);
  const safeAmt = Math.max(0, Number.isFinite(amount) ? amount : 0);
  if (safeAmt === 0) return roundCurrency(safePrice);

  switch (mode) {
    case 'inc-pct':
      return roundCurrency(safePrice * (1 + safeAmt / 100));
    case 'dec-pct': {
      const clampedPct = Math.min(100, safeAmt);
      return roundCurrency(safePrice * (1 - clampedPct / 100));
    }
    case 'inc-flat':
      return roundCurrency(safePrice + safeAmt);
    case 'dec-flat':
      return roundCurrency(Math.max(0, safePrice - safeAmt));
  }
}

export const STOCK_AVAILABILITY_LABELS: Record<
  ProductStockAvailabilityStatus,
  string
> = {
  'in-stock': 'In Stock',
  'low-stock': 'Low Stock',
  'out-of-stock': 'Out of Stock',
  discontinued: 'Discontinued',
};

export function deriveStockAvailabilityStatus(
  stockQuantity: number,
  availableStock: number,
  lowStockAlert: number,
  currentStatus?: ProductStockAvailabilityStatus
): ProductStockAvailabilityStatus {
  if (currentStatus === 'discontinued') return 'discontinued';
  const effective = Math.min(Math.max(0, stockQuantity), Math.max(0, availableStock));
  if (effective <= 0) return 'out-of-stock';
  if (lowStockAlert > 0 && effective <= lowStockAlert) return 'low-stock';
  return 'in-stock';
}

export interface InventoryValidationInput {
  stockQuantity: number;
  availableStock: number;
  lowStockAlert: number;
  minimumOrderQuantity: number;
  maximumOrderQuantity: number | null;
}

export function validateInventoryInputs(
  input: InventoryValidationInput
): string[] {
  const errors: string[] = [];
  if (!Number.isFinite(input.stockQuantity) || input.stockQuantity < 0) {
    errors.push('Stock quantity must be 0 or greater.');
  }
  if (!Number.isFinite(input.availableStock) || input.availableStock < 0) {
    errors.push('Available stock must be 0 or greater.');
  }
  if (
    Number.isFinite(input.stockQuantity) &&
    Number.isFinite(input.availableStock) &&
    input.availableStock > input.stockQuantity
  ) {
    errors.push('Available stock cannot exceed total stock quantity.');
  }
  if (!Number.isFinite(input.lowStockAlert) || input.lowStockAlert < 0) {
    errors.push('Low stock alert threshold must be 0 or greater.');
  }
  if (
    !Number.isFinite(input.minimumOrderQuantity) ||
    input.minimumOrderQuantity < 1
  ) {
    errors.push('Minimum Order Quantity (MOQ) must be at least 1.');
  }
  if (input.maximumOrderQuantity !== null) {
    if (
      !Number.isFinite(input.maximumOrderQuantity) ||
      input.maximumOrderQuantity < 1
    ) {
      errors.push('Maximum Order Quantity must be at least 1 if specified.');
    } else if (input.maximumOrderQuantity < input.minimumOrderQuantity) {
      errors.push(
        'Maximum Order Quantity cannot be less than Minimum Order Quantity.'
      );
    }
  }
  return errors;
}

export interface SingleProductEditValues {
  name: string;
  basePrice: number;
  discount: ProductDiscount;
  mrp: number | null;
  weight: string;
  unit: string;
  description: string;
  subcategories: string[];
  status: ProductStatus;
  catalogueIds: string[];
  // Inventory
  sku: string;
  stockQuantity: number;
  availableStock: number;
  lowStockAlert: number;
  minimumOrderQuantity: number;
  maximumOrderQuantity: number | null;
  stockAvailabilityStatus: ProductStockAvailabilityStatus;
  // More
  images: ProductImage[];
  variants: ProductVariant[];
  specifications: ProductSpecification[];
  privateInfo: ProductPrivateInformation;
}

export function buildSingleProductEditResult(
  existing: Product,
  values: SingleProductEditValues,
  validCatalogueIds?: Set<string>
): Product {
  const now = new Date().toISOString();
  const safeBase = roundCurrency(Math.max(0, values.basePrice));
  const finalSelling = calculateFinalSellingPrice(safeBase, values.discount);
  const hasActiveDiscount =
    values.discount.type !== 'none' &&
    values.discount.value > 0 &&
    finalSelling < safeBase;

  const filteredCatalogueIds = validCatalogueIds
    ? values.catalogueIds.filter((cid) => validCatalogueIds.has(cid))
    : values.catalogueIds;

  const catalogueAssignments = filteredCatalogueIds.map((cid) => {
    const match = existing.catalogueAssignments.find(
      (a) => a.catalogueId === cid
    );
    return { catalogueId: cid, assignedAt: match?.assignedAt || now };
  });

  // Sync MRP upwards to basePrice when discount is active and MRP was unset/lower
  const resolvedMrp =
    values.mrp !== null && values.mrp > 0
      ? hasActiveDiscount
        ? Math.max(values.mrp, safeBase)
        : values.mrp
      : hasActiveDiscount
        ? safeBase
        : null;

  const normalized = normalizeProductRecord({
    ...existing,
    name: values.name.trim(),
    description: values.description.trim(),
    basePrice: safeBase,
    discount: {
      ...values.discount,
      value: roundCurrency(Math.max(0, values.discount.value)),
      offerLabel: values.discount.offerLabel?.trim() || '',
    },
    sellingPrice: finalSelling,
    mrp: resolvedMrp,
    weight: values.weight.trim(),
    unit: values.unit.trim() || 'Piece',
    subcategories: Array.from(
      new Set(values.subcategories.map((s) => s.trim()).filter(Boolean))
    ),
    status: values.status,
    sku: values.sku.trim(),
    stockQuantity: Math.max(0, Math.floor(values.stockQuantity)),
    availableStock: Math.max(0, Math.floor(values.availableStock)),
    lowStockAlert: Math.max(0, Math.floor(values.lowStockAlert)),
    minimumOrderQuantity: Math.max(1, Math.floor(values.minimumOrderQuantity)),
    maximumOrderQuantity:
      values.maximumOrderQuantity !== null
        ? Math.max(
            Math.max(1, Math.floor(values.minimumOrderQuantity)),
            Math.floor(values.maximumOrderQuantity)
          )
        : null,
    stockAvailabilityStatus: values.stockAvailabilityStatus,
    images: normalizeProductImages(values.images),
    catalogueIds: filteredCatalogueIds,
    catalogueAssignments,
    variants: values.variants,
    specifications: values.specifications,
    privateInfo: {
      manufacturerName: values.privateInfo.manufacturerName.trim(),
      brandName: values.privateInfo.brandName.trim(),
      supplierName: values.privateInfo.supplierName.trim(),
      internalPurchaseCost:
        values.privateInfo.internalPurchaseCost !== null
          ? roundCurrency(Math.max(0, values.privateInfo.internalPurchaseCost))
          : null,
      internalNotes: values.privateInfo.internalNotes.trim(),
    },
    updatedAt: now,
  });

  return normalized ?? existing;
}

export interface BulkProductEditPatch {
  // Basic Info opt-ins
  pricingAction:
    | { mode: 'none' }
    | { mode: 'set-fixed'; price: number }
    | { mode: 'adjust'; adjustMode: PriceAdjustmentMode; amount: number };
  discountAction:
    | { mode: 'none' }
    | { mode: 'apply'; discount: ProductDiscount }
    | { mode: 'remove' };
  applyWeight: boolean;
  weight: string;
  applyDescription: boolean;
  description: string;
  subcategoryAction: {
    mode: 'none' | 'add' | 'replace' | 'remove';
    subcategories: string[];
  };
  applyStatus: boolean;
  status: ProductStatus;

  // Inventory opt-ins
  applyStockQuantity: boolean;
  stockQuantity: number;
  applyAvailableStock: boolean;
  availableStock: number;
  applyLowStockAlert: boolean;
  lowStockAlert: number;
  applyMinimumOrderQuantity: boolean;
  minimumOrderQuantity: number;
  applyMaximumOrderQuantity: boolean;
  maximumOrderQuantity: number | null;
  applyStockAvailabilityStatus: boolean;
  stockAvailabilityStatus: ProductStockAvailabilityStatus;

  // More opt-ins
  bulkImagesAction: {
    mode: 'none' | 'append' | 'replace';
    images: ProductImage[];
  };
  bulkVariantToAdd: {
    enabled: boolean;
    variantName: string;
    additionalPrice: number;
    stockQuantity: number;
  };
  bulkSpecToAdd: {
    enabled: boolean;
    key: string;
    value: string;
  };
  applyPrivateSupplier: boolean;
  manufacturerName: string;
  brandName: string;
  supplierName: string;
  applyInternalPurchaseCost: boolean;
  internalPurchaseCost: number | null;
  applyInternalNotes: boolean;
  internalNotes: string;
}

export function createEmptyBulkPatch(): BulkProductEditPatch {
  return {
    pricingAction: { mode: 'none' },
    discountAction: { mode: 'none' },
    applyWeight: false,
    weight: '',
    applyDescription: false,
    description: '',
    subcategoryAction: { mode: 'none', subcategories: [] },
    applyStatus: false,
    status: 'active',
    applyStockQuantity: false,
    stockQuantity: 0,
    applyAvailableStock: false,
    availableStock: 0,
    applyLowStockAlert: false,
    lowStockAlert: 10,
    applyMinimumOrderQuantity: false,
    minimumOrderQuantity: 1,
    applyMaximumOrderQuantity: false,
    maximumOrderQuantity: null,
    applyStockAvailabilityStatus: false,
    stockAvailabilityStatus: 'in-stock',
    bulkImagesAction: { mode: 'none', images: [] },
    bulkVariantToAdd: {
      enabled: false,
      variantName: '',
      additionalPrice: 0,
      stockQuantity: 0,
    },
    bulkSpecToAdd: { enabled: false, key: '', value: '' },
    applyPrivateSupplier: false,
    manufacturerName: '',
    brandName: '',
    supplierName: '',
    applyInternalPurchaseCost: false,
    internalPurchaseCost: null,
    applyInternalNotes: false,
    internalNotes: '',
  };
}

export function summarizeBulkEditChanges(patch: BulkProductEditPatch): string[] {
  const summary: string[] = [];
  if (patch.pricingAction.mode === 'set-fixed') {
    summary.push(`Set Base Price to ₹${roundCurrency(patch.pricingAction.price)}`);
  } else if (patch.pricingAction.mode === 'adjust') {
    const { adjustMode, amount } = patch.pricingAction;
    const labels: Record<PriceAdjustmentMode, string> = {
      'inc-pct': `Increase price by ${amount}%`,
      'dec-pct': `Decrease price by ${amount}%`,
      'inc-flat': `Increase price by ₹${amount}`,
      'dec-flat': `Decrease price by ₹${amount}`,
    };
    summary.push(labels[adjustMode]);
  }
  if (patch.discountAction.mode === 'apply') {
    const label = formatDiscountBadgeLabel(patch.discountAction.discount);
    summary.push(`Apply discount (${label || 'Custom'})`);
  } else if (patch.discountAction.mode === 'remove') {
    summary.push('Remove discounts and restore base price');
  }
  if (patch.applyWeight) {
    summary.push(`Set weight to "${patch.weight.trim() || 'Empty'}"`);
  }
  if (patch.applyDescription) {
    summary.push('Update product description');
  }
  if (
    patch.subcategoryAction.mode !== 'none' &&
    patch.subcategoryAction.subcategories.length > 0
  ) {
    const verb =
      patch.subcategoryAction.mode === 'add'
        ? 'Add'
        : patch.subcategoryAction.mode === 'replace'
          ? 'Replace with'
          : 'Remove';
    summary.push(
      `${verb} subcategories: ${patch.subcategoryAction.subcategories.join(', ')}`
    );
  }
  if (patch.applyStatus) {
    summary.push(
      `Set product status to ${patch.status === 'active' ? 'Active' : 'Draft'}`
    );
  }
  if (patch.applyStockQuantity) {
    summary.push(`Set stock quantity to ${Math.max(0, Math.floor(patch.stockQuantity))}`);
  }
  if (patch.applyAvailableStock) {
    summary.push(`Set available stock to ${Math.max(0, Math.floor(patch.availableStock))}`);
  }
  if (patch.applyLowStockAlert) {
    summary.push(`Set low stock alert threshold to ${Math.max(0, Math.floor(patch.lowStockAlert))}`);
  }
  if (patch.applyMinimumOrderQuantity) {
    summary.push(`Set Minimum Order Qty (MOQ) to ${Math.max(1, Math.floor(patch.minimumOrderQuantity))}`);
  }
  if (patch.applyMaximumOrderQuantity) {
    summary.push(
      patch.maximumOrderQuantity !== null
        ? `Set Maximum Order Qty to ${patch.maximumOrderQuantity}`
        : 'Remove Maximum Order Qty limit'
    );
  }
  if (patch.applyStockAvailabilityStatus) {
    summary.push(
      `Set stock availability status to ${STOCK_AVAILABILITY_LABELS[patch.stockAvailabilityStatus]}`
    );
  }
  if (patch.bulkImagesAction.mode !== 'none' && patch.bulkImagesAction.images.length > 0) {
    summary.push(
      `${patch.bulkImagesAction.mode === 'append' ? 'Append' : 'Replace with'} ${patch.bulkImagesAction.images.length} product image(s)`
    );
  }
  if (patch.bulkVariantToAdd.enabled && patch.bulkVariantToAdd.variantName.trim()) {
    summary.push(`Add variant "${patch.bulkVariantToAdd.variantName.trim()}"`);
  }
  if (
    patch.bulkSpecToAdd.enabled &&
    patch.bulkSpecToAdd.key.trim() &&
    patch.bulkSpecToAdd.value.trim()
  ) {
    summary.push(
      `Add attribute "${patch.bulkSpecToAdd.key.trim()}: ${patch.bulkSpecToAdd.value.trim()}"`
    );
  }
  if (patch.applyPrivateSupplier) {
    summary.push('Update private supplier / manufacturer / brand info');
  }
  if (patch.applyInternalPurchaseCost) {
    summary.push(
      patch.internalPurchaseCost !== null
        ? `Set internal purchase cost to ₹${roundCurrency(patch.internalPurchaseCost)}`
        : 'Clear internal purchase cost'
    );
  }
  if (patch.applyInternalNotes) {
    summary.push('Update internal merchant notes');
  }
  return summary;
}

export function buildBulkProductEditResults(
  targets: Product[],
  patch: BulkProductEditPatch
): Product[] {
  const now = new Date().toISOString();

  return targets.map((existing) => {
    const existingBase =
      typeof existing.basePrice === 'number' && existing.basePrice >= 0
        ? existing.basePrice
        : existing.sellingPrice;

    let nextBasePrice = existingBase;
    if (patch.pricingAction.mode === 'set-fixed') {
      nextBasePrice = roundCurrency(Math.max(0, patch.pricingAction.price));
    } else if (patch.pricingAction.mode === 'adjust') {
      nextBasePrice = applyPriceAdjustment(
        existingBase,
        patch.pricingAction.adjustMode,
        patch.pricingAction.amount
      );
    }

    let nextDiscount: ProductDiscount = existing.discount ?? {
      type: 'none',
      value: 0,
      offerLabel: '',
    };
    if (patch.discountAction.mode === 'apply') {
      nextDiscount = {
        ...patch.discountAction.discount,
        value: roundCurrency(Math.max(0, patch.discountAction.discount.value)),
        offerLabel: patch.discountAction.discount.offerLabel?.trim() || '',
      };
    } else if (patch.discountAction.mode === 'remove') {
      nextDiscount = { type: 'none', value: 0, offerLabel: '' };
    }

    const nextSellingPrice = calculateFinalSellingPrice(
      nextBasePrice,
      nextDiscount
    );
    const hasDiscount =
      nextDiscount.type !== 'none' &&
      nextDiscount.value > 0 &&
      nextSellingPrice < nextBasePrice;
    const nextMrp =
      patch.discountAction.mode === 'remove'
        ? existing.mrp && existing.mrp > nextBasePrice
          ? existing.mrp
          : null
        : hasDiscount
          ? Math.max(existing.mrp ?? 0, nextBasePrice)
          : existing.mrp;

    let nextSubcategories = [...(existing.subcategories ?? [])];
    if (
      patch.subcategoryAction.mode === 'add' &&
      patch.subcategoryAction.subcategories.length > 0
    ) {
      nextSubcategories = Array.from(
        new Set([...nextSubcategories, ...patch.subcategoryAction.subcategories])
      );
    } else if (patch.subcategoryAction.mode === 'replace') {
      nextSubcategories = Array.from(
        new Set(patch.subcategoryAction.subcategories)
      );
    } else if (
      patch.subcategoryAction.mode === 'remove' &&
      patch.subcategoryAction.subcategories.length > 0
    ) {
      const removeSet = new Set(
        patch.subcategoryAction.subcategories.map((s) => s.toLowerCase())
      );
      nextSubcategories = nextSubcategories.filter(
        (s) => !removeSet.has(s.toLowerCase())
      );
    }

    const nextStockQty = patch.applyStockQuantity
      ? Math.max(0, Math.floor(patch.stockQuantity))
      : existing.stockQuantity;
    const nextAvailableStock = patch.applyAvailableStock
      ? Math.min(nextStockQty, Math.max(0, Math.floor(patch.availableStock)))
      : Math.min(nextStockQty, existing.availableStock ?? existing.stockQuantity);
    const nextLowStockAlert = patch.applyLowStockAlert
      ? Math.max(0, Math.floor(patch.lowStockAlert))
      : (existing.lowStockAlert ?? 10);
    const nextMoq = patch.applyMinimumOrderQuantity
      ? Math.max(1, Math.floor(patch.minimumOrderQuantity))
      : existing.minimumOrderQuantity;
    const nextMaxOq = patch.applyMaximumOrderQuantity
      ? patch.maximumOrderQuantity !== null
        ? Math.max(nextMoq, Math.floor(patch.maximumOrderQuantity))
        : null
      : existing.maximumOrderQuantity !== undefined &&
          existing.maximumOrderQuantity !== null
        ? Math.max(nextMoq, existing.maximumOrderQuantity)
        : null;

    const nextAvailabilityStatus = patch.applyStockAvailabilityStatus
      ? patch.stockAvailabilityStatus
      : deriveStockAvailabilityStatus(
          nextStockQty,
          nextAvailableStock,
          nextLowStockAlert,
          existing.stockAvailabilityStatus === 'discontinued'
            ? 'discontinued'
            : undefined
        );

    let nextImages = existing.images;
    if (
      patch.bulkImagesAction.mode === 'append' &&
      patch.bulkImagesAction.images.length > 0
    ) {
      nextImages = normalizeProductImages([
        ...existing.images,
        ...patch.bulkImagesAction.images.map((img) => ({
          ...img,
          isPrimary: existing.images.length === 0 && img.isPrimary,
        })),
      ]);
    } else if (
      patch.bulkImagesAction.mode === 'replace' &&
      patch.bulkImagesAction.images.length > 0
    ) {
      nextImages = normalizeProductImages(
        patch.bulkImagesAction.images.map((img) => ({ ...img }))
      );
    }

    let nextVariants = [...existing.variants];
    if (
      patch.bulkVariantToAdd.enabled &&
      patch.bulkVariantToAdd.variantName.trim()
    ) {
      const vName = patch.bulkVariantToAdd.variantName.trim();
      const existsAlready = nextVariants.some(
        (v) => v.name.toLowerCase() === vName.toLowerCase()
      );
      if (!existsAlready) {
        nextVariants.push({
          id: createProductVariantId(),
          name: vName,
          sku: existing.sku ? `${existing.sku}-${nextVariants.length + 1}` : '',
          additionalPrice: patch.bulkVariantToAdd.additionalPrice,
          stockQuantity: Math.max(
            0,
            Math.floor(patch.bulkVariantToAdd.stockQuantity)
          ),
          isAvailable: true,
        });
      }
    }

    let nextSpecifications = [...existing.specifications];
    if (
      patch.bulkSpecToAdd.enabled &&
      patch.bulkSpecToAdd.key.trim() &&
      patch.bulkSpecToAdd.value.trim()
    ) {
      const key = patch.bulkSpecToAdd.key.trim();
      const val = patch.bulkSpecToAdd.value.trim();
      const idx = nextSpecifications.findIndex(
        (s) => s.key.toLowerCase() === key.toLowerCase()
      );
      if (idx >= 0) {
        nextSpecifications[idx] = { key, value: val };
      } else {
        nextSpecifications.push({ key, value: val });
      }
    }

    const nextPrivateInfo: ProductPrivateInformation = {
      manufacturerName: patch.applyPrivateSupplier
        ? patch.manufacturerName.trim()
        : existing.privateInfo.manufacturerName,
      brandName: patch.applyPrivateSupplier
        ? patch.brandName.trim()
        : existing.privateInfo.brandName,
      supplierName: patch.applyPrivateSupplier
        ? patch.supplierName.trim()
        : existing.privateInfo.supplierName,
      internalPurchaseCost: patch.applyInternalPurchaseCost
        ? patch.internalPurchaseCost !== null
          ? roundCurrency(Math.max(0, patch.internalPurchaseCost))
          : null
        : existing.privateInfo.internalPurchaseCost,
      internalNotes: patch.applyInternalNotes
        ? patch.internalNotes.trim()
        : existing.privateInfo.internalNotes,
    };

    const updated = normalizeProductRecord({
      ...existing,
      basePrice: nextBasePrice,
      discount: nextDiscount,
      sellingPrice: nextSellingPrice,
      mrp: nextMrp,
      weight: patch.applyWeight ? patch.weight.trim() : existing.weight,
      description: patch.applyDescription
        ? patch.description.trim()
        : existing.description,
      subcategories: nextSubcategories,
      status: patch.applyStatus ? patch.status : existing.status,
      stockQuantity: nextStockQty,
      availableStock: nextAvailableStock,
      lowStockAlert: nextLowStockAlert,
      minimumOrderQuantity: nextMoq,
      maximumOrderQuantity: nextMaxOq,
      stockAvailabilityStatus: nextAvailabilityStatus,
      images: nextImages,
      variants: nextVariants,
      specifications: nextSpecifications,
      privateInfo: nextPrivateInfo,
      updatedAt: now,
    });

    return updated ?? existing;
  });
}

import type { ProductFormPayload } from '../components/portal/products/ProductFormView';
import type {
  GlobalImportFieldSelection,
  GlobalProductImportRecord,
  GlobalProductImportStoreState,
  GlobalProductItem,
} from '../types/globalProduct';
import type {
  Catalogue,
  Product,
  ProductImage,
  ProductStatus,
} from '../types/portal';
import { sanitizeStoreSlug } from './storeBuilderStorage';

const GLOBAL_PRODUCT_IMPORTS_PREFIX = 'kivosell_portal_global_imports_v1';

export const DEFAULT_GLOBAL_IMPORT_FIELDS: GlobalImportFieldSelection = {
  includeDescription: true,
  includeSpecifications: true,
  includeAttributes: true,
  includeSellingPrice: true,
  includeUnitAndMoq: true,
  includeImages: true,
};

function getGlobalImportsStorageKey(merchantBusinessId: string): string {
  return `${GLOBAL_PRODUCT_IMPORTS_PREFIX}:${sanitizeStoreSlug(merchantBusinessId || 'default-merchant')}`;
}

export function loadGlobalProductImportState(
  merchantBusinessId: string
): GlobalProductImportStoreState {
  const fallback: GlobalProductImportStoreState = {
    merchantBusinessId,
    importedRecords: [],
    updatedAt: new Date().toISOString(),
  };
  if (typeof window === 'undefined') return fallback;

  try {
    const raw = window.localStorage.getItem(
      getGlobalImportsStorageKey(merchantBusinessId)
    );
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<GlobalProductImportStoreState>;
    if (!parsed || typeof parsed !== 'object') return fallback;

    const importedRecords = Array.isArray(parsed.importedRecords)
      ? parsed.importedRecords.filter(
          (r): r is GlobalProductImportRecord =>
            Boolean(
              r &&
                typeof r.globalProductId === 'string' &&
                typeof r.merchantProductId === 'string' &&
                typeof r.productName === 'string'
            )
        )
      : [];

    return {
      merchantBusinessId,
      importedRecords,
      updatedAt:
        typeof parsed.updatedAt === 'string'
          ? parsed.updatedAt
          : fallback.updatedAt,
    };
  } catch {
    return fallback;
  }
}

export function saveGlobalProductImportState(
  merchantBusinessId: string,
  state: GlobalProductImportStoreState
): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      getGlobalImportsStorageKey(merchantBusinessId),
      JSON.stringify({
        ...state,
        merchantBusinessId,
        updatedAt: new Date().toISOString(),
      })
    );
  } catch {
    // Graceful no-op on storage quota
  }
}

/**
 * Reconciles persisted import records against current merchant Products so
 * deleted merchant products no longer falsely block re-importing.
 */
export function getActiveImportedRecords(
  records: GlobalProductImportRecord[],
  products: Product[]
): GlobalProductImportRecord[] {
  const liveProductIds = new Set(products.map((p) => p.id));
  return records.filter((rec) => liveProductIds.has(rec.merchantProductId));
}

export function findExistingGlobalImport(
  globalProductId: string,
  records: GlobalProductImportRecord[],
  products: Product[]
): GlobalProductImportRecord | null {
  const active = getActiveImportedRecords(records, products);
  return active.find((r) => r.globalProductId === globalProductId) ?? null;
}

export function buildImportedProductPayload(params: {
  template: GlobalProductItem;
  productName: string;
  description: string;
  sellingPrice: number;
  sku: string;
  destinationCatalogueId: string;
  selectedImages: ProductImage[];
  fieldSelection: GlobalImportFieldSelection;
  status?: ProductStatus;
}): ProductFormPayload {
  const {
    template,
    productName,
    description,
    sellingPrice,
    sku,
    destinationCatalogueId,
    selectedImages,
    fieldSelection,
    status = 'active',
  } = params;

  const specifications = [
    ...(fieldSelection.includeSpecifications
      ? template.specifications.map((s) => ({ ...s }))
      : []),
    ...(fieldSelection.includeAttributes
      ? template.attributes.map((a) => ({ key: a.name, value: a.value }))
      : []),
  ];

  return {
    name: productName.trim() || template.name,
    description: fieldSelection.includeDescription ? description.trim() : '',
    sellingPrice: fieldSelection.includeSellingPrice
      ? Math.max(0, Number.isFinite(sellingPrice) ? sellingPrice : 0)
      : 0,
    mrp:
      fieldSelection.includeSellingPrice && template.suggestedMrp
        ? template.suggestedMrp
        : null,
    sku: sku.trim() || template.skuCode,
    unit: fieldSelection.includeUnitAndMoq ? template.unit : 'Piece',
    stockQuantity: template.defaultStockQuantity,
    minimumOrderQuantity: fieldSelection.includeUnitAndMoq
      ? template.minimumOrderQuantity
      : 1,
    status,
    images: fieldSelection.includeImages ? selectedImages : [],
    catalogueIds: destinationCatalogueId ? [destinationCatalogueId] : [],
    variants: [],
    specifications,
    // Privacy Rule: Never inject fake manufacturer, supplier phone, or private cost details
    privateInfo: {
      manufacturerName: '',
      brandName: '',
      supplierName: '',
      internalPurchaseCost: null,
      internalNotes: `Imported from Global Product Data demo template (${template.skuCode}).`,
    },
  };
}

export function createImportRecordEntry(params: {
  template: GlobalProductItem;
  createdProduct: Product;
  destinationCatalogue?: Catalogue | null;
}): GlobalProductImportRecord {
  const primaryImageUrl =
    params.createdProduct.images.find((i) => i.isPrimary)?.url ||
    params.createdProduct.images[0]?.url ||
    '';

  return {
    id: `gimp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    globalProductId: params.template.id,
    merchantProductId: params.createdProduct.id,
    productName: params.createdProduct.name,
    sku: params.createdProduct.sku,
    category: params.template.category,
    imageUrl: primaryImageUrl,
    destinationCatalogueId: params.destinationCatalogue?.id || '',
    destinationCatalogueName:
      params.destinationCatalogue?.name || 'Unassigned Catalogue',
    importedAt: new Date().toISOString(),
  };
}

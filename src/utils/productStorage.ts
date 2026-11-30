import type {
  Catalogue,
  Product,
  ProductCatalogueAssignment,
  ProductDiscount,
  ProductImage,
  ProductPrivateInformation,
  ProductSpecification,
  ProductStatus,
  ProductStockAvailabilityStatus,
  ProductVariant,
  PublicProductPreviewData,
} from '../types/portal';

const PRODUCTS_STORAGE_KEY = 'kivosell_products_v1';
const PRODUCTS_IDB_NAME = 'kivosell_merchant_db_v1';
const PRODUCTS_IDB_STORE = 'products';
const PRODUCTS_IDB_RECORD_KEY = 'merchant_products_list';

export function createProductId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `prod-${crypto.randomUUID()}`;
  }
  return `prod-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createProductImageId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `pimg-${crypto.randomUUID()}`;
  }
  return `pimg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createProductVariantId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `pvar-${crypto.randomUUID()}`;
  }
  return `pvar-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function isSafeProductImageUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('data:image/')) return true;
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getPrimaryProductImage(product: Product): ProductImage | null {
  if (!product.images || product.images.length === 0) return null;
  const primary = product.images.find((img) => img.isPrimary);
  if (primary) return primary;
  return [...product.images].sort((a, b) => a.order - b.order)[0] ?? null;
}

export function normalizeProductImages(images: ProductImage[]): ProductImage[] {
  const safe = images
    .filter((img) => img && typeof img.url === 'string' && isSafeProductImageUrl(img.url))
    .map((img, idx) => ({
      ...img,
      order: idx,
    }));
  if (safe.length === 0) return [];
  const hasPrimary = safe.some((img) => img.isPrimary);
  return safe.map((img, idx) => ({
    ...img,
    isPrimary: hasPrimary ? img.isPrimary : idx === 0,
  }));
}

function normalizeDiscount(raw: unknown): ProductDiscount {
  if (!raw || typeof raw !== 'object') {
    return { type: 'none', value: 0, offerLabel: '' };
  }
  const d = raw as Partial<ProductDiscount>;
  const type =
    d.type === 'percentage' || d.type === 'flat' || d.type === 'offer'
      ? d.type
      : 'none';
  const rawVal =
    typeof d.value === 'number' && Number.isFinite(d.value) ? Math.max(0, d.value) : 0;
  const offerValueType = d.offerValueType === 'flat' ? 'flat' : 'percentage';
  const clampedVal =
    type === 'percentage' || (type === 'offer' && offerValueType === 'percentage')
      ? Math.min(100, rawVal)
      : rawVal;
  return {
    type,
    value: clampedVal,
    offerValueType: type === 'offer' ? offerValueType : undefined,
    offerLabel: typeof d.offerLabel === 'string' ? d.offerLabel.trim() : '',
  };
}

function normalizeAvailabilityStatus(
  raw: unknown,
  stockQuantity: number,
  availableStock: number,
  lowStockAlert: number
): ProductStockAvailabilityStatus {
  if (
    raw === 'in-stock' ||
    raw === 'low-stock' ||
    raw === 'out-of-stock' ||
    raw === 'discontinued'
  ) {
    return raw;
  }
  const effectiveStock = Math.min(stockQuantity, availableStock);
  if (effectiveStock <= 0) return 'out-of-stock';
  if (lowStockAlert > 0 && effectiveStock <= lowStockAlert) return 'low-stock';
  return 'in-stock';
}

export function normalizeProductRecord(raw: unknown): Product | null {
  if (!raw || typeof raw !== 'object') return null;
  const p = raw as Partial<Product>;
  if (typeof p.id !== 'string' || !p.id.trim() || typeof p.name !== 'string') {
    return null;
  }

  const sellingPrice =
    typeof p.sellingPrice === 'number' && Number.isFinite(p.sellingPrice)
      ? Math.max(0, p.sellingPrice)
      : 0;
  const mrp =
    typeof p.mrp === 'number' && Number.isFinite(p.mrp) ? Math.max(0, p.mrp) : null;
  const basePrice =
    typeof p.basePrice === 'number' && Number.isFinite(p.basePrice)
      ? Math.max(0, p.basePrice)
      : sellingPrice;
  const discount = normalizeDiscount(p.discount);

  const stockQuantity =
    typeof p.stockQuantity === 'number' && Number.isFinite(p.stockQuantity)
      ? Math.max(0, Math.floor(p.stockQuantity))
      : 0;
  const availableStock =
    typeof p.availableStock === 'number' && Number.isFinite(p.availableStock)
      ? Math.max(0, Math.floor(p.availableStock))
      : stockQuantity;
  const lowStockAlert =
    typeof p.lowStockAlert === 'number' && Number.isFinite(p.lowStockAlert)
      ? Math.max(0, Math.floor(p.lowStockAlert))
      : 10;
  const minimumOrderQuantity =
    typeof p.minimumOrderQuantity === 'number' &&
    Number.isFinite(p.minimumOrderQuantity)
      ? Math.max(1, Math.floor(p.minimumOrderQuantity))
      : 1;
  const maximumOrderQuantity =
    typeof p.maximumOrderQuantity === 'number' &&
    Number.isFinite(p.maximumOrderQuantity)
      ? Math.max(minimumOrderQuantity, Math.floor(p.maximumOrderQuantity))
      : null;
  const status: ProductStatus = p.status === 'draft' ? 'draft' : 'active';
  const stockAvailabilityStatus = normalizeAvailabilityStatus(
    p.stockAvailabilityStatus,
    stockQuantity,
    availableStock,
    lowStockAlert
  );

  const subcategories = Array.isArray(p.subcategories)
    ? Array.from(
        new Set(
          p.subcategories
            .filter((s): s is string => typeof s === 'string')
            .map((s) => s.trim())
            .filter((s) => s.length > 0)
        )
      )
    : [];

  const images = normalizeProductImages(Array.isArray(p.images) ? p.images : []);

  const catalogueIds = Array.isArray(p.catalogueIds)
    ? Array.from(
        new Set(
          p.catalogueIds.filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
        )
      )
    : [];

  const nowIso = new Date().toISOString();
  const catalogueAssignments: ProductCatalogueAssignment[] = Array.isArray(
    p.catalogueAssignments
  )
    ? catalogueIds.map((cid) => {
        const match = p.catalogueAssignments?.find((a) => a.catalogueId === cid);
        return {
          catalogueId: cid,
          assignedAt: match?.assignedAt || nowIso,
        };
      })
    : catalogueIds.map((cid) => ({ catalogueId: cid, assignedAt: nowIso }));

  const variants: ProductVariant[] = Array.isArray(p.variants)
    ? p.variants
        .filter(
          (v): v is ProductVariant =>
            Boolean(v && typeof v.id === 'string' && typeof v.name === 'string')
        )
        .map((v) => ({
          id: v.id,
          name: v.name.trim(),
          sku: typeof v.sku === 'string' ? v.sku.trim() : '',
          additionalPrice:
            typeof v.additionalPrice === 'number' && Number.isFinite(v.additionalPrice)
              ? v.additionalPrice
              : 0,
          stockQuantity:
            typeof v.stockQuantity === 'number' && Number.isFinite(v.stockQuantity)
              ? Math.max(0, Math.floor(v.stockQuantity))
              : 0,
          isAvailable: v.isAvailable !== false,
        }))
    : [];

  const specifications: ProductSpecification[] = Array.isArray(p.specifications)
    ? p.specifications
        .filter(
          (s): s is ProductSpecification =>
            Boolean(s && typeof s.key === 'string' && typeof s.value === 'string')
        )
        .map((s) => ({ key: s.key.trim(), value: s.value.trim() }))
        .filter((s) => s.key.length > 0 && s.value.length > 0)
    : [];

  const priv = (p.privateInfo ?? {}) as Partial<ProductPrivateInformation>;
  const privateInfo: ProductPrivateInformation = {
    manufacturerName:
      typeof priv.manufacturerName === 'string' ? priv.manufacturerName : '',
    brandName: typeof priv.brandName === 'string' ? priv.brandName : '',
    supplierName:
      typeof priv.supplierName === 'string' ? priv.supplierName : '',
    internalPurchaseCost:
      typeof priv.internalPurchaseCost === 'number' &&
      Number.isFinite(priv.internalPurchaseCost)
        ? Math.max(0, priv.internalPurchaseCost)
        : null,
    internalNotes:
      typeof priv.internalNotes === 'string' ? priv.internalNotes : '',
  };

  return {
    id: p.id,
    name: p.name.trim(),
    description: typeof p.description === 'string' ? p.description : '',
    basePrice,
    discount,
    sellingPrice,
    mrp,
    sku: typeof p.sku === 'string' ? p.sku.trim() : '',
    unit: typeof p.unit === 'string' && p.unit.trim() ? p.unit.trim() : 'Piece',
    weight: typeof p.weight === 'string' ? p.weight.trim() : '',
    subcategories,
    stockQuantity,
    availableStock,
    lowStockAlert,
    minimumOrderQuantity,
    maximumOrderQuantity,
    stockAvailabilityStatus,
    status,
    images,
    catalogueIds,
    catalogueAssignments,
    variants,
    specifications,
    privateInfo,
    createdAt: typeof p.createdAt === 'string' ? p.createdAt : nowIso,
    updatedAt: typeof p.updatedAt === 'string' ? p.updatedAt : nowIso,
  };
}

/**
 * Strictly projects only customer-safe product fields for Public Product Preview.
 * Private fields (manufacturerName, supplierName, brandName, internalPurchaseCost,
 * internalNotes, lowStockAlert) are never included in this returned object.
 */
export function toPublicProductPreview(
  product: Product
): PublicProductPreviewData {
  return {
    id: product.id,
    name: product.name,
    description: product.description,
    basePrice: product.basePrice,
    discount: product.discount ? { ...product.discount } : undefined,
    sellingPrice: product.sellingPrice,
    mrp: product.mrp,
    unit: product.unit,
    weight: product.weight || undefined,
    subcategories: product.subcategories ? [...product.subcategories] : [],
    minimumOrderQuantity: product.minimumOrderQuantity,
    maximumOrderQuantity: product.maximumOrderQuantity ?? null,
    stockAvailabilityStatus: product.stockAvailabilityStatus,
    images: normalizeProductImages(product.images),
    variants: product.variants
      .filter((v) => v.isAvailable)
      .map((v) => ({ ...v })),
    specifications: product.specifications.map((s) => ({ ...s })),
  };
}

export function loadProductsSync(): Product[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(PRODUCTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(normalizeProductRecord)
      .filter((item): item is Product => Boolean(item));
  } catch {
    return [];
  }
}

function saveProductsLocalMirror(products: Product[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(products));
  } catch {
    // When multi-image data URLs exceed localStorage 5MB quota, IndexedDB holds the full payload.
    try {
      const compact = products.map((p) => ({
        ...p,
        images: p.images.slice(0, 1).map((img) => ({
          ...img,
          url: img.url.length > 150000 ? '' : img.url,
        })).filter((img) => img.url.length > 0),
      }));
      window.localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(compact));
    } catch {
      // Ignore quota failures gracefully
    }
  }
}

function openProductsDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(PRODUCTS_IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(PRODUCTS_IDB_STORE)) {
          db.createObjectStore(PRODUCTS_IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function loadProductsAsync(): Promise<Product[]> {
  const fallback = loadProductsSync();
  const db = await openProductsDb();
  if (!db) return fallback;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(PRODUCTS_IDB_STORE, 'readonly');
      const store = tx.objectStore(PRODUCTS_IDB_STORE);
      const getReq = store.get(PRODUCTS_IDB_RECORD_KEY);
      getReq.onsuccess = () => {
        const val = getReq.result;
        if (Array.isArray(val)) {
          const normalized = val
            .map(normalizeProductRecord)
            .filter((item): item is Product => Boolean(item));
          if (normalized.length > 0 || fallback.length === 0) {
            resolve(normalized);
            return;
          }
        }
        resolve(fallback);
      };
      getReq.onerror = () => resolve(fallback);
    } catch {
      resolve(fallback);
    }
  });
}

export async function saveProductsAll(products: Product[]): Promise<void> {
  saveProductsLocalMirror(products);
  const db = await openProductsDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(PRODUCTS_IDB_STORE, 'readwrite');
      tx.objectStore(PRODUCTS_IDB_STORE).put(products, PRODUCTS_IDB_RECORD_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

/**
 * Keeps Phase 2 catalogue product counts and summaries accurately synced
 * with Phase 3 products, ensuring zero dangling catalogue references.
 */
export function syncCataloguesWithProducts(
  catalogues: Catalogue[],
  products: Product[]
): Catalogue[] {
  const activeCatalogueIdSet = new Set(catalogues.map((c) => c.id));
  return catalogues.map((cat) => {
    const linked = products.filter(
      (prod) =>
        prod.catalogueIds.includes(cat.id) &&
        activeCatalogueIdSet.has(cat.id)
    );
    return {
      ...cat,
      productCount: linked.length,
      products: linked.map((prod) => {
        const primary = getPrimaryProductImage(prod);
        return {
          id: prod.id,
          name: prod.name,
          price: prod.sellingPrice,
          image: primary?.url,
          sku: prod.sku,
          inStock: prod.stockQuantity > 0,
        };
      }),
    };
  });
}

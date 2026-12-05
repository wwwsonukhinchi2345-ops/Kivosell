import type { SupabaseClient, User } from '@supabase/supabase-js';
import { getSupabaseClient } from '../lib/supabase';
import type { CatalogueItem, CatalogueProduct } from '../types/dashboard';
import type { Product, ProductImage } from '../types/portal';
import { formatCatalogueDate } from '../utils/catalogueStorage';
import {
  ensureCompanyForUser,
  fetchOwnCompany,
  getSelectedWorkspaceCompanyId,
} from './companiesService';
import {
  listPendingTeamInvitesViaFunction,
  resolveAccessibleCompanyWorkspaces,
} from './teamAccessService';
import {
  getTeamInviteContext,
  userHasInviteMetadata,
} from '../utils/teamInviteContext';

export const CATALOGUES_TABLE = 'catalogues';
export const PRODUCTS_TABLE = 'products';
export const CATALOGUE_PRODUCTS_TABLE = 'catalogue_products';
export const PRODUCT_IMAGES_BUCKET = 'kivosell-product-images';
export const MAX_PRODUCT_IMAGE_BYTES = 5 * 1024 * 1024;

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/heic',
  'image/heif',
]);

const MIME_TO_EXTENSION: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/heic': '.heic',
  'image/heif': '.heif',
};

const ALLOWED_IMAGE_EXTENSIONS = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.gif',
  '.heic',
  '.heif',
]);

const UI_CATALOGUE_LABELS_KEY = 'kivosell_ui_catalogue_labels_map_v1';

// Per-merchant deduplication for concurrent mutations & optional system column detection
const inFlightProductOps = new Map<string, Promise<SaveProductResult>>();
let productsSupportsCompanyId: boolean | null = null;
let cataloguesSupportsUpdatedAt: boolean | null = null;
let productsSupportsUpdatedAt: boolean | null = null;
let catalogueProductsSupportsUserId: boolean | null = null;

export interface SupabaseCatalogueRow {
  id: string | number;
  user_id: string;
  company_id?: number | string | null;
  title: string;
  created_at?: string | null;
  updated_at?: string | null;
  is_published?: boolean | null;
}

export interface SupabaseProductRow {
  id: string | number;
  user_id: string;
  company_id?: number | string | null;
  product_name: string;
  description?: string | null;
  sku?: string | null;
  price?: number | string | null;
  currency?: string | null;
  image_path?: string | null;
  image_url?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface SupabaseCatalogueProductRow {
  id?: string | number;
  catalogue_id: string | number;
  product_id: string | number;
  user_id?: string;
  created_at?: string | null;
}

export interface FetchCataloguesResult {
  ok: boolean;
  catalogues: CatalogueItem[];
  products: Product[];
  unauthenticated?: boolean;
  error?: string;
}

export interface FetchSingleCatalogueResult {
  ok: boolean;
  catalogue: CatalogueItem | null;
  error?: string;
}

export interface SaveCatalogueResult {
  ok: boolean;
  catalogue: CatalogueItem | null;
  error?: string;
}

export interface DeleteCataloguesResult {
  ok: boolean;
  deletedIds: string[];
  error?: string;
}

export interface FetchProductsResult {
  ok: boolean;
  products: Product[];
  unauthenticated?: boolean;
  error?: string;
}

export interface SaveProductInput {
  id?: string;
  name: string;
  description?: string;
  sku?: string;
  price: number;
  currency?: string;
  imageUrl?: string;
  imagePath?: string;
  imageFile?: File | null;
  catalogueIds?: string[];
}

export interface SaveProductResult {
  ok: boolean;
  product: Product | null;
  catalogueProduct: CatalogueProduct | null;
  reusedExisting?: boolean;
  error?: string;
}

export interface LinkProductsResult {
  ok: boolean;
  linkedProductIds: string[];
  error?: string;
}

function loadUiCatalogueLabelsMap(): Record<string, string[]> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(UI_CATALOGUE_LABELS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    const clean: Record<string, string[]> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (Array.isArray(v)) {
        clean[k] = v.filter((id): id is string => typeof id === 'string');
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function saveUiCatalogueLabelsForId(
  catalogueId: string,
  labelIds: string[]
): void {
  if (typeof window === 'undefined' || !catalogueId) return;
  try {
    const current = loadUiCatalogueLabelsMap();
    current[catalogueId] = Array.from(new Set(labelIds));
    window.localStorage.setItem(
      UI_CATALOGUE_LABELS_KEY,
      JSON.stringify(current)
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function isSafeProductImageHref(value: string | null | undefined): boolean {
  const trimmed = (value ?? '').trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) return true;
  if (trimmed.startsWith('data:image/')) {
    return !trimmed.toLowerCase().startsWith('data:image/svg+xml');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizeProductImageFilename(
  rawName: string,
  mimeType?: string
): string {
  const baseName = (rawName || '').split(/[/\\]/).pop() ?? '';
  const withoutTraversal = baseName.replace(/\.\.+/g, '.');
  const dotIdx = withoutTraversal.lastIndexOf('.');
  const rawExt =
    dotIdx > 0 ? withoutTraversal.slice(dotIdx).toLowerCase() : '';
  const rawStem =
    dotIdx > 0 ? withoutTraversal.slice(0, dotIdx) : withoutTraversal;

  const cleanStem = rawStem
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);

  const normalizedMime = (mimeType ?? '').toLowerCase().trim();
  const extFromMime = MIME_TO_EXTENSION[normalizedMime];
  const safeExt = ALLOWED_IMAGE_EXTENSIONS.has(rawExt)
    ? rawExt
    : extFromMime || '.jpg';

  const finalStem = cleanStem || 'product-image';
  return `${Date.now()}-${finalStem}${safeExt}`;
}

export function buildProductImageStoragePath(
  userId: string,
  productId: string,
  filename: string
): string {
  const cleanUser = String(userId).trim();
  const cleanProduct = String(productId).trim();
  const cleanFile = String(filename).trim();

  if (
    !cleanUser ||
    !cleanProduct ||
    !cleanFile ||
    cleanUser.includes('/') ||
    cleanUser.includes('\\') ||
    cleanUser.includes('..') ||
    cleanProduct.includes('/') ||
    cleanProduct.includes('\\') ||
    cleanProduct.includes('..') ||
    cleanFile.includes('/') ||
    cleanFile.includes('\\') ||
    cleanFile.includes('..')
  ) {
    throw new Error('Invalid storage path segment.');
  }

  return `${cleanUser}/${cleanProduct}/${cleanFile}`;
}

export function validateProductImageFile(
  file: File
): { ok: true; mimeType: string } | { ok: false; error: string } {
  if (!file || typeof file.size !== 'number' || file.size <= 0) {
    return { ok: false, error: 'Selected image file is empty.' };
  }
  if (file.size > MAX_PRODUCT_IMAGE_BYTES) {
    return {
      ok: false,
      error: `"${file.name}" exceeds the 5 MB image upload limit.`,
    };
  }

  const mime = (file.type || '').toLowerCase().trim();
  if (mime === 'image/svg+xml') {
    return {
      ok: false,
      error: 'SVG images are not permitted. Upload PNG, JPG, WebP, or GIF.',
    };
  }

  if (mime) {
    if (!ALLOWED_IMAGE_MIME_TYPES.has(mime)) {
      return {
        ok: false,
        error: `"${file.name}" (${mime}) is not a supported image type.`,
      };
    }
    return { ok: true, mimeType: mime === 'image/jpg' ? 'image/jpeg' : mime };
  }

  const ext = `.${(file.name.split('.').pop() || '').toLowerCase()}`;
  if (!ALLOWED_IMAGE_EXTENSIONS.has(ext)) {
    return {
      ok: false,
      error: `"${file.name}" is not a supported image format (PNG, JPG, WebP, GIF).`,
    };
  }
  const fallbackMime =
    ext === '.png'
      ? 'image/png'
      : ext === '.webp'
        ? 'image/webp'
        : ext === '.gif'
          ? 'image/gif'
          : 'image/jpeg';
  return { ok: true, mimeType: fallbackMime };
}

async function dataUrlToImageFile(
  dataUrl: string,
  fileNameHint?: string
): Promise<File | null> {
  if (!dataUrl.startsWith('data:image/')) return null;
  if (dataUrl.toLowerCase().startsWith('data:image/svg+xml')) return null;
  try {
    const response = await fetch(dataUrl);
    const blob = await response.blob();
    const mime = blob.type || 'image/jpeg';
    const ext = MIME_TO_EXTENSION[mime.toLowerCase()] || '.jpg';
    const cleanHint =
      (fileNameHint || 'product-image').replace(/\.[^.]+$/, '') ||
      'product-image';
    return new File([blob], `${cleanHint}${ext}`, { type: mime });
  } catch {
    return null;
  }
}

function extractMissingColumnFromError(error: {
  code?: string;
  message?: string;
  details?: string;
} | null): string | null {
  if (!error) return null;
  const msg = `${error.message ?? ''} ${error.details ?? ''}`;
  const pgrstMatch = msg.match(/Could not find the '([^']+)' column/i);
  if (pgrstMatch?.[1]) return pgrstMatch[1];
  const pgMatch = msg.match(/column "([^"]+)" of relation/i);
  if (pgMatch?.[1]) return pgMatch[1];
  return null;
}

async function resolveAuthenticatedMerchant(requireCompany: boolean): Promise<
  | {
      ok: true;
      supabase: SupabaseClient;
      user: User;
      companyId: number | string | null;
      currency: string;
      isTeamWorkspace: boolean;
    }
  | {
      ok: false;
      unauthenticated?: boolean;
      error: string;
    }
> {
  const supabase = await getSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      error:
        'Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.',
    };
  }

  const { data: sessionData } = await supabase.auth.getSession();
  const sessionUser = sessionData.session?.user ?? null;
  const { data: userData, error: userError } = await supabase.auth.getUser();
  const user = !userError && userData.user ? userData.user : sessionUser;

  if (!user) {
    return {
      ok: false,
      unauthenticated: true,
      error: 'Please sign in with your Supabase account to continue.',
    };
  }

  const selectedCompanyId = getSelectedWorkspaceCompanyId(user.id);
  let companyId: number | string | null = null;
  let currency = 'INR';
  let isTeamWorkspace = false;

  if (selectedCompanyId !== null) {
    const accessCtx = await resolveAccessibleCompanyWorkspaces();
    if (accessCtx.ok && accessCtx.activeWorkspace) {
      companyId = accessCtx.activeWorkspace.companyId;
      currency =
        (accessCtx.activeWorkspace.companyRecord?.currency ?? '').trim() ||
        'INR';
      isTeamWorkspace = !accessCtx.activeWorkspace.isOwner;
    }
  }

  if (companyId === null) {
    const companyRes = await fetchOwnCompany();
    if (companyRes.company) {
      companyId = companyRes.company.id;
      currency = (companyRes.company.currency ?? '').trim() || 'INR';
    } else {
      const accessCtx = await resolveAccessibleCompanyWorkspaces();
      if (accessCtx.ok && accessCtx.activeWorkspace) {
        companyId = accessCtx.activeWorkspace.companyId;
        currency =
          (accessCtx.activeWorkspace.companyRecord?.currency ?? '').trim() ||
          'INR';
        isTeamWorkspace = !accessCtx.activeWorkspace.isOwner;
      }
    }
  }

  if (requireCompany && companyId === null) {
    let isInvitedUser =
      userHasInviteMetadata(user) || Boolean(getTeamInviteContext()?.isInviteFlow);
    if (!isInvitedUser) {
      const pendingCheck = await listPendingTeamInvitesViaFunction();
      if (pendingCheck.ok && pendingCheck.invites.length > 0) {
        isInvitedUser = true;
      }
    }
    const metaCompany =
      typeof user.user_metadata?.company_name === 'string'
        ? user.user_metadata.company_name.trim()
        : '';
    if (metaCompany && !isInvitedUser) {
      const ensured = await ensureCompanyForUser(metaCompany);
      if (ensured.ok && ensured.company) {
        companyId = ensured.company.id;
        currency = (ensured.company.currency ?? '').trim() || currency;
      }
    }
  }

  if (requireCompany && companyId === null) {
    return {
      ok: false,
      error:
        'No Company Profile found for your account. Please open Company Profile and save your company details first.',
    };
  }

  return {
    ok: true,
    supabase,
    user,
    companyId,
    currency,
    isTeamWorkspace,
  };
}

function resolveProductImageUrl(
  supabase: SupabaseClient,
  row: SupabaseProductRow
): string | undefined {
  const direct = (row.image_url ?? '').trim();
  if (isSafeProductImageHref(direct)) {
    return direct;
  }
  const path = (row.image_path ?? '').trim();
  if (path) {
    const { data } = supabase.storage
      .from(PRODUCT_IMAGES_BUCKET)
      .getPublicUrl(path);
    if (isSafeProductImageHref(data.publicUrl)) {
      return data.publicUrl;
    }
  }
  return undefined;
}

function formatRowDateLabel(iso?: string | null): string {
  if (!iso) return formatCatalogueDate();
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return formatCatalogueDate();
  return formatCatalogueDate(parsed);
}

export function mapDbProductToCatalogueProduct(
  supabase: SupabaseClient,
  row: SupabaseProductRow
): CatalogueProduct {
  const numericPrice = Number(row.price);
  const imageUrl = resolveProductImageUrl(supabase, row);
  const productName = (row.product_name ?? '').trim() || 'Untitled Product';
  return {
    id: String(row.id),
    name: productName,
    description: row.description ?? '',
    price: Number.isFinite(numericPrice) ? numericPrice : 0,
    currency: (row.currency ?? '').trim() || 'INR',
    image: imageUrl,
    imagePath: (row.image_path ?? '').trim() || undefined,
    sku: (row.sku ?? '').trim() || undefined,
    inStock: true,
  };
}

export function mapDbProductToPortalProduct(
  supabase: SupabaseClient,
  row: SupabaseProductRow,
  catalogueIds: string[]
): Product {
  const nowIso = new Date().toISOString();
  const idStr = String(row.id);
  const productName = (row.product_name ?? '').trim() || 'Untitled Product';
  const price = Number(row.price);
  const normalizedPrice = Number.isFinite(price) ? Math.max(0, price) : 0;
  const imageUrl = resolveProductImageUrl(supabase, row);
  const imagePath = (row.image_path ?? '').trim() || undefined;
  const images: ProductImage[] = imageUrl
    ? [
        {
          id: `pimg-${idStr}`,
          url: imageUrl,
          fileName: imagePath?.split('/').pop() || productName,
          storagePath: imagePath,
          isPrimary: true,
          order: 0,
        },
      ]
    : [];

  const createdAt = row.created_at || nowIso;
  const updatedAt = row.updated_at || createdAt;
  const uniqueCatIds = Array.from(new Set(catalogueIds.map(String)));

  return {
    id: idStr,
    name: productName,
    description: row.description ?? '',
    basePrice: normalizedPrice,
    sellingPrice: normalizedPrice,
    currency: (row.currency ?? '').trim() || 'INR',
    mrp: null,
    sku: (row.sku ?? '').trim(),
    unit: 'Piece',
    stockQuantity: 10,
    availableStock: 10,
    minimumOrderQuantity: 1,
    status: 'active',
    images,
    catalogueIds: uniqueCatIds,
    catalogueAssignments: uniqueCatIds.map((cid) => ({
      catalogueId: cid,
      assignedAt: updatedAt,
    })),
    variants: [],
    specifications: [],
    privateInfo: {
      manufacturerName: '',
      brandName: '',
      supplierName: '',
      internalPurchaseCost: null,
      internalNotes: '',
    },
    createdAt,
    updatedAt,
  };
}

function mapDbCatalogueToCatalogueItem(
  row: SupabaseCatalogueRow,
  linkedProducts: CatalogueProduct[],
  uiLabelsMap: Record<string, string[]>
): CatalogueItem {
  const idStr = String(row.id);
  const title = (row.title ?? '').trim() || 'Untitled Catalogue';
  const createdLabel = formatRowDateLabel(row.created_at);
  const updatedLabel = formatRowDateLabel(row.updated_at || row.created_at);
  const coverImage = linkedProducts.find((p) => p.image)?.image;

  return {
    id: idStr,
    name: title,
    description: '',
    coverImage,
    createdAt: createdLabel,
    lastOpenedDate: updatedLabel,
    productCount: linkedProducts.length,
    visitorCount: 0,
    enquiryCount: 0,
    visibility: row.is_published === true ? 'published' : 'draft',
    isPublishedToHomepage: row.is_published === true,
    labelIds: uiLabelsMap[idStr] ?? [],
    products: linkedProducts,
  };
}

export function buildCatalogueInsertPayload(params: {
  userId: string;
  companyId: number | string;
  title: string;
}): { user_id: string; company_id: number | string; title: string } {
  return {
    user_id: params.userId,
    company_id: params.companyId,
    title: params.title.trim(),
  };
}

export function buildProductWritePayload(params: {
  userId: string;
  companyId?: number | string | null;
  name: string;
  description?: string;
  sku?: string;
  price: number;
  currency?: string;
  imagePath?: string | null;
  imageUrl?: string | null;
}): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    user_id: params.userId,
    product_name: params.name.trim(),
    description: (params.description ?? '').trim(),
    sku: (params.sku ?? '').trim(),
    price: Math.round(Math.max(0, params.price) * 100) / 100,
    currency: (params.currency ?? '').trim().toUpperCase() || 'INR',
  };

  if (params.imagePath !== undefined) {
    payload.image_path = params.imagePath;
  }
  if (params.imageUrl !== undefined) {
    payload.image_url = params.imageUrl;
  }
  if (
    productsSupportsCompanyId !== false &&
    params.companyId !== undefined &&
    params.companyId !== null
  ) {
    payload.company_id = params.companyId;
  }

  return payload;
}

export async function fetchMerchantCatalogues(): Promise<FetchCataloguesResult> {
  const ctx = await resolveAuthenticatedMerchant(false);
  if (!ctx.ok) {
    return {
      ok: false,
      catalogues: [],
      products: [],
      unauthenticated: ctx.unauthenticated,
      error: ctx.error,
    };
  }

  const { supabase, user, companyId, isTeamWorkspace } = ctx;

  const cataloguesQuery = supabase.from(CATALOGUES_TABLE).select('*');
  const productsQuery = supabase.from(PRODUCTS_TABLE).select('*');

  const scopedCataloguesQuery =
    isTeamWorkspace && companyId !== null
      ? cataloguesQuery.eq('company_id', companyId)
      : cataloguesQuery.eq('user_id', user.id);

  const scopedProductsQuery =
    isTeamWorkspace && companyId !== null
      ? productsQuery.eq('company_id', companyId)
      : productsQuery.eq('user_id', user.id);

  const [catRes, prodRes] = await Promise.all([
    scopedCataloguesQuery.order('created_at', { ascending: false }),
    scopedProductsQuery.order('created_at', { ascending: false }),
  ]);

  if (catRes.error) {
    return {
      ok: false,
      catalogues: [],
      products: [],
      error: catRes.error.message || 'Failed to load catalogues from Supabase.',
    };
  }

  if (prodRes.error) {
    return {
      ok: false,
      catalogues: [],
      products: [],
      error: prodRes.error.message || 'Failed to load products from Supabase.',
    };
  }

  const dbCatalogues = (catRes.data ?? []) as SupabaseCatalogueRow[];
  const dbProducts = (prodRes.data ?? []) as SupabaseProductRow[];
  const catalogueIds = dbCatalogues.map((c) => c.id);

  let joinRows: SupabaseCatalogueProductRow[] = [];
  if (catalogueIds.length > 0) {
    const joinRes = await supabase
      .from(CATALOGUE_PRODUCTS_TABLE)
      .select('*')
      .in('catalogue_id', catalogueIds);

    if (joinRes.error) {
      return {
        ok: false,
        catalogues: [],
        products: [],
        error:
          joinRes.error.message ||
          'Failed to load catalogue product links from Supabase.',
      };
    }
    joinRows = (joinRes.data ?? []) as SupabaseCatalogueProductRow[];
  }

  const productById = new Map<string, SupabaseProductRow>();
  for (const row of dbProducts) {
    productById.set(String(row.id), row);
  }

  const productIdsByCatalogueId = new Map<string, string[]>();
  const catalogueIdsByProductId = new Map<string, string[]>();

  for (const link of joinRows) {
    const cid = String(link.catalogue_id);
    const pid = String(link.product_id);
    if (!productById.has(pid)) continue;

    const catList = productIdsByCatalogueId.get(cid) ?? [];
    if (!catList.includes(pid)) {
      catList.push(pid);
      productIdsByCatalogueId.set(cid, catList);
    }

    const prodList = catalogueIdsByProductId.get(pid) ?? [];
    if (!prodList.includes(cid)) {
      prodList.push(cid);
      catalogueIdsByProductId.set(pid, prodList);
    }
  }

  const uiLabelsMap = loadUiCatalogueLabelsMap();

  const catalogues = dbCatalogues.map((row) => {
    const linkedIds = productIdsByCatalogueId.get(String(row.id)) ?? [];
    const linkedProducts = linkedIds
      .map((pid) => productById.get(pid))
      .filter((p): p is SupabaseProductRow => Boolean(p))
      .map((p) => mapDbProductToCatalogueProduct(supabase, p));
    return mapDbCatalogueToCatalogueItem(row, linkedProducts, uiLabelsMap);
  });

  const products = dbProducts.map((row) =>
    mapDbProductToPortalProduct(
      supabase,
      row,
      catalogueIdsByProductId.get(String(row.id)) ?? []
    )
  );

  return { ok: true, catalogues, products };
}

export async function fetchMerchantCatalogueById(
  catalogueId: string
): Promise<FetchSingleCatalogueResult> {
  const ctx = await resolveAuthenticatedMerchant(false);
  if (!ctx.ok) {
    return { ok: false, catalogue: null, error: ctx.error };
  }

  const { supabase, user, companyId, isTeamWorkspace } = ctx;
  const baseSingleQuery = supabase
    .from(CATALOGUES_TABLE)
    .select('*')
    .eq('id', catalogueId);
  const catRes = await (isTeamWorkspace && companyId !== null
    ? baseSingleQuery.eq('company_id', companyId)
    : baseSingleQuery.eq('user_id', user.id)
  ).maybeSingle();

  if (catRes.error) {
    return {
      ok: false,
      catalogue: null,
      error: catRes.error.message || 'Unable to load catalogue.',
    };
  }

  if (!catRes.data) {
    return {
      ok: false,
      catalogue: null,
      error: 'Catalogue not found.',
    };
  }

  const catRow = catRes.data as SupabaseCatalogueRow;
  const joinRes = await supabase
    .from(CATALOGUE_PRODUCTS_TABLE)
    .select('*')
    .eq('catalogue_id', catRow.id);

  if (joinRes.error) {
    return {
      ok: false,
      catalogue: null,
      error: joinRes.error.message || 'Unable to load catalogue products.',
    };
  }

  const joinRows = (joinRes.data ?? []) as SupabaseCatalogueProductRow[];
  const productIds = Array.from(
    new Set(joinRows.map((row) => String(row.product_id)))
  );

  let linkedProducts: CatalogueProduct[] = [];
  if (productIds.length > 0) {
    const baseProdQuery = supabase.from(PRODUCTS_TABLE).select('*');
    const prodRes = await (isTeamWorkspace && companyId !== null
      ? baseProdQuery.eq('company_id', companyId)
      : baseProdQuery.eq('user_id', user.id)
    ).in('id', productIds);

    if (prodRes.error) {
      return {
        ok: false,
        catalogue: null,
        error: prodRes.error.message || 'Unable to load linked products.',
      };
    }

    const byId = new Map(
      ((prodRes.data ?? []) as SupabaseProductRow[]).map((p) => [
        String(p.id),
        p,
      ])
    );
    linkedProducts = productIds
      .map((pid) => byId.get(pid))
      .filter((p): p is SupabaseProductRow => Boolean(p))
      .map((p) => mapDbProductToCatalogueProduct(supabase, p));
  }

  return {
    ok: true,
    catalogue: mapDbCatalogueToCatalogueItem(
      catRow,
      linkedProducts,
      loadUiCatalogueLabelsMap()
    ),
  };
}

export async function createMerchantCatalogue(params: {
  title: string;
  productIds?: string[];
}): Promise<SaveCatalogueResult> {
  const trimmedTitle = params.title.trim();
  if (!trimmedTitle) {
    return { ok: false, catalogue: null, error: 'Please enter a catalogue title.' };
  }

  const ctx = await resolveAuthenticatedMerchant(true);
  if (!ctx.ok || ctx.companyId === null) {
    return {
      ok: false,
      catalogue: null,
      error: !ctx.ok
        ? ctx.error
        : 'Company profile is required before creating a catalogue.',
    };
  }

  const { supabase, user, companyId } = ctx;
  const insertPayload = buildCatalogueInsertPayload({
    userId: user.id,
    companyId,
    title: trimmedTitle,
  });

  const { data, error } = await supabase
    .from(CATALOGUES_TABLE)
    .insert(insertPayload)
    .select('*')
    .single();

  if (error || !data) {
    return {
      ok: false,
      catalogue: null,
      error: error?.message || 'Unable to create catalogue in Supabase.',
    };
  }

  const createdRow = data as SupabaseCatalogueRow;
  const createdId = String(createdRow.id);

  if (params.productIds && params.productIds.length > 0) {
    const linkRes = await addProductsToCatalogue(createdId, params.productIds);
    if (!linkRes.ok) {
      return {
        ok: false,
        catalogue: null,
        error:
          linkRes.error ||
          'Catalogue created, but linking products failed.',
      };
    }
  }

  const reloaded = await fetchMerchantCatalogueById(createdId);
  if (reloaded.ok && reloaded.catalogue) {
    return { ok: true, catalogue: reloaded.catalogue };
  }

  return {
    ok: true,
    catalogue: mapDbCatalogueToCatalogueItem(
      createdRow,
      [],
      loadUiCatalogueLabelsMap()
    ),
  };
}

export async function setMerchantCataloguePublished(
  catalogueId: string,
  publish: boolean
): Promise<{ ok: boolean; error?: string }> {
  const ctx = await resolveAuthenticatedMerchant(false);
  if (!ctx.ok) return { ok: false, error: ctx.error };

  const { supabase, user } = ctx;
  const { data, error } = await supabase
    .from(CATALOGUES_TABLE)
    .update({ is_published: publish, updated_at: new Date().toISOString() })
    .eq('id', catalogueId)
    .eq('user_id', user.id)
    .select('id, is_published')
    .maybeSingle();

  if (error || !data) {
    return {
      ok: false,
      error: error?.message || 'Catalogue not found or you do not have permission to publish it.',
    };
  }

  return { ok: true };
}

export async function updateMerchantCatalogueTitle(
  catalogueId: string,
  title: string,
  productIds?: string[]
): Promise<SaveCatalogueResult> {
  const trimmedTitle = title.trim();
  if (!trimmedTitle) {
    return { ok: false, catalogue: null, error: 'Catalogue title cannot be empty.' };
  }

  const ctx = await resolveAuthenticatedMerchant(false);
  if (!ctx.ok) {
    return { ok: false, catalogue: null, error: ctx.error };
  }

  const { supabase, user, companyId, isTeamWorkspace } = ctx;
  const scopeCol = isTeamWorkspace && companyId !== null ? 'company_id' : 'user_id';
  const scopeVal = isTeamWorkspace && companyId !== null ? companyId : user.id;
  const updatePatch: Record<string, unknown> = { title: trimmedTitle };
  if (cataloguesSupportsUpdatedAt !== false) {
    updatePatch.updated_at = new Date().toISOString();
  }

  let res = await supabase
    .from(CATALOGUES_TABLE)
    .update(updatePatch)
    .eq('id', catalogueId)
    .eq(scopeCol, scopeVal)
    .select('*')
    .single();

  if (
    res.error &&
    extractMissingColumnFromError(res.error) === 'updated_at'
  ) {
    cataloguesSupportsUpdatedAt = false;
    res = await supabase
      .from(CATALOGUES_TABLE)
      .update({ title: trimmedTitle })
      .eq('id', catalogueId)
      .eq(scopeCol, scopeVal)
      .select('*')
      .single();
  }

  if (res.error || !res.data) {
    return {
      ok: false,
      catalogue: null,
      error: res.error?.message || 'Unable to update catalogue title in Supabase.',
    };
  }

  if (Array.isArray(productIds)) {
    const syncRes = await syncCatalogueProductLinks(catalogueId, productIds);
    if (!syncRes.ok) {
      return {
        ok: false,
        catalogue: null,
        error: syncRes.error || 'Title saved, but syncing catalogue products failed.',
      };
    }
  }

  const reloaded = await fetchMerchantCatalogueById(catalogueId);
  if (reloaded.ok && reloaded.catalogue) {
    return { ok: true, catalogue: reloaded.catalogue };
  }

  return {
    ok: true,
    catalogue: mapDbCatalogueToCatalogueItem(
      res.data as SupabaseCatalogueRow,
      [],
      loadUiCatalogueLabelsMap()
    ),
  };
}

export async function deleteMerchantCatalogues(
  catalogueIds: string[]
): Promise<DeleteCataloguesResult> {
  const uniqueIds = Array.from(new Set(catalogueIds.filter(Boolean)));
  if (uniqueIds.length === 0) {
    return { ok: true, deletedIds: [] };
  }

  const ctx = await resolveAuthenticatedMerchant(false);
  if (!ctx.ok) {
    return { ok: false, deletedIds: [], error: ctx.error };
  }

  const { supabase, user, companyId, isTeamWorkspace } = ctx;
  const scopeCol = isTeamWorkspace && companyId !== null ? 'company_id' : 'user_id';
  const scopeVal = isTeamWorkspace && companyId !== null ? companyId : user.id;

  // Verify ownership/workspace scope before removing join links
  const ownedRes = await supabase
    .from(CATALOGUES_TABLE)
    .select('id')
    .eq(scopeCol, scopeVal)
    .in('id', uniqueIds);

  if (ownedRes.error) {
    return {
      ok: false,
      deletedIds: [],
      error: ownedRes.error.message || 'Unable to verify catalogues for deletion.',
    };
  }

  const ownedIds = ((ownedRes.data ?? []) as Array<{ id: string | number }>).map(
    (row) => String(row.id)
  );

  if (ownedIds.length === 0) {
    return { ok: true, deletedIds: [] };
  }

  const unlinkRes = await supabase
    .from(CATALOGUE_PRODUCTS_TABLE)
    .delete()
    .in('catalogue_id', ownedIds);

  if (unlinkRes.error) {
    return {
      ok: false,
      deletedIds: [],
      error:
        unlinkRes.error.message || 'Unable to remove catalogue product links.',
    };
  }

  const deleteRes = await supabase
    .from(CATALOGUES_TABLE)
    .delete()
    .eq(scopeCol, scopeVal)
    .in('id', ownedIds);

  if (deleteRes.error) {
    return {
      ok: false,
      deletedIds: [],
      error: deleteRes.error.message || 'Unable to delete catalogue(s).',
    };
  }

  return { ok: true, deletedIds: ownedIds };
}

export async function fetchMerchantProducts(): Promise<FetchProductsResult> {
  const ctx = await resolveAuthenticatedMerchant(false);
  if (!ctx.ok) {
    return {
      ok: false,
      products: [],
      unauthenticated: ctx.unauthenticated,
      error: ctx.error,
    };
  }

  const { supabase, user, companyId, isTeamWorkspace } = ctx;
  const scopeCol = isTeamWorkspace && companyId !== null ? 'company_id' : 'user_id';
  const scopeVal = isTeamWorkspace && companyId !== null ? companyId : user.id;

  const [prodRes, catRes] = await Promise.all([
    supabase
      .from(PRODUCTS_TABLE)
      .select('*')
      .eq(scopeCol, scopeVal)
      .order('created_at', { ascending: false }),
    supabase.from(CATALOGUES_TABLE).select('id').eq(scopeCol, scopeVal),
  ]);

  if (prodRes.error) {
    return {
      ok: false,
      products: [],
      error:
        prodRes.error.message || 'Failed to fetch product library from Supabase.',
    };
  }

  const dbProducts = (prodRes.data ?? []) as SupabaseProductRow[];
  const ownedCatIds = ((catRes.data ?? []) as Array<{ id: string | number }>).map(
    (c) => String(c.id)
  );

  const catalogueIdsByProductId = new Map<string, string[]>();
  if (ownedCatIds.length > 0 && dbProducts.length > 0) {
    const joinRes = await supabase
      .from(CATALOGUE_PRODUCTS_TABLE)
      .select('*')
      .in('catalogue_id', ownedCatIds);

    if (!joinRes.error && joinRes.data) {
      for (const link of joinRes.data as SupabaseCatalogueProductRow[]) {
        const pid = String(link.product_id);
        const cid = String(link.catalogue_id);
        const list = catalogueIdsByProductId.get(pid) ?? [];
        if (!list.includes(cid)) {
          list.push(cid);
          catalogueIdsByProductId.set(pid, list);
        }
      }
    }
  }

  return {
    ok: true,
    products: dbProducts.map((row) =>
      mapDbProductToPortalProduct(
        supabase,
        row,
        catalogueIdsByProductId.get(String(row.id)) ?? []
      )
    ),
  };
}

async function insertProductRowResilient(
  supabase: SupabaseClient,
  payload: Record<string, unknown>
): Promise<{ data: SupabaseProductRow | null; error: string | null }> {
  let working = { ...payload };
  let res = await supabase
    .from(PRODUCTS_TABLE)
    .insert(working)
    .select('*')
    .single();

  if (res.error) {
    const missingCol = extractMissingColumnFromError(res.error);
    if (missingCol === 'company_id' && 'company_id' in working) {
      productsSupportsCompanyId = false;
      const { company_id: _omitted, ...rest } = working;
      working = rest;
      res = await supabase
        .from(PRODUCTS_TABLE)
        .insert(working)
        .select('*')
        .single();
    }
  }

  if (res.error || !res.data) {
    return {
      data: null,
      error: res.error?.message || 'Unable to save product in Supabase.',
    };
  }
  return { data: res.data as SupabaseProductRow, error: null };
}

async function updateProductRowResilient(
  supabase: SupabaseClient,
  productId: string,
  scope: {
    userId: string;
    companyId: number | string | null;
    isTeamWorkspace: boolean;
  },
  patch: Record<string, unknown>
): Promise<{ data: SupabaseProductRow | null; error: string | null }> {
  const scopeCol =
    scope.isTeamWorkspace && scope.companyId !== null ? 'company_id' : 'user_id';
  const scopeVal =
    scope.isTeamWorkspace && scope.companyId !== null
      ? scope.companyId
      : scope.userId;
  const working = { ...patch };
  if (productsSupportsUpdatedAt !== false) {
    working.updated_at = new Date().toISOString();
  }

  let res = await supabase
    .from(PRODUCTS_TABLE)
    .update(working)
    .eq('id', productId)
    .eq(scopeCol, scopeVal)
    .select('*')
    .single();

  if (res.error) {
    const missingCol = extractMissingColumnFromError(res.error);
    if (missingCol === 'updated_at' && 'updated_at' in working) {
      productsSupportsUpdatedAt = false;
      delete working.updated_at;
      res = await supabase
        .from(PRODUCTS_TABLE)
        .update(working)
        .eq('id', productId)
        .eq(scopeCol, scopeVal)
        .select('*')
        .single();
    } else if (missingCol === 'company_id' && 'company_id' in working) {
      productsSupportsCompanyId = false;
      delete working.company_id;
      res = await supabase
        .from(PRODUCTS_TABLE)
        .update(working)
        .eq('id', productId)
        .eq(scopeCol, scopeVal)
        .select('*')
        .single();
    }
  }

  if (res.error || !res.data) {
    return {
      data: null,
      error: res.error?.message || 'Unable to update product in Supabase.',
    };
  }
  return { data: res.data as SupabaseProductRow, error: null };
}

async function uploadProductImageInternal(
  supabase: SupabaseClient,
  userId: string,
  productId: string,
  file: File
): Promise<
  | { ok: true; imagePath: string; imageUrl: string }
  | { ok: false; error: string }
> {
  const validation = validateProductImageFile(file);
  if (!validation.ok) {
    return validation;
  }

  const sanitizedName = sanitizeProductImageFilename(
    file.name,
    validation.mimeType
  );
  const storagePath = buildProductImageStoragePath(
    userId,
    productId,
    sanitizedName
  );

  const { error: uploadError } = await supabase.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .upload(storagePath, file, {
      contentType: validation.mimeType,
      upsert: false,
    });

  if (uploadError) {
    return {
      ok: false,
      error:
        uploadError.message ||
        'Failed to upload product image to Supabase Storage.',
    };
  }

  const { data: urlData } = supabase.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .getPublicUrl(storagePath);

  return {
    ok: true,
    imagePath: storagePath,
    imageUrl: urlData.publicUrl,
  };
}

export async function createOrSaveMerchantProduct(
  input: SaveProductInput
): Promise<SaveProductResult> {
  const trimmedName = input.name.trim();
  if (!trimmedName) {
    return {
      ok: false,
      product: null,
      catalogueProduct: null,
      error: 'Please enter a product name.',
    };
  }
  if (!Number.isFinite(input.price) || input.price < 0) {
    return {
      ok: false,
      product: null,
      catalogueProduct: null,
      error: 'Please enter a valid non-negative product price.',
    };
  }

  const ctx = await resolveAuthenticatedMerchant(false);
  if (!ctx.ok) {
    return {
      ok: false,
      product: null,
      catalogueProduct: null,
      error: ctx.error,
    };
  }

  const { supabase, user, companyId, currency: companyCurrency, isTeamWorkspace } = ctx;
  const scopeCol = isTeamWorkspace && companyId !== null ? 'company_id' : 'user_id';
  const scopeVal = isTeamWorkspace && companyId !== null ? companyId : user.id;
  const resolvedCurrency =
    (input.currency ?? '').trim().toUpperCase() || companyCurrency || 'INR';
  const normalizedSku = (input.sku ?? '').trim();

  // Validate image file early BEFORE creating any product row
  let uploadFile: File | null = input.imageFile ?? null;
  if (!uploadFile && input.imageUrl?.startsWith('data:image/')) {
    uploadFile = await dataUrlToImageFile(input.imageUrl, trimmedName);
  }
  if (uploadFile) {
    const check = validateProductImageFile(uploadFile);
    if (!check.ok) {
      return {
        ok: false,
        product: null,
        catalogueProduct: null,
        error: check.error,
      };
    }
  }

  const dedupePrefix = `${user.id}:${scopeVal}`;
  const dedupeKey = input.id
    ? `${dedupePrefix}:update:${input.id}`
    : normalizedSku
      ? `${dedupePrefix}:sku:${normalizedSku.toLowerCase()}`
      : `${dedupePrefix}:create:${trimmedName.toLowerCase()}:${input.price}:${uploadFile?.name ?? input.imageUrl ?? ''}`;

  const existingOp = inFlightProductOps.get(dedupeKey);
  if (existingOp) {
    return existingOp;
  }

  const runSave = (async (): Promise<SaveProductResult> => {
    let targetRow: SupabaseProductRow | null = null;
    let isBrandNewRow = false;
    let reusedExisting = false;

    if (input.id) {
      const existingRes = await supabase
        .from(PRODUCTS_TABLE)
        .select('*')
        .eq('id', input.id)
        .eq(scopeCol, scopeVal)
        .maybeSingle();

      if (existingRes.error) {
        return {
          ok: false,
          product: null,
          catalogueProduct: null,
          error: existingRes.error.message || 'Unable to verify product.',
        };
      }
      if (!existingRes.data) {
        return {
          ok: false,
          product: null,
          catalogueProduct: null,
          error: 'Product not found in your library.',
        };
      }
      targetRow = existingRes.data as SupabaseProductRow;
    } else if (normalizedSku) {
      // Never create duplicate products when a matching SKU already exists for this workspace
      const skuMatch = await supabase
        .from(PRODUCTS_TABLE)
        .select('*')
        .eq(scopeCol, scopeVal)
        .ilike('sku', normalizedSku)
        .limit(1)
        .maybeSingle();

      if (!skuMatch.error && skuMatch.data) {
        targetRow = skuMatch.data as SupabaseProductRow;
        reusedExisting = true;
      }
    }

    const safeExternalUrl =
      !uploadFile && input.imageUrl && isSafeProductImageHref(input.imageUrl)
        ? input.imageUrl.trim()
        : undefined;

    if (!targetRow) {
      const insertPayload = buildProductWritePayload({
        userId: user.id,
        companyId,
        name: trimmedName,
        description: input.description,
        sku: normalizedSku,
        price: input.price,
        currency: resolvedCurrency,
        imagePath: input.imagePath ?? null,
        imageUrl: safeExternalUrl ?? null,
      });

      const inserted = await insertProductRowResilient(supabase, insertPayload);
      if (inserted.error || !inserted.data) {
        return {
          ok: false,
          product: null,
          catalogueProduct: null,
          error: inserted.error || 'Unable to create product.',
        };
      }
      targetRow = inserted.data;
      isBrandNewRow = true;
    } else {
      const updatePatch: Record<string, unknown> = {
        product_name: trimmedName,
        description: (input.description ?? '').trim(),
        sku: normalizedSku,
        price: Math.round(Math.max(0, input.price) * 100) / 100,
        currency: resolvedCurrency,
      };
      if (!uploadFile && input.imageUrl !== undefined) {
        updatePatch.image_url = safeExternalUrl ?? null;
        if (!safeExternalUrl) {
          updatePatch.image_path = null;
        } else if (input.imagePath !== undefined) {
          updatePatch.image_path = input.imagePath;
        }
      }

      const updated = await updateProductRowResilient(
        supabase,
        String(targetRow.id),
        { userId: user.id, companyId, isTeamWorkspace },
        updatePatch
      );
      if (updated.error || !updated.data) {
        return {
          ok: false,
          product: null,
          catalogueProduct: null,
          error: updated.error || 'Unable to update product.',
        };
      }
      targetRow = updated.data;
    }

    const productIdStr = String(targetRow.id);

    if (uploadFile) {
      const uploaded = await uploadProductImageInternal(
        supabase,
        user.id,
        productIdStr,
        uploadFile
      );
      if (!uploaded.ok) {
        // Avoid leaving an empty orphan row if this insert was strictly for this failed upload
        if (isBrandNewRow) {
          await supabase
            .from(PRODUCTS_TABLE)
            .delete()
            .eq('id', productIdStr)
            .eq(scopeCol, scopeVal);
        }
        return {
          ok: false,
          product: null,
          catalogueProduct: null,
          error: uploaded.error,
        };
      }

      const imgUpdated = await updateProductRowResilient(
        supabase,
        productIdStr,
        { userId: user.id, companyId, isTeamWorkspace },
        {
          image_path: uploaded.imagePath,
          image_url: uploaded.imageUrl,
        }
      );
      if (imgUpdated.error || !imgUpdated.data) {
        return {
          ok: false,
          product: null,
          catalogueProduct: null,
          error:
            imgUpdated.error ||
            'Image uploaded, but saving image URL on product failed.',
        };
      }
      targetRow = imgUpdated.data;
    }

    if (Array.isArray(input.catalogueIds)) {
      if (input.id) {
        const syncRes = await syncProductCatalogueLinks(
          productIdStr,
          input.catalogueIds
        );
        if (!syncRes.ok) {
          return {
            ok: false,
            product: null,
            catalogueProduct: null,
            error: syncRes.error || 'Product saved, but catalogue links failed.',
          };
        }
      } else if (input.catalogueIds.length > 0) {
        for (const catId of input.catalogueIds) {
          const linkRes = await addProductsToCatalogue(catId, [productIdStr]);
          if (!linkRes.ok) {
            return {
              ok: false,
              product: null,
              catalogueProduct: null,
              error:
                linkRes.error ||
                'Product saved, but linking to catalogue failed.',
            };
          }
        }
      }
    }

    const linkedCatIds = input.catalogueIds ?? [];
    const portalProduct = mapDbProductToPortalProduct(
      supabase,
      targetRow,
      linkedCatIds
    );
    const catalogueProduct = mapDbProductToCatalogueProduct(supabase, targetRow);

    return {
      ok: true,
      product: portalProduct,
      catalogueProduct,
      reusedExisting,
    };
  })().finally(() => {
    inFlightProductOps.delete(dedupeKey);
  });

  inFlightProductOps.set(dedupeKey, runSave);
  return runSave;
}

async function insertCatalogueProductLinksResilient(
  supabase: SupabaseClient,
  userId: string,
  links: Array<{ catalogue_id: string | number; product_id: string | number }>
): Promise<{ ok: boolean; error?: string }> {
  if (links.length === 0) return { ok: true };

  const rowsWithUser =
    catalogueProductsSupportsUserId !== false
      ? links.map((l) => ({ ...l, user_id: userId }))
      : links;

  let res = await supabase.from(CATALOGUE_PRODUCTS_TABLE).insert(rowsWithUser);

  if (
    res.error &&
    extractMissingColumnFromError(res.error) === 'user_id' &&
    catalogueProductsSupportsUserId !== false
  ) {
    catalogueProductsSupportsUserId = false;
    res = await supabase.from(CATALOGUE_PRODUCTS_TABLE).insert(links);
  }

  if (res.error) {
    return {
      ok: false,
      error:
        res.error.message || 'Unable to link products to catalogue in Supabase.',
    };
  }

  return { ok: true };
}

export async function addProductsToCatalogue(
  catalogueId: string,
  productIds: string[]
): Promise<LinkProductsResult> {
  const uniqueProductIds = Array.from(new Set(productIds.filter(Boolean)));
  if (uniqueProductIds.length === 0) {
    return { ok: true, linkedProductIds: [] };
  }

  const ctx = await resolveAuthenticatedMerchant(false);
  if (!ctx.ok) {
    return { ok: false, linkedProductIds: [], error: ctx.error };
  }

  const { supabase, user, companyId, isTeamWorkspace } = ctx;
  const scopeCol = isTeamWorkspace && companyId !== null ? 'company_id' : 'user_id';
  const scopeVal = isTeamWorkspace && companyId !== null ? companyId : user.id;

  // Verify workspace has access to the target catalogue
  const catRes = await supabase
    .from(CATALOGUES_TABLE)
    .select('id')
    .eq('id', catalogueId)
    .eq(scopeCol, scopeVal)
    .maybeSingle();

  if (catRes.error || !catRes.data) {
    return {
      ok: false,
      linkedProductIds: [],
      error:
        catRes.error?.message ||
        'Target catalogue not found for your merchant account.',
    };
  }

  // Verify workspace has access to the products being linked
  const ownedProdsRes = await supabase
    .from(PRODUCTS_TABLE)
    .select('id')
    .eq(scopeCol, scopeVal)
    .in('id', uniqueProductIds);

  if (ownedProdsRes.error) {
    return {
      ok: false,
      linkedProductIds: [],
      error: ownedProdsRes.error.message || 'Unable to verify selected products.',
    };
  }

  const ownedProductIds = new Set(
    ((ownedProdsRes.data ?? []) as Array<{ id: string | number }>).map((r) =>
      String(r.id)
    )
  );
  const validProductIds = uniqueProductIds.filter((pid) =>
    ownedProductIds.has(pid)
  );

  if (validProductIds.length === 0) {
    return { ok: true, linkedProductIds: [] };
  }

  const existingRes = await supabase
    .from(CATALOGUE_PRODUCTS_TABLE)
    .select('product_id')
    .eq('catalogue_id', catRes.data.id);

  if (existingRes.error) {
    return {
      ok: false,
      linkedProductIds: [],
      error:
        existingRes.error.message || 'Unable to check existing catalogue products.',
    };
  }

  const existingSet = new Set(
    ((existingRes.data ?? []) as Array<{ product_id: string | number }>).map(
      (r) => String(r.product_id)
    )
  );

  const missingIds = validProductIds.filter((pid) => !existingSet.has(pid));
  if (missingIds.length > 0) {
    const prodByStr = new Map(
      ((ownedProdsRes.data ?? []) as Array<{ id: string | number }>).map(
        (r) => [String(r.id), r.id]
      )
    );
    const linksToInsert = missingIds.map((pid) => ({
      catalogue_id: catRes.data!.id,
      product_id: prodByStr.get(pid) ?? pid,
    }));

    const inserted = await insertCatalogueProductLinksResilient(
      supabase,
      user.id,
      linksToInsert
    );
    if (!inserted.ok) {
      return {
        ok: false,
        linkedProductIds: [],
        error: inserted.error,
      };
    }
  }

  return { ok: true, linkedProductIds: validProductIds };
}

export async function removeProductFromCatalogue(
  catalogueId: string,
  productId: string
): Promise<{ ok: boolean; error?: string }> {
  const ctx = await resolveAuthenticatedMerchant(false);
  if (!ctx.ok) {
    return { ok: false, error: ctx.error };
  }

  const { supabase, user, companyId, isTeamWorkspace } = ctx;
  const scopeCol = isTeamWorkspace && companyId !== null ? 'company_id' : 'user_id';
  const scopeVal = isTeamWorkspace && companyId !== null ? companyId : user.id;

  const catRes = await supabase
    .from(CATALOGUES_TABLE)
    .select('id')
    .eq('id', catalogueId)
    .eq(scopeCol, scopeVal)
    .maybeSingle();

  if (catRes.error || !catRes.data) {
    return {
      ok: false,
      error: catRes.error?.message || 'Catalogue not found.',
    };
  }

  const delRes = await supabase
    .from(CATALOGUE_PRODUCTS_TABLE)
    .delete()
    .eq('catalogue_id', catRes.data.id)
    .eq('product_id', productId);

  if (delRes.error) {
    return {
      ok: false,
      error:
        delRes.error.message || 'Unable to remove product from catalogue.',
    };
  }

  return { ok: true };
}

export async function syncCatalogueProductLinks(
  catalogueId: string,
  desiredProductIds: string[]
): Promise<{ ok: boolean; error?: string }> {
  const ctx = await resolveAuthenticatedMerchant(false);
  if (!ctx.ok) {
    return { ok: false, error: ctx.error };
  }

  const { supabase, user, companyId, isTeamWorkspace } = ctx;
  const scopeCol = isTeamWorkspace && companyId !== null ? 'company_id' : 'user_id';
  const scopeVal = isTeamWorkspace && companyId !== null ? companyId : user.id;
  const catRes = await supabase
    .from(CATALOGUES_TABLE)
    .select('id')
    .eq('id', catalogueId)
    .eq(scopeCol, scopeVal)
    .maybeSingle();

  if (catRes.error || !catRes.data) {
    return { ok: false, error: catRes.error?.message || 'Catalogue not found.' };
  }

  const existingRes = await supabase
    .from(CATALOGUE_PRODUCTS_TABLE)
    .select('product_id')
    .eq('catalogue_id', catRes.data.id);

  if (existingRes.error) {
    return {
      ok: false,
      error:
        existingRes.error.message || 'Unable to inspect catalogue products.',
    };
  }

  const existingSet = new Set(
    ((existingRes.data ?? []) as Array<{ product_id: string | number }>).map(
      (r) => String(r.product_id)
    )
  );
  const desiredSet = new Set(desiredProductIds.map(String));

  const toRemove = Array.from(existingSet).filter((id) => !desiredSet.has(id));
  const toAdd = Array.from(desiredSet).filter((id) => !existingSet.has(id));

  if (toRemove.length > 0) {
    const delRes = await supabase
      .from(CATALOGUE_PRODUCTS_TABLE)
      .delete()
      .eq('catalogue_id', catRes.data.id)
      .in('product_id', toRemove);

    if (delRes.error) {
      return {
        ok: false,
        error:
          delRes.error.message || 'Unable to unlink removed catalogue products.',
      };
    }
  }

  if (toAdd.length > 0) {
    const addRes = await addProductsToCatalogue(catalogueId, toAdd);
    if (!addRes.ok) {
      return { ok: false, error: addRes.error };
    }
  }

  return { ok: true };
}

export async function syncProductCatalogueLinks(
  productId: string,
  desiredCatalogueIds: string[]
): Promise<{ ok: boolean; error?: string }> {
  const ctx = await resolveAuthenticatedMerchant(false);
  if (!ctx.ok) {
    return { ok: false, error: ctx.error };
  }

  const { supabase, user, companyId, isTeamWorkspace } = ctx;
  const scopeCol = isTeamWorkspace && companyId !== null ? 'company_id' : 'user_id';
  const scopeVal = isTeamWorkspace && companyId !== null ? companyId : user.id;

  const [ownedCatsRes, ownedProdRes] = await Promise.all([
    supabase.from(CATALOGUES_TABLE).select('id').eq(scopeCol, scopeVal),
    supabase
      .from(PRODUCTS_TABLE)
      .select('id')
      .eq('id', productId)
      .eq(scopeCol, scopeVal)
      .maybeSingle(),
  ]);

  if (ownedCatsRes.error || ownedProdRes.error || !ownedProdRes.data) {
    return {
      ok: false,
      error:
        ownedCatsRes.error?.message ||
        ownedProdRes.error?.message ||
        'Product or catalogues could not be verified.',
    };
  }

  const ownedCatById = new Map(
    ((ownedCatsRes.data ?? []) as Array<{ id: string | number }>).map((c) => [
      String(c.id),
      c.id,
    ])
  );

  const desiredSet = new Set(
    desiredCatalogueIds.map(String).filter((cid) => ownedCatById.has(cid))
  );

  const existingRes = await supabase
    .from(CATALOGUE_PRODUCTS_TABLE)
    .select('catalogue_id')
    .eq('product_id', ownedProdRes.data.id);

  if (existingRes.error) {
    return {
      ok: false,
      error:
        existingRes.error.message || 'Unable to inspect product catalogues.',
    };
  }

  const existingSet = new Set(
    ((existingRes.data ?? []) as Array<{ catalogue_id: string | number }>)
      .map((r) => String(r.catalogue_id))
      .filter((cid) => ownedCatById.has(cid))
  );

  const toRemove = Array.from(existingSet).filter((cid) => !desiredSet.has(cid));
  const toAdd = Array.from(desiredSet).filter((cid) => !existingSet.has(cid));

  if (toRemove.length > 0) {
    const delRes = await supabase
      .from(CATALOGUE_PRODUCTS_TABLE)
      .delete()
      .eq('product_id', ownedProdRes.data.id)
      .in(
        'catalogue_id',
        toRemove.map((cid) => ownedCatById.get(cid) ?? cid)
      );

    if (delRes.error) {
      return {
        ok: false,
        error:
          delRes.error.message || 'Unable to remove old catalogue assignments.',
      };
    }
  }

  if (toAdd.length > 0) {
    const linksToInsert = toAdd.map((cid) => ({
      catalogue_id: ownedCatById.get(cid) ?? cid,
      product_id: ownedProdRes.data!.id,
    }));
    const insertRes = await insertCatalogueProductLinksResilient(
      supabase,
      user.id,
      linksToInsert
    );
    if (!insertRes.ok) {
      return insertRes;
    }
  }

  return { ok: true };
}

export async function deleteMerchantProducts(
  productIds: string[]
): Promise<{ ok: boolean; deletedIds: string[]; error?: string }> {
  const uniqueIds = Array.from(new Set(productIds.filter(Boolean)));
  if (uniqueIds.length === 0) {
    return { ok: true, deletedIds: [] };
  }

  const ctx = await resolveAuthenticatedMerchant(false);
  if (!ctx.ok) {
    return { ok: false, deletedIds: [], error: ctx.error };
  }

  const { supabase, user, companyId, isTeamWorkspace } = ctx;
  const scopeCol = isTeamWorkspace && companyId !== null ? 'company_id' : 'user_id';
  const scopeVal = isTeamWorkspace && companyId !== null ? companyId : user.id;

  const ownedRes = await supabase
    .from(PRODUCTS_TABLE)
    .select('id, image_path')
    .eq(scopeCol, scopeVal)
    .in('id', uniqueIds);

  if (ownedRes.error) {
    return {
      ok: false,
      deletedIds: [],
      error: ownedRes.error.message || 'Unable to verify products for deletion.',
    };
  }

  const ownedRows = (ownedRes.data ?? []) as Array<{
    id: string | number;
    image_path?: string | null;
  }>;
  const ownedIds = ownedRows.map((r) => String(r.id));
  if (ownedIds.length === 0) {
    return { ok: true, deletedIds: [] };
  }

  const unlinkRes = await supabase
    .from(CATALOGUE_PRODUCTS_TABLE)
    .delete()
    .in('product_id', ownedIds);

  if (unlinkRes.error) {
    return {
      ok: false,
      deletedIds: [],
      error: unlinkRes.error.message || 'Unable to unlink product from catalogues.',
    };
  }

  const deleteRes = await supabase
    .from(PRODUCTS_TABLE)
    .delete()
    .eq(scopeCol, scopeVal)
    .in('id', ownedIds);

  if (deleteRes.error) {
    return {
      ok: false,
      deletedIds: [],
      error: deleteRes.error.message || 'Unable to delete product(s).',
    };
  }

  const ownedImagePaths = ownedRows
    .map((r) => (r.image_path ?? '').trim())
    .filter((p) => p.startsWith(`${user.id}/`));

  if (ownedImagePaths.length > 0) {
    await supabase.storage
      .from(PRODUCT_IMAGES_BUCKET)
      .remove(ownedImagePaths)
      .catch(() => {});
  }

  return { ok: true, deletedIds: ownedIds };
}

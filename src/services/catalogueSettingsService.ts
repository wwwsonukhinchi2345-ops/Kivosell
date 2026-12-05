import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseClient } from '../lib/supabase';
import type {
  CataloguePreferencesSettings,
  ProductSortOrder,
} from '../types/accountSettings';
import type { CatalogueItem, CatalogueProduct } from '../types/dashboard';
import { formatCatalogueDate } from '../utils/catalogueStorage';
import { fetchPublicCatalogue } from './cataloguesClient';
import { resolveAccessibleCompanyWorkspaces } from './teamAccessService';
import {
  CATALOGUES_TABLE,
  CATALOGUE_PRODUCTS_TABLE,
  PRODUCTS_TABLE,
  mapDbProductToCatalogueProduct,
  type SupabaseCatalogueProductRow,
  type SupabaseCatalogueRow,
  type SupabaseProductRow,
} from './supabaseCataloguesService';

export const STORE_SETTINGS_TABLE = 'store_settings';

export interface CatalogueSettingsData {
  // Mobile Settings fields (SettingsDetailScreens.tsx)
  showPrices: boolean;
  showSku: boolean;
  whatsappEnquiry: boolean;
  catalogueLayout: 'grid' | 'list';
  // Web Portal Settings fields (CataloguePreferencesSettings)
  defaultLayout: 'grid' | 'list';
  productsPerPage: number;
  defaultVisibility: 'published' | 'draft';
  productSorting: ProductSortOrder;
  displayProductCount: boolean;
  displayProductPrices: boolean;
}

export const DEFAULT_CATALOGUE_SETTINGS: CatalogueSettingsData = {
  showPrices: true,
  showSku: true,
  whatsappEnquiry: true,
  catalogueLayout: 'grid',
  defaultLayout: 'grid',
  productsPerPage: 24,
  defaultVisibility: 'published',
  productSorting: 'newest',
  displayProductCount: true,
  displayProductPrices: true,
};

export interface StoreSettingsRow {
  company_id: number;
  user_id: string;
  settings: Record<string, unknown> | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface FetchCatalogueSettingsResult {
  ok: boolean;
  settings: CatalogueSettingsData;
  companyId?: number;
  userId?: string;
  unauthenticated?: boolean;
  notConfigured?: boolean;
  error?: string;
}

export interface SaveCatalogueSettingsResult {
  ok: boolean;
  settings: CatalogueSettingsData;
  companyId?: number;
  error?: string;
}

export interface PublicCatalogueWithSettingsResult {
  businessName: string;
  catalogue: CatalogueItem;
  catalogueSettings: CatalogueSettingsData;
  companyId?: number | null;
}

const VALID_SORT_ORDERS: readonly ProductSortOrder[] = [
  'newest',
  'price-low-high',
  'price-high-low',
  'name-az',
];

const VALID_PER_PAGE = [12, 24, 48, 96] as const;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function normalizeLayout(value: unknown): 'grid' | 'list' | undefined {
  if (value === 'grid' || value === 'list') return value;
  return undefined;
}

function normalizeVisibility(value: unknown): 'published' | 'draft' | undefined {
  if (value === 'published' || value === 'draft') return value;
  return undefined;
}

function normalizeSortOrder(value: unknown): ProductSortOrder | undefined {
  if (
    typeof value === 'string' &&
    (VALID_SORT_ORDERS as readonly string[]).includes(value)
  ) {
    return value as ProductSortOrder;
  }
  return undefined;
}

function normalizeProductsPerPage(value: unknown): number | undefined {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return undefined;
  if ((VALID_PER_PAGE as readonly number[]).includes(num)) return num;
  return Math.min(96, Math.max(1, Math.round(num)));
}

export function normalizeCatalogueSettings(
  raw?: unknown,
  patch?: Partial<CatalogueSettingsData>
): CatalogueSettingsData {
  const base = isPlainObject(raw) ? raw : {};

  const baseShowPrices =
    typeof base.showPrices === 'boolean'
      ? base.showPrices
      : typeof base.displayProductPrices === 'boolean'
        ? base.displayProductPrices
        : DEFAULT_CATALOGUE_SETTINGS.showPrices;

  let showPrices = baseShowPrices;
  if (typeof patch?.showPrices === 'boolean' && typeof patch?.displayProductPrices === 'boolean') {
    showPrices = patch.displayProductPrices;
  } else if (typeof patch?.showPrices === 'boolean') {
    showPrices = patch.showPrices;
  } else if (typeof patch?.displayProductPrices === 'boolean') {
    showPrices = patch.displayProductPrices;
  }

  const baseLayout =
    normalizeLayout(base.catalogueLayout) ??
    normalizeLayout(base.defaultLayout) ??
    DEFAULT_CATALOGUE_SETTINGS.catalogueLayout;

  const patchLayout =
    normalizeLayout(patch?.defaultLayout) ?? normalizeLayout(patch?.catalogueLayout);
  const catalogueLayout = patchLayout ?? baseLayout;

  const showSku =
    typeof patch?.showSku === 'boolean'
      ? patch.showSku
      : typeof base.showSku === 'boolean'
        ? base.showSku
        : DEFAULT_CATALOGUE_SETTINGS.showSku;

  const whatsappEnquiry =
    typeof patch?.whatsappEnquiry === 'boolean'
      ? patch.whatsappEnquiry
      : typeof base.whatsappEnquiry === 'boolean'
        ? base.whatsappEnquiry
        : DEFAULT_CATALOGUE_SETTINGS.whatsappEnquiry;

  const productsPerPage =
    normalizeProductsPerPage(patch?.productsPerPage) ??
    normalizeProductsPerPage(base.productsPerPage) ??
    DEFAULT_CATALOGUE_SETTINGS.productsPerPage;

  const defaultVisibility =
    normalizeVisibility(patch?.defaultVisibility) ??
    normalizeVisibility(base.defaultVisibility) ??
    DEFAULT_CATALOGUE_SETTINGS.defaultVisibility;

  const productSorting =
    normalizeSortOrder(patch?.productSorting) ??
    normalizeSortOrder(base.productSorting) ??
    DEFAULT_CATALOGUE_SETTINGS.productSorting;

  const displayProductCount =
    typeof patch?.displayProductCount === 'boolean'
      ? patch.displayProductCount
      : typeof base.displayProductCount === 'boolean'
        ? base.displayProductCount
        : DEFAULT_CATALOGUE_SETTINGS.displayProductCount;

  return {
    showPrices,
    showSku,
    whatsappEnquiry,
    catalogueLayout,
    defaultLayout: catalogueLayout,
    productsPerPage,
    defaultVisibility,
    productSorting,
    displayProductCount,
    displayProductPrices: showPrices,
  };
}

export function toPortalCataloguePreferences(
  settings: CatalogueSettingsData
): CataloguePreferencesSettings {
  return {
    defaultLayout: settings.defaultLayout,
    productsPerPage: settings.productsPerPage,
    defaultVisibility: settings.defaultVisibility,
    productSorting: settings.productSorting,
    displayProductCount: settings.displayProductCount,
    displayProductPrices: settings.displayProductPrices,
  };
}

export function extractCatalogueSettingsFromStoreRow(
  settingsJson: unknown
): CatalogueSettingsData {
  if (!isPlainObject(settingsJson)) {
    return { ...DEFAULT_CATALOGUE_SETTINGS };
  }
  return normalizeCatalogueSettings(settingsJson.catalogue);
}

export async function fetchOwnCatalogueSettings(): Promise<FetchCatalogueSettingsResult> {
  const supabase = await getSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      settings: { ...DEFAULT_CATALOGUE_SETTINGS },
      notConfigured: true,
      error:
        'Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.',
    };
  }

  const accessCtx = await resolveAccessibleCompanyWorkspaces();
  if (!accessCtx.ok || !accessCtx.userId) {
    return {
      ok: false,
      settings: { ...DEFAULT_CATALOGUE_SETTINGS },
      unauthenticated: accessCtx.unauthenticated,
      error:
        accessCtx.error ||
        'Please sign in with your Supabase account to load catalogue settings.',
    };
  }

  if (!accessCtx.activeWorkspace) {
    return {
      ok: false,
      settings: { ...DEFAULT_CATALOGUE_SETTINGS },
      userId: accessCtx.userId,
      error:
        'No Company Profile found for your account. Please save your company profile first.',
    };
  }

  const companyId = accessCtx.activeWorkspace.companyId;
  const userId = accessCtx.userId;
  const isOwner = accessCtx.activeWorkspace.isOwner;

  let query = supabase
    .from(STORE_SETTINGS_TABLE)
    .select('company_id, user_id, settings, created_at, updated_at')
    .eq('company_id', companyId);

  if (isOwner) {
    query = query.eq('user_id', userId);
  }

  const { data, error } = await query.maybeSingle();

  if (error) {
    return {
      ok: false,
      settings: { ...DEFAULT_CATALOGUE_SETTINGS },
      companyId,
      userId,
      error: error.message || 'Unable to load catalogue settings from Supabase.',
    };
  }

  const row = (data as unknown as StoreSettingsRow | null) ?? null;
  const parsed = extractCatalogueSettingsFromStoreRow(row?.settings ?? null);

  return {
    ok: true,
    settings: parsed,
    companyId,
    userId,
  };
}

export async function saveOwnCatalogueSettings(
  patch: Partial<CatalogueSettingsData>
): Promise<SaveCatalogueSettingsResult> {
  const supabase = await getSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      settings: normalizeCatalogueSettings(undefined, patch),
      error:
        'Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.',
    };
  }

  const accessCtx = await resolveAccessibleCompanyWorkspaces();
  if (!accessCtx.ok || !accessCtx.userId) {
    return {
      ok: false,
      settings: normalizeCatalogueSettings(undefined, patch),
      error:
        accessCtx.error ||
        'Authentication required to save catalogue settings.',
    };
  }

  if (!accessCtx.activeWorkspace) {
    return {
      ok: false,
      settings: normalizeCatalogueSettings(undefined, patch),
      error:
        'No Company Profile found for your account. Please save your company profile first.',
    };
  }

  const companyId = accessCtx.activeWorkspace.companyId;
  const userId = accessCtx.userId;
  const isOwner = accessCtx.activeWorkspace.isOwner;

  let existingQuery = supabase
    .from(STORE_SETTINGS_TABLE)
    .select('company_id, user_id, settings')
    .eq('company_id', companyId);
  if (isOwner) {
    existingQuery = existingQuery.eq('user_id', userId);
  }
  const existingRes = await existingQuery.maybeSingle();

  if (existingRes.error) {
    return {
      ok: false,
      settings: normalizeCatalogueSettings(undefined, patch),
      companyId,
      error:
        existingRes.error.message ||
        'Unable to verify existing store settings in Supabase.',
    };
  }

  const existingRow =
    (existingRes.data as unknown as StoreSettingsRow | null) ?? null;
  const existingSettingsObj = isPlainObject(existingRow?.settings)
    ? existingRow.settings
    : {};
  const nextCatalogue = normalizeCatalogueSettings(
    existingSettingsObj.catalogue,
    patch
  );

  const mergedSettings: Record<string, unknown> = {
    ...existingSettingsObj,
    catalogue: nextCatalogue,
  };
  const nowIso = new Date().toISOString();

  if (existingRow) {
    let updateQuery = supabase
      .from(STORE_SETTINGS_TABLE)
      .update({
        settings: mergedSettings,
        updated_at: nowIso,
      })
      .eq('company_id', companyId);
    if (isOwner) {
      updateQuery = updateQuery.eq('user_id', userId);
    }
    const updateRes = await updateQuery
      .select('company_id, user_id, settings')
      .single();

    if (updateRes.error || !updateRes.data) {
      return {
        ok: false,
        settings: nextCatalogue,
        companyId,
        error:
          updateRes.error?.message ||
          'Unable to update catalogue settings in Supabase.',
      };
    }

    const updatedRow = updateRes.data as unknown as StoreSettingsRow;
    return {
      ok: true,
      settings: extractCatalogueSettingsFromStoreRow(updatedRow.settings),
      companyId,
    };
  }

  const insertRes = await supabase
    .from(STORE_SETTINGS_TABLE)
    .insert({
      company_id: companyId,
      user_id: userId,
      settings: mergedSettings,
      updated_at: nowIso,
    })
    .select('company_id, user_id, settings')
    .single();

  if (insertRes.error && insertRes.error.code === '23505') {
    // Concurrent insert occurred for this company_id; re-read and update
    let retryQuery = supabase
      .from(STORE_SETTINGS_TABLE)
      .select('company_id, user_id, settings')
      .eq('company_id', companyId);
    if (isOwner) {
      retryQuery = retryQuery.eq('user_id', userId);
    }
    const retryExisting = await retryQuery.maybeSingle();

    if (retryExisting.error || !retryExisting.data) {
      return {
        ok: false,
        settings: nextCatalogue,
        companyId,
        error:
          retryExisting.error?.message ||
          'Unable to save catalogue settings for your company.',
      };
    }

    const retryRow = retryExisting.data as unknown as StoreSettingsRow;
    const retrySettingsObj = isPlainObject(retryRow.settings)
      ? retryRow.settings
      : {};
    const retryMerged: Record<string, unknown> = {
      ...retrySettingsObj,
      catalogue: normalizeCatalogueSettings(retrySettingsObj.catalogue, patch),
    };

    let retryUpdateQuery = supabase
      .from(STORE_SETTINGS_TABLE)
      .update({
        settings: retryMerged,
        updated_at: new Date().toISOString(),
      })
      .eq('company_id', companyId);
    if (isOwner) {
      retryUpdateQuery = retryUpdateQuery.eq('user_id', userId);
    }
    const retryUpdate = await retryUpdateQuery
      .select('company_id, user_id, settings')
      .single();

    if (retryUpdate.error || !retryUpdate.data) {
      return {
        ok: false,
        settings: nextCatalogue,
        companyId,
        error:
          retryUpdate.error?.message ||
          'Unable to save catalogue settings in Supabase.',
      };
    }

    const savedRetry = retryUpdate.data as unknown as StoreSettingsRow;
    return {
      ok: true,
      settings: extractCatalogueSettingsFromStoreRow(savedRetry.settings),
      companyId,
    };
  }

  if (insertRes.error || !insertRes.data) {
    return {
      ok: false,
      settings: nextCatalogue,
      companyId,
      error:
        insertRes.error?.message ||
        'Unable to create store settings record in Supabase.',
    };
  }

  const insertedRow = insertRes.data as unknown as StoreSettingsRow;
  return {
    ok: true,
    settings: extractCatalogueSettingsFromStoreRow(insertedRow.settings),
    companyId,
  };
}

export async function fetchPublicCatalogueSettingsByCompanyId(
  companyId: number | string
): Promise<CatalogueSettingsData> {
  const supabase = await getSupabaseClient();
  if (!supabase) return { ...DEFAULT_CATALOGUE_SETTINGS };

  const numericId = Number(companyId);
  if (!Number.isFinite(numericId) || numericId <= 0) {
    return { ...DEFAULT_CATALOGUE_SETTINGS };
  }

  const { data, error } = await supabase
    .from(STORE_SETTINGS_TABLE)
    .select('settings')
    .eq('company_id', numericId)
    .maybeSingle();

  if (error || !data) {
    return { ...DEFAULT_CATALOGUE_SETTINGS };
  }

  return extractCatalogueSettingsFromStoreRow(
    (data as { settings?: unknown }).settings
  );
}

async function fetchSupabaseCatalogueByIdPublic(
  supabase: SupabaseClient,
  catalogueId: string
): Promise<PublicCatalogueWithSettingsResult | null> {
  const trimmed = catalogueId.trim();
  const looksLikeId =
    /^\d+$/.test(trimmed) ||
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      trimmed
    );
  if (!looksLikeId) return null;

  const catRes = await supabase
    .from(CATALOGUES_TABLE)
    .select('id, user_id, company_id, title, created_at, updated_at, is_published')
    .eq('id', trimmed)
    .maybeSingle();

  if (catRes.error || !catRes.data) {
    return null;
  }

  const catRow = catRes.data as SupabaseCatalogueRow;
  const joinRes = await supabase
    .from(CATALOGUE_PRODUCTS_TABLE)
    .select('product_id')
    .eq('catalogue_id', catRow.id);

  const productIds = Array.from(
    new Set(
      ((joinRes.data ?? []) as SupabaseCatalogueProductRow[]).map((r) =>
        String(r.product_id)
      )
    )
  );

  let linkedProducts: CatalogueProduct[] = [];
  if (productIds.length > 0) {
    const prodRes = await supabase
      .from(PRODUCTS_TABLE)
      .select('*')
      .in('id', productIds)
      .order('created_at', { ascending: false });

    if (!prodRes.error && prodRes.data) {
      const byId = new Map(
        (prodRes.data as SupabaseProductRow[]).map((p) => [String(p.id), p])
      );
      linkedProducts = productIds
        .map((pid) => byId.get(pid))
        .filter((p): p is SupabaseProductRow => Boolean(p))
        .map((p) => mapDbProductToCatalogueProduct(supabase, p));
    }
  }

  const companyIdNum =
    catRow.company_id !== null && catRow.company_id !== undefined
      ? Number(catRow.company_id)
      : null;

  let businessName = 'KivoSell Store';
  if (companyIdNum && Number.isFinite(companyIdNum)) {
    const compRes = await supabase
      .from('Companies')
      .select('company_name')
      .eq('id', companyIdNum)
      .maybeSingle();

    const fetchedName = (
      (compRes.data as { company_name?: string | null } | null)?.company_name ??
      ''
    ).trim();
    if (fetchedName) {
      businessName = fetchedName;
    }
  }

  // Public catalogue rendering must never fall back to the current viewer's
  // private workspace settings when the catalogue has no company association.
  const catalogueSettings =
    companyIdNum !== null && Number.isFinite(companyIdNum)
      ? await fetchPublicCatalogueSettingsByCompanyId(companyIdNum)
      : { ...DEFAULT_CATALOGUE_SETTINGS };

  const updatedDate = catRow.updated_at || catRow.created_at;
  const parsedDate = updatedDate ? new Date(updatedDate) : new Date();
  const coverImage = linkedProducts.find((p) => p.image)?.image;

  const catalogue: CatalogueItem = {
    id: String(catRow.id),
    name: (catRow.title ?? '').trim() || 'Catalogue',
    coverImage,
    createdAt: catRow.created_at || undefined,
    lastOpenedDate: Number.isNaN(parsedDate.getTime())
      ? formatCatalogueDate()
      : formatCatalogueDate(parsedDate),
    productCount: linkedProducts.length,
    visitorCount: 0,
    enquiryCount: 0,
    visibility: catRow.is_published === true ? 'published' : 'draft',
    isPublishedToHomepage: catRow.is_published === true,
    products: linkedProducts,
  };

  return {
    businessName,
    catalogue,
    catalogueSettings,
    companyId: companyIdNum,
  };
}

export async function fetchPublicCatalogueWithSettings(
  slug: string
): Promise<PublicCatalogueWithSettingsResult> {
  const supabase = await getSupabaseClient();
  if (supabase) {
    const fromSupabase = await fetchSupabaseCatalogueByIdPublic(supabase, slug);
    if (fromSupabase) {
      return fromSupabase;
    }
  }

  const res = await fetchPublicCatalogue(slug);
  // The legacy public API does not identify the catalogue owner's settings
  // record. Never apply the current viewer's private workspace settings here.
  return {
    businessName: res.businessName || 'KivoSell Store',
    catalogue: res.catalogue,
    catalogueSettings: { ...DEFAULT_CATALOGUE_SETTINGS },
    companyId: null,
  };
}

export function applyCatalogueSettingsToProducts(
  products: CatalogueProduct[],
  settings: CatalogueSettingsData,
  requestedPage: number = 1
): {
  sortedProducts: CatalogueProduct[];
  pagedProducts: CatalogueProduct[];
  totalPages: number;
  currentPage: number;
  perPage: number;
} {
  const sorted = [...products];
  switch (settings.productSorting) {
    case 'price-low-high':
      sorted.sort((a, b) => (Number(a.price) || 0) - (Number(b.price) || 0));
      break;
    case 'price-high-low':
      sorted.sort((a, b) => (Number(b.price) || 0) - (Number(a.price) || 0));
      break;
    case 'name-az':
      sorted.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
      break;
    case 'newest':
    default:
      break;
  }

  const perPage = Math.max(1, Number(settings.productsPerPage) || 24);
  const totalPages = Math.max(1, Math.ceil(sorted.length / perPage));
  const currentPage = Math.min(totalPages, Math.max(1, Math.floor(requestedPage)));
  const start = (currentPage - 1) * perPage;
  const pagedProducts = sorted.slice(start, start + perPage);

  return {
    sortedProducts: sorted,
    pagedProducts,
    totalPages,
    currentPage,
    perPage,
  };
}

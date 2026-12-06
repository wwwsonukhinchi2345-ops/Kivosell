import { getSupabaseClient } from '../lib/supabase';
import type { CompanyDetailsData } from '../types/settings';
import type { StoreState } from '../types/store';
import type {
  StoreBuilderConfig,
  StoreBuilderPersistedState,
  StorePublicationStatus,
} from '../types/storeBuilder';
import { sanitizeStoreSlug } from '../utils/storeBuilderStorage';
import { STORE_SETTINGS_TABLE } from './catalogueSettingsService';
import {
  updateOwnCompanyProfile,
  type CompanyEditablePatch,
  type CompanyRecord,
} from './companiesService';
import { resolveAccessibleCompanyWorkspaces } from './teamAccessService';

export const PUBLIC_STOREFRONT_SETTINGS_TABLE = 'public_storefront_settings';

export interface PublicStorefrontSettingsRow {
  company_id: number;
  user_id: string;
  public_slug: string | null;
  is_published: boolean | null;
  store_title: string | null;
  store_description: string | null;
  seo_title: string | null;
  seo_description: string | null;
  published_config?: Record<string, unknown> | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface StoreBuilderRemoteSnapshot {
  publicationStatus?: StorePublicationStatus;
  savedConfig?: StoreBuilderConfig;
  publishedConfig?: StoreBuilderConfig | null;
  lastSavedAt?: string;
  lastPublishedAt?: string | null;
}

export interface StoreAppRemoteSnapshot {
  domain?: string;
  publishedCatalogueIds?: string[];
  appEnabled?: boolean;
  appName?: string;
  appInstallBanner?: boolean;
  appPushAlerts?: boolean;
  selectedThemeId?: StoreState['selectedThemeId'];
  accentColor?: string;
  headerStyle?: StoreState['headerStyle'];
  showStoreBanner?: boolean;
  siteMenuItems?: StoreState['siteMenuItems'];
  heroTitle?: string;
  heroSubtitle?: string;
  showFeaturedCatalogues?: boolean;
  showNewArrivals?: boolean;
  showAboutSection?: boolean;
  showWhatsappButton?: boolean;
  storeLanguage?: string;
  cataloguePrivacyMode?: StoreState['cataloguePrivacyMode'];
  requireBuyerApproval?: boolean;
  showMetalRatesOnStore?: boolean;
  productOptions?: StoreState['productOptions'];
  customFields?: StoreState['customFields'];
  metalRates?: StoreState['metalRates'];
  productTypes?: StoreState['productTypes'];
  generalSettings?: Record<string, unknown>;
}

export interface FetchStoreSyncResult {
  ok: boolean;
  company: CompanyRecord | null;
  email: string;
  userId?: string;
  companyId?: number;
  rawSettings: Record<string, unknown> | null;
  storeBuilderSnapshot: StoreBuilderRemoteSnapshot | null;
  storeAppSnapshot: StoreAppRemoteSnapshot | null;
  publicStorefront: PublicStorefrontSettingsRow | null;
  unauthenticated?: boolean;
  notConfigured?: boolean;
  error?: string;
}

export interface SaveStoreSyncInput {
  storeBuilderSnapshot?: StoreBuilderRemoteSnapshot;
  storeAppSnapshot?: Partial<StoreAppRemoteSnapshot>;
  accountGeneral?: Record<string, unknown>;
  publicStorefrontPatch?: {
    public_slug?: string;
    is_published?: boolean;
    store_title?: string;
    store_description?: string;
    seo_title?: string;
    seo_description?: string;
    published_config?: Record<string, unknown> | null;
  };
  companyPatch?: CompanyEditablePatch;
}

export interface SaveStoreSyncResult {
  ok: boolean;
  company?: CompanyRecord | null;
  rawSettings?: Record<string, unknown> | null;
  publicStorefront?: PublicStorefrontSettingsRow | null;
  unauthenticated?: boolean;
  notConfigured?: boolean;
  error?: string;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Extracts normalized store slug from either a bare slug ("acme-mart") or a
 * full store domain ("acme-mart.kivosell.store").
 */
export function normalizePublicSlugFromDomainOrSlug(
  value: string | null | undefined,
  fallbackName?: string
): string {
  const raw = (value ?? '').trim().toLowerCase();
  const withoutProtocol = raw.replace(/^https?:\/\//, '').split('/')[0] ?? '';
  const basePart = withoutProtocol.endsWith('.kivosell.store')
    ? withoutProtocol.slice(0, -'.kivosell.store'.length)
    : withoutProtocol.split('.')[0] || withoutProtocol;
  return sanitizeStoreSlug(basePart || fallbackName || 'my-kivosell-store');
}

/**
 * Strict public allowlist. The complete StoreBuilderConfig is private and must
 * never be copied into the anonymously readable storefront table.
 */
export function buildSafePublishedStorefrontConfig(config: StoreBuilderConfig): Record<string, unknown> {
  const p = config.profile;
  const links = (value: StoreBuilderConfig['profile']['socialLinks']) => ({
    instagram: value.instagram, facebook: value.facebook, youtube: value.youtube,
    linkedin: value.linkedin, website: value.website,
  });
  return {
    profile: {
      storeName: p.storeName, businessName: p.businessName,
      storeLogoUrl: p.storeLogoUrl, storeBannerUrl: p.storeBannerUrl,
      businessDescription: p.businessDescription, contactPhone: p.contactPhone,
      whatsappNumber: p.whatsappNumber, businessEmail: p.businessEmail,
      businessAddress: p.businessAddress, city: p.city, state: p.state,
      postalCode: p.postalCode, socialLinks: links(p.socialLinks),
    },
    domain: { storeSlug: sanitizeStoreSlug(config.domain.storeSlug) },
    theme: {
      themeId: config.theme.themeId, primaryColor: config.theme.primaryColor,
      secondaryColor: config.theme.secondaryColor, backgroundColor: config.theme.backgroundColor,
      textColor: config.theme.textColor, buttonStyle: config.theme.buttonStyle,
      borderRadius: config.theme.borderRadius, fontFamily: config.theme.fontFamily,
      headerStyle: config.theme.headerStyle, productCardStyle: config.theme.productCardStyle,
    },
    homepageSections: config.homepageSections.map((x) => ({
      id: x.id, type: x.type, label: x.label, enabled: x.enabled,
      isRequired: x.isRequired, heading: x.heading, subheading: x.subheading,
      description: x.description, imageUrl: x.imageUrl, ctaLabel: x.ctaLabel,
      ctaTarget: x.ctaTarget, badgeText: x.badgeText, highlights: x.highlights,
    })),
    catalogueDisplay: {
      layout: config.catalogueDisplay.layout, columns: config.catalogueDisplay.columns,
      showProductCount: config.catalogueDisplay.showProductCount,
      cardStyle: config.catalogueDisplay.cardStyle,
      hiddenCatalogueIds: [...config.catalogueDisplay.hiddenCatalogueIds],
      featuredCatalogueIds: [...config.catalogueDisplay.featuredCatalogueIds],
      catalogueOrderIds: [...config.catalogueDisplay.catalogueOrderIds],
    },
    productDisplay: {
      layout: config.productDisplay.layout, productsPerRow: config.productDisplay.productsPerRow,
      imageRatio: config.productDisplay.imageRatio, showPrice: config.productDisplay.showPrice,
      showDescription: config.productDisplay.showDescription, showSku: config.productDisplay.showSku,
      cardStyle: config.productDisplay.cardStyle,
      featuredProductIds: [...config.productDisplay.featuredProductIds],
      newArrivalProductIds: [...config.productDisplay.newArrivalProductIds],
      bestSellerProductIds: [...config.productDisplay.bestSellerProductIds],
    },
    navigationMenu: config.navigationMenu.map((x) => ({
      id: x.id, label: x.label, linkType: x.linkType, target: x.target,
      enabled: x.enabled, openInNewTab: x.openInNewTab,
    })),
    footer: {
      logoUrl: config.footer.logoUrl, businessDescription: config.footer.businessDescription,
      contactPhone: config.footer.contactPhone, email: config.footer.email,
      address: config.footer.address, socialLinks: links(config.footer.socialLinks),
      quickLinks: config.footer.quickLinks.map((x) => ({ id: x.id, label: x.label, target: x.target })),
      copyrightText: config.footer.copyrightText, backgroundColor: config.footer.backgroundColor,
      textColor: config.footer.textColor,
    },
    pages: config.pages.filter((x) => x.isPublished).map((x) => ({
      id: x.id, title: x.title, slug: x.slug, content: x.content,
      isPublished: true, isDefault: x.isDefault, isDraftPlaceholder: false, updatedAt: x.updatedAt,
    })),
    seo: {
      seoTitle: config.seo.seoTitle, metaDescription: config.seo.metaDescription,
      keywords: config.seo.keywords, socialSharingImageUrl: config.seo.socialSharingImageUrl,
      storeSlug: sanitizeStoreSlug(config.seo.storeSlug), allowIndexing: config.seo.allowIndexing,
    },
  };
}

export function buildPublicStorefrontPatchFromConfig(
  config: StoreBuilderConfig,
  publicationStatus: StorePublicationStatus
): NonNullable<SaveStoreSyncInput['publicStorefrontPatch']> {
  const slug = sanitizeStoreSlug(
    config.domain.storeSlug || config.seo.storeSlug || config.profile.storeName
  );
  return {
    public_slug: slug,
    is_published: publicationStatus === 'published',
    store_title:
      config.profile.storeName.trim() ||
      config.profile.businessName.trim() ||
      'KivoSell Store',
    store_description: config.profile.businessDescription.trim(),
    seo_title:
      config.seo.seoTitle.trim() ||
      config.profile.storeName.trim() ||
      config.profile.businessName.trim(),
    seo_description:
      config.seo.metaDescription.trim() ||
      config.profile.businessDescription.trim(),
    published_config: publicationStatus === 'published'
      ? buildSafePublishedStorefrontConfig(config)
      : null,
  };
}

export function applyRemoteSyncToStoreBuilderState(
  localState: StoreBuilderPersistedState,
  syncRes: FetchStoreSyncResult
): StoreBuilderPersistedState {
  const remoteBuilder = syncRes.storeBuilderSnapshot;
  const remotePub = syncRes.publicStorefront;
  const company = syncRes.company;

  const baseConfig = remoteBuilder?.savedConfig
    ? {
        ...localState.savedConfig,
        ...remoteBuilder.savedConfig,
        profile: {
          ...localState.savedConfig.profile,
          ...(remoteBuilder.savedConfig.profile ?? {}),
          socialLinks: {
            ...localState.savedConfig.profile.socialLinks,
            ...(remoteBuilder.savedConfig.profile?.socialLinks ?? {}),
          },
        },
        domain: {
          ...localState.savedConfig.domain,
          ...(remoteBuilder.savedConfig.domain ?? {}),
        },
        theme: {
          ...localState.savedConfig.theme,
          ...(remoteBuilder.savedConfig.theme ?? {}),
        },
        catalogueDisplay: {
          ...localState.savedConfig.catalogueDisplay,
          ...(remoteBuilder.savedConfig.catalogueDisplay ?? {}),
        },
        productDisplay: {
          ...localState.savedConfig.productDisplay,
          ...(remoteBuilder.savedConfig.productDisplay ?? {}),
        },
        footer: {
          ...localState.savedConfig.footer,
          ...(remoteBuilder.savedConfig.footer ?? {}),
          socialLinks: {
            ...localState.savedConfig.footer.socialLinks,
            ...(remoteBuilder.savedConfig.footer?.socialLinks ?? {}),
          },
        },
        seo: {
          ...localState.savedConfig.seo,
          ...(remoteBuilder.savedConfig.seo ?? {}),
        },
      }
    : localState.savedConfig;

  const resolvedCompanyName =
    company?.company_name?.trim() || baseConfig.profile.businessName;
  const resolvedSlug = sanitizeStoreSlug(
    remotePub?.public_slug ||
      (company?.domain
        ? normalizePublicSlugFromDomainOrSlug(company.domain, resolvedCompanyName)
        : '') ||
      baseConfig.domain.storeSlug
  );

  const hydratedConfig: StoreBuilderConfig = {
    ...baseConfig,
    profile: {
      ...baseConfig.profile,
      businessName: resolvedCompanyName || baseConfig.profile.businessName,
      storeName:
        remotePub?.store_title?.trim() ||
        baseConfig.profile.storeName ||
        resolvedCompanyName,
      storeLogoUrl:
        company?.logo_url?.trim() || baseConfig.profile.storeLogoUrl,
      businessDescription:
        remotePub?.store_description?.trim() ||
        company?.about_you?.trim() ||
        baseConfig.profile.businessDescription,
      contactPhone:
        company?.phone_number?.trim() || baseConfig.profile.contactPhone,
      whatsappNumber:
        company?.whatsapp_business_number?.trim() ||
        baseConfig.profile.whatsappNumber,
      businessEmail: syncRes.email || baseConfig.profile.businessEmail,
      businessAddress:
        company?.address?.trim() || baseConfig.profile.businessAddress,
      socialLinks: {
        ...baseConfig.profile.socialLinks,
        instagram:
          company?.instagram?.trim() || baseConfig.profile.socialLinks.instagram,
        facebook:
          company?.facebook_page?.trim() ||
          baseConfig.profile.socialLinks.facebook,
        youtube:
          company?.youtube_channel?.trim() ||
          baseConfig.profile.socialLinks.youtube,
        website:
          company?.website_url?.trim() || baseConfig.profile.socialLinks.website,
      },
    },
    domain: {
      ...baseConfig.domain,
      storeSlug: resolvedSlug,
    },
    seo: {
      ...baseConfig.seo,
      storeSlug: resolvedSlug,
      seoTitle: remotePub?.seo_title?.trim() || baseConfig.seo.seoTitle,
      metaDescription:
        remotePub?.seo_description?.trim() || baseConfig.seo.metaDescription,
    },
  };

  const publicationStatus: StorePublicationStatus =
    typeof remotePub?.is_published === 'boolean'
      ? remotePub.is_published
        ? 'published'
        : 'unpublished'
      : remoteBuilder?.publicationStatus === 'published'
        ? 'published'
        : localState.publicationStatus;

  return {
    ...localState,
    publicationStatus,
    savedConfig: hydratedConfig,
    publishedConfig:
      remoteBuilder?.publishedConfig !== undefined
        ? remoteBuilder.publishedConfig
        : publicationStatus === 'published'
          ? hydratedConfig
          : localState.publishedConfig,
    lastSavedAt: remoteBuilder?.lastSavedAt || localState.lastSavedAt,
    lastPublishedAt:
      remoteBuilder?.lastPublishedAt ?? localState.lastPublishedAt,
  };
}

export async function fetchOwnStoreSyncState(): Promise<FetchStoreSyncResult> {
  const supabase = await getSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      company: null,
      email: '',
      rawSettings: null,
      storeBuilderSnapshot: null,
      storeAppSnapshot: null,
      publicStorefront: null,
      notConfigured: true,
      error:
        'Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.',
    };
  }

  const accessCtx = await resolveAccessibleCompanyWorkspaces();
  if (!accessCtx.ok || !accessCtx.userId) {
    return {
      ok: false,
      company: null,
      email: accessCtx.email || '',
      rawSettings: null,
      storeBuilderSnapshot: null,
      storeAppSnapshot: null,
      publicStorefront: null,
      unauthenticated: accessCtx.unauthenticated,
      error: accessCtx.error || 'No authenticated Supabase user session.',
    };
  }

  if (!accessCtx.activeWorkspace) {
    return {
      ok: false,
      company: null,
      email: accessCtx.email,
      userId: accessCtx.userId,
      rawSettings: null,
      storeBuilderSnapshot: null,
      storeAppSnapshot: null,
      publicStorefront: null,
      error: 'No company profile found for your account yet.',
    };
  }

  const companyId = accessCtx.activeWorkspace.companyId;
  const activeCompanyRecord = accessCtx.activeWorkspace.companyRecord;
  const userId = accessCtx.userId;
  const isOwner = accessCtx.activeWorkspace.isOwner;

  let storeSettingsQuery = supabase
    .from(STORE_SETTINGS_TABLE)
    .select('company_id, user_id, settings, created_at, updated_at')
    .eq('company_id', companyId);
  let publicStoreQuery = supabase
    .from(PUBLIC_STOREFRONT_SETTINGS_TABLE)
    .select(
      'company_id, user_id, public_slug, is_published, store_title, store_description, seo_title, seo_description, published_config, created_at, updated_at'
    )
    .eq('company_id', companyId);

  if (isOwner) {
    storeSettingsQuery = storeSettingsQuery.eq('user_id', userId);
    publicStoreQuery = publicStoreQuery.eq('user_id', userId);
  }

  const [storeSettingsRes, publicStoreRes] = await Promise.all([
    storeSettingsQuery.maybeSingle(),
    publicStoreQuery.maybeSingle(),
  ]);

  if (storeSettingsRes.error) {
    return {
      ok: false,
      company: activeCompanyRecord,
      email: accessCtx.email,
      userId,
      companyId,
      rawSettings: null,
      storeBuilderSnapshot: null,
      storeAppSnapshot: null,
      publicStorefront: null,
      error:
        storeSettingsRes.error.message ||
        'Unable to load store settings from Supabase.',
    };
  }

  const rawSettings = isPlainObject(
    (storeSettingsRes.data as { settings?: unknown } | null)?.settings
  )
    ? ((storeSettingsRes.data as { settings: Record<string, unknown> })
        .settings as Record<string, unknown>)
    : null;

  const storeBuilderSnapshot = isPlainObject(rawSettings?.storeBuilder)
    ? (rawSettings.storeBuilder as unknown as StoreBuilderRemoteSnapshot)
    : null;

  const storeAppSnapshot = isPlainObject(rawSettings?.storeApp)
    ? (rawSettings.storeApp as unknown as StoreAppRemoteSnapshot)
    : null;

  const publicStorefront =
    !publicStoreRes.error && publicStoreRes.data
      ? (publicStoreRes.data as unknown as PublicStorefrontSettingsRow)
      : null;

  return {
    ok: true,
    company: activeCompanyRecord,
    email: accessCtx.email,
    userId,
    companyId,
    rawSettings,
    storeBuilderSnapshot,
    storeAppSnapshot,
    publicStorefront,
  };
}

/**
 * Persists changes across `store_settings`, `public_storefront_settings`, and optionally
 * `"Companies"` while strictly preserving `store_settings.settings.catalogue` and all
 * existing keys in the JSONB payload.
 */
export async function saveOwnStoreSyncState(
  input: SaveStoreSyncInput
): Promise<SaveStoreSyncResult> {
  const supabase = await getSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      notConfigured: true,
      error: 'Supabase is not configured.',
    };
  }

  const accessCtx = await resolveAccessibleCompanyWorkspaces();
  if (!accessCtx.ok || !accessCtx.userId) {
    return {
      ok: false,
      unauthenticated: accessCtx.unauthenticated,
      error:
        accessCtx.error ||
        'Please sign in with your Supabase account to save store settings.',
    };
  }

  if (!accessCtx.activeWorkspace) {
    return {
      ok: false,
      error: 'No company profile found for your account yet.',
    };
  }

  let latestCompany: CompanyRecord | null = accessCtx.activeWorkspace.companyRecord;
  const companyId = accessCtx.activeWorkspace.companyId;
  const userId = accessCtx.userId;
  const isOwner = accessCtx.activeWorkspace.isOwner;
  const nowIso = new Date().toISOString();

  // 1. Optional Companies update (Owner workspace only — never overwrite caller's own company from a team workspace)
  if (isOwner && input.companyPatch && Object.keys(input.companyPatch).length > 0) {
    const companySave = await updateOwnCompanyProfile(input.companyPatch);
    if (!companySave.ok) {
      return {
        ok: false,
        error: companySave.error || 'Unable to update company profile in Supabase.',
      };
    }
    latestCompany = companySave.company;
  }

  let savedRawSettings: Record<string, unknown> | null = null;

  // 2. store_settings JSONB merge (preserving existing `catalogue` & sibling keys)
  if (
    input.storeBuilderSnapshot !== undefined ||
    input.storeAppSnapshot !== undefined ||
    input.accountGeneral !== undefined
  ) {
    let existingSettingsQuery = supabase
      .from(STORE_SETTINGS_TABLE)
      .select('company_id, user_id, settings')
      .eq('company_id', companyId);
    if (isOwner) {
      existingSettingsQuery = existingSettingsQuery.eq('user_id', userId);
    }
    const existingRes = await existingSettingsQuery.maybeSingle();

    if (existingRes.error) {
      return {
        ok: false,
        company: latestCompany,
        error:
          existingRes.error.message ||
          'Unable to verify existing store settings in Supabase.',
      };
    }

    const existingRow = existingRes.data as {
      settings?: unknown;
    } | null;
    const baseObj = isPlainObject(existingRow?.settings)
      ? existingRow.settings
      : {};

    const buildMergedSettings = (base: Record<string, unknown>) => {
      const nextObj: Record<string, unknown> = { ...base };
      if (input.storeBuilderSnapshot !== undefined) {
        const prevBuilder = isPlainObject(base.storeBuilder)
          ? base.storeBuilder
          : {};
        nextObj.storeBuilder = {
          ...prevBuilder,
          ...input.storeBuilderSnapshot,
        };
      }
      if (input.storeAppSnapshot !== undefined) {
        const prevApp = isPlainObject(base.storeApp) ? base.storeApp : {};
        nextObj.storeApp = {
          ...prevApp,
          ...input.storeAppSnapshot,
        };
      }
      if (input.accountGeneral !== undefined) {
        const prevGeneral = isPlainObject(base.accountGeneral)
          ? base.accountGeneral
          : {};
        nextObj.accountGeneral = {
          ...prevGeneral,
          ...input.accountGeneral,
        };
      }
      return nextObj;
    };

    const merged = buildMergedSettings(baseObj);

    if (existingRow) {
      let updateQuery = supabase
        .from(STORE_SETTINGS_TABLE)
        .update({
          settings: merged,
          updated_at: nowIso,
        })
        .eq('company_id', companyId);
      if (isOwner) {
        updateQuery = updateQuery.eq('user_id', userId);
      }
      const updateRes = await updateQuery.select('settings').single();

      if (updateRes.error) {
        return {
          ok: false,
          company: latestCompany,
          error:
            updateRes.error.message ||
            'Unable to save store settings to Supabase.',
        };
      }
      savedRawSettings = isPlainObject(updateRes.data?.settings)
        ? (updateRes.data.settings as Record<string, unknown>)
        : merged;
    } else {
      const insertRes = await supabase
        .from(STORE_SETTINGS_TABLE)
        .insert({
          company_id: companyId,
          user_id: userId,
          settings: merged,
          updated_at: nowIso,
        })
        .select('settings')
        .single();

      if (insertRes.error && insertRes.error.code === '23505') {
        let retryExistingQuery = supabase
          .from(STORE_SETTINGS_TABLE)
          .select('settings')
          .eq('company_id', companyId);
        if (isOwner) {
          retryExistingQuery = retryExistingQuery.eq('user_id', userId);
        }
        const retryExisting = await retryExistingQuery.maybeSingle();

        const retryBase = isPlainObject(retryExisting.data?.settings)
          ? (retryExisting.data.settings as Record<string, unknown>)
          : {};
        const retryMerged = buildMergedSettings(retryBase);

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
        const retryUpdate = await retryUpdateQuery.select('settings').single();

        if (retryUpdate.error) {
          return {
            ok: false,
            company: latestCompany,
            error:
              retryUpdate.error.message ||
              'Unable to save store settings to Supabase.',
          };
        }
        savedRawSettings = isPlainObject(retryUpdate.data?.settings)
          ? (retryUpdate.data.settings as Record<string, unknown>)
          : retryMerged;
      } else if (insertRes.error) {
        return {
          ok: false,
          company: latestCompany,
          error:
            insertRes.error.message ||
            'Unable to create store settings in Supabase.',
        };
      } else {
        savedRawSettings = isPlainObject(insertRes.data?.settings)
          ? (insertRes.data.settings as Record<string, unknown>)
          : merged;
      }
    }
  }

  // 3. Optional public_storefront_settings upsert (strictly verified columns only)
  let savedPublicStorefront: PublicStorefrontSettingsRow | null = null;
  if (input.publicStorefrontPatch) {
    let existingPubQuery = supabase
      .from(PUBLIC_STOREFRONT_SETTINGS_TABLE)
      .select(
        'company_id, user_id, public_slug, is_published, store_title, store_description, seo_title, seo_description, published_config'
      )
      .eq('company_id', companyId);
    if (isOwner) {
      existingPubQuery = existingPubQuery.eq('user_id', userId);
    }
    const existingPubRes = await existingPubQuery.maybeSingle();

    if (existingPubRes.error) {
      return {
        ok: false,
        company: latestCompany,
        rawSettings: savedRawSettings,
        error:
          existingPubRes.error.message ||
          'Unable to verify public storefront settings in Supabase.',
      };
    }

    const existingPub = existingPubRes.data as PublicStorefrontSettingsRow | null;
    const defaultSlug = normalizePublicSlugFromDomainOrSlug(
      latestCompany?.domain,
      latestCompany?.company_name ?? undefined
    );

    const nextPublicPayload = {
      public_slug:
        input.publicStorefrontPatch.public_slug !== undefined
          ? sanitizeStoreSlug(input.publicStorefrontPatch.public_slug)
          : existingPub?.public_slug || defaultSlug,
      is_published:
        input.publicStorefrontPatch.is_published !== undefined
          ? input.publicStorefrontPatch.is_published
          : existingPub?.is_published ?? false,
      store_title:
        input.publicStorefrontPatch.store_title !== undefined
          ? input.publicStorefrontPatch.store_title
          : existingPub?.store_title ??
            latestCompany?.company_name ??
            'KivoSell Store',
      store_description:
        input.publicStorefrontPatch.store_description !== undefined
          ? input.publicStorefrontPatch.store_description
          : existingPub?.store_description ?? latestCompany?.about_you ?? '',
      seo_title:
        input.publicStorefrontPatch.seo_title !== undefined
          ? input.publicStorefrontPatch.seo_title
          : existingPub?.seo_title ?? latestCompany?.company_name ?? '',
      seo_description:
        input.publicStorefrontPatch.seo_description !== undefined
          ? input.publicStorefrontPatch.seo_description
          : existingPub?.seo_description ?? latestCompany?.about_you ?? '',
      ...(input.publicStorefrontPatch.published_config !== undefined ? { published_config: input.publicStorefrontPatch.published_config } : {}),
      updated_at: nowIso,
    };

    if (existingPub) {
      let pubUpdateQuery = supabase
        .from(PUBLIC_STOREFRONT_SETTINGS_TABLE)
        .update(nextPublicPayload)
        .eq('company_id', companyId);
      if (isOwner) {
        pubUpdateQuery = pubUpdateQuery.eq('user_id', userId);
      }
      const pubUpdate = await pubUpdateQuery
        .select(
          'company_id, user_id, public_slug, is_published, store_title, store_description, seo_title, seo_description, published_config, created_at, updated_at'
        )
        .single();

      if (pubUpdate.error) {
        const isSlugConflict =
          pubUpdate.error.code === '23505' ||
          (pubUpdate.error.message || '').toLowerCase().includes('slug');
        return {
          ok: false,
          company: latestCompany,
          rawSettings: savedRawSettings,
          error: isSlugConflict
            ? 'This store slug is already claimed by another merchant. Please choose a different slug.'
            : pubUpdate.error.message ||
              'Unable to update public storefront settings in Supabase.',
        };
      }
      savedPublicStorefront =
        pubUpdate.data as unknown as PublicStorefrontSettingsRow;
    } else {
      const pubInsert = await supabase
        .from(PUBLIC_STOREFRONT_SETTINGS_TABLE)
        .insert({
          company_id: companyId,
          user_id: userId,
          ...nextPublicPayload,
        })
        .select(
          'company_id, user_id, public_slug, is_published, store_title, store_description, seo_title, seo_description, created_at, updated_at'
        )
        .single();

      if (pubInsert.error && pubInsert.error.code === '23505') {
        let pubRetryQuery = supabase
          .from(PUBLIC_STOREFRONT_SETTINGS_TABLE)
          .update(nextPublicPayload)
          .eq('company_id', companyId);
        if (isOwner) {
          pubRetryQuery = pubRetryQuery.eq('user_id', userId);
        }
        const pubRetry = await pubRetryQuery
          .select(
            'company_id, user_id, public_slug, is_published, store_title, store_description, seo_title, seo_description, created_at, updated_at'
          )
          .single();

        if (pubRetry.error) {
          const isSlugConflict =
            pubRetry.error.code === '23505' ||
            (pubRetry.error.message || '').toLowerCase().includes('slug');
          return {
            ok: false,
            company: latestCompany,
            rawSettings: savedRawSettings,
            error: isSlugConflict
              ? 'This store slug is already claimed by another merchant. Please choose a different slug.'
              : pubRetry.error.message ||
                'Unable to save public storefront settings in Supabase.',
          };
        }
        savedPublicStorefront =
          pubRetry.data as unknown as PublicStorefrontSettingsRow;
      } else if (pubInsert.error) {
        return {
          ok: false,
          company: latestCompany,
          rawSettings: savedRawSettings,
          error:
            pubInsert.error.message ||
            'Unable to save public storefront settings in Supabase.',
        };
      } else {
        savedPublicStorefront =
          pubInsert.data as unknown as PublicStorefrontSettingsRow;
      }
    }
  }

  return {
    ok: true,
    company: latestCompany,
    rawSettings: savedRawSettings,
    publicStorefront: savedPublicStorefront,
  };
}

/**
 * Helper used when Company Details change in either Mobile App or Web Portal
 * so Storefront title/description/profile remain synced across `store_settings`
 * and `public_storefront_settings`.
 */
export function buildCompanySyncStoreSnapshot(
  currentState: StoreBuilderPersistedState | null,
  details: Partial<CompanyDetailsData>
): Partial<SaveStoreSyncInput> {
  if (!currentState) {
    return {
      publicStorefrontPatch: {
        store_title: details.companyName?.trim() || undefined,
        store_description: details.aboutYou?.trim() || undefined,
        public_slug: details.domain
          ? normalizePublicSlugFromDomainOrSlug(
              details.domain,
              details.companyName
            )
          : undefined,
      },
    };
  }

  const nextSavedConfig: StoreBuilderConfig = {
    ...currentState.savedConfig,
    profile: {
      ...currentState.savedConfig.profile,
      businessName:
        details.companyName?.trim() || currentState.savedConfig.profile.businessName,
      storeName:
        details.companyName?.trim() || currentState.savedConfig.profile.storeName,
      storeLogoUrl:
        details.businessLogoUrl !== undefined
          ? details.businessLogoUrl
          : currentState.savedConfig.profile.storeLogoUrl,
      contactPhone:
        details.mobileNumber !== undefined
          ? details.mobileNumber
          : currentState.savedConfig.profile.contactPhone,
      whatsappNumber:
        details.whatsappBusinessNumber !== undefined
          ? details.whatsappBusinessNumber
          : currentState.savedConfig.profile.whatsappNumber,
      businessEmail:
        details.emailAddress !== undefined
          ? details.emailAddress
          : currentState.savedConfig.profile.businessEmail,
      businessAddress:
        details.businessAddress !== undefined
          ? details.businessAddress
          : currentState.savedConfig.profile.businessAddress,
      businessDescription:
        details.aboutYou !== undefined
          ? details.aboutYou
          : currentState.savedConfig.profile.businessDescription,
      socialLinks: {
        ...currentState.savedConfig.profile.socialLinks,
        website:
          details.websiteUrl !== undefined
            ? details.websiteUrl
            : currentState.savedConfig.profile.socialLinks.website,
        instagram:
          details.instagram !== undefined
            ? details.instagram
            : currentState.savedConfig.profile.socialLinks.instagram,
        facebook:
          details.facebookPage !== undefined
            ? details.facebookPage
            : currentState.savedConfig.profile.socialLinks.facebook,
        youtube:
          details.youtubeChannel !== undefined
            ? details.youtubeChannel
            : currentState.savedConfig.profile.socialLinks.youtube,
      },
    },
    domain: {
      ...currentState.savedConfig.domain,
      storeSlug: details.domain
        ? normalizePublicSlugFromDomainOrSlug(
            details.domain,
            details.companyName
          )
        : currentState.savedConfig.domain.storeSlug,
    },
  };

  return {
    storeBuilderSnapshot: {
      publicationStatus: currentState.publicationStatus,
      savedConfig: nextSavedConfig,
      publishedConfig: currentState.publishedConfig,
      lastSavedAt: new Date().toISOString(),
      lastPublishedAt: currentState.lastPublishedAt,
    },
    publicStorefrontPatch: buildPublicStorefrontPatchFromConfig(
      nextSavedConfig,
      currentState.publicationStatus
    ),
  };
}

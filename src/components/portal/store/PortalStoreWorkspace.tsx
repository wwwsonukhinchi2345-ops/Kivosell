import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  Laptop,
  RotateCcw,
  Rocket,
  Save,
  Smartphone,
  Tablet,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { fetchOwnCatalogueSettings } from '../../../services/catalogueSettingsService';
import {
  mapCompanyRecordToDetails,
  uploadCompanyLogoFile,
  uploadStoreAssetFile,
  type CompanyEditablePatch,
} from '../../../services/companiesService';
import {
  applyRemoteSyncToStoreBuilderState,
  buildPublicStorefrontPatchFromConfig,
  fetchOwnStoreSyncState,
  saveOwnStoreSyncState,
} from '../../../services/storeSettingsService';
import type { Catalogue, Product } from '../../../types/portal';
import type { CompanyDetailsData } from '../../../types/settings';
import type {
  StoreBuilderConfig,
  StoreBuilderPersistedState,
  StoreEnquiryRecord,
} from '../../../types/storeBuilder';
import {
  loadStoreBuilderState,
  readStoreImageFileAsDataUrl,
  sanitizeStoreSlug,
  saveStoreBuilderState,
} from '../../../utils/storeBuilderStorage';
import { PublicStorefrontView } from './PublicStorefrontView';
import {
  StoreDesignPanel,
  StoreHomepageBuilderPanel,
} from './StoreDesignAndHomepagePanel';
import {
  StoreCatalogueDisplayPanel,
  StoreProductDisplayPanel,
} from './StoreDisplaySettingsPanel';
import {
  StoreFooterPanel,
  StoreMenuBuilderPanel,
} from './StoreNavigationFooterPanel';
import { StoreOverviewPanel } from './StoreOverviewPanel';
import { StoreEnquiriesPanel } from './StoreEnquiriesPanel';
import {
  StorePagesPanel,
  StoreSeoPanel,
} from './StorePagesAndSeoPanel';
import {
  StoreDomainPanel,
  StoreProfilePanel,
} from './StoreProfileAndDomainPanel';

interface PortalStoreWorkspaceProps {
  isSupabaseAuthenticated?: boolean;
  merchantBusinessId: string;
  businessName: string;
  merchantPhone?: string;
  companyDetails?: Partial<CompanyDetailsData>;
  activeSubNavId: string;
  catalogues: Catalogue[];
  products: Product[];
  onSelectSubNav: (subId: string) => void;
  onOpenCataloguesModule: () => void;
  onToggleCataloguePublished: (catalogueId: string, publish: boolean) => void;
  onUpdateCompanyDetails?: (patch: Partial<CompanyDetailsData>) => void;
  onRecordDemoStorefrontOrder?: (enquiry: StoreEnquiryRecord) => void;
  onNotify: (message: string) => void;
}

const SECTION_META: Record<string, { title: string; subtitle: string }> = {
  'store-enquiries': {
    title: 'Customer Enquiries',
    subtitle: 'Review real buyer enquiries submitted from your published storefront.',
  },
  'store-overview': {
    title: 'Store Overview',
    subtitle:
      'Monitor store URL, live preview status, catalogue/product counts, and buyer enquiries.',
  },
  'store-profile': {
    title: 'Store Profile',
    subtitle:
      'Manage public business details, logo, banner, contact numbers, and social channels.',
  },
  'store-domain': {
    title: 'Store Domain & URL',
    subtitle:
      'Configure your default KivoSell store slug and preview custom domain routing.',
  },
  'store-design': {
    title: 'Store Design & Theme',
    subtitle:
      'Pick a storefront theme preset and customize colors, typography, buttons, and cards.',
  },
  'store-homepage': {
    title: 'Homepage Builder',
    subtitle:
      'Reorder, enable/disable, and customize every section on your customer storefront.',
  },
  'store-catalogues': {
    title: 'Catalogue Display Settings',
    subtitle:
      'Control published catalogue visibility, ordering, featured status, and card grid layout.',
  },
  'store-products': {
    title: 'Product Display Settings',
    subtitle:
      'Configure public product grids, price/SKU visibility, and curated showcases.',
  },
  'store-menu': {
    title: 'Navigation Menu Builder',
    subtitle:
      'Organize top header navigation links across pages, catalogues, and external links.',
  },
  'store-footer': {
    title: 'Footer Customization',
    subtitle:
      'Customize storefront footer branding, quick links, contact details, and colors.',
  },
  'store-pages': {
    title: 'Store Pages',
    subtitle:
      'Manage About Us, Contact Us, editable policy drafts, and custom storefront pages.',
  },
  'store-seo': {
    title: 'SEO Settings',
    subtitle:
      'Configure meta title, description, keywords, social share card, and search preview.',
  },
  'store-preview': {
    title: 'Store Preview',
    subtitle:
      'Inspect your responsive customer-facing Public Store or launch Fullscreen Preview.',
  },
};

export function PortalStoreWorkspace({
  isSupabaseAuthenticated,
  merchantBusinessId,
  businessName,
  merchantPhone,
  companyDetails,
  activeSubNavId,
  catalogues,
  products,
  onSelectSubNav,
  onOpenCataloguesModule,
  onToggleCataloguePublished,
  onUpdateCompanyDetails,
  onRecordDemoStorefrontOrder,
  onNotify,
}: PortalStoreWorkspaceProps) {
  const [persistedState, setPersistedState] =
    useState<StoreBuilderPersistedState>(() =>
      loadStoreBuilderState({
        merchantBusinessId,
        businessName,
        merchantPhone,
        companyDetails,
        catalogues,
        products,
      })
    );

  const [draftConfig, setDraftConfig] = useState<StoreBuilderConfig>(
    () => persistedState.savedConfig
  );
  const [hasRemoteSession, setHasRemoteSession] = useState(
    Boolean(isSupabaseAuthenticated)
  );
  const [isSyncing, setIsSyncing] = useState(false);
  const [isFullscreenPreview, setIsFullscreenPreview] = useState(false);
  const [previewViewport, setPreviewViewport] = useState<
    'desktop' | 'tablet' | 'mobile'
  >('desktop');
  const [previewSource, setPreviewSource] = useState<'draft' | 'published'>(
    'draft'
  );
  const [confirmModal, setConfirmModal] = useState<
    null | 'publish' | 'unpublish' | 'discard'
  >(null);

  // Sync persisted state if merchantBusinessId changes across accounts, and hydrate Store Builder + Public Storefront + Catalogue Settings from Supabase
  useEffect(() => {
    let cancelled = false;
    const loaded = loadStoreBuilderState({
      merchantBusinessId,
      businessName,
      merchantPhone,
      companyDetails,
      catalogues,
      products,
    });
    setPersistedState(loaded);
    setDraftConfig(loaded.savedConfig);

    Promise.all([fetchOwnStoreSyncState(), fetchOwnCatalogueSettings()]).then(
      ([syncRes, catRes]) => {
        if (cancelled) return;

        let nextBaseState = loaded;
        if (syncRes.ok) {
          setHasRemoteSession(true);
          nextBaseState = applyRemoteSyncToStoreBuilderState(loaded, syncRes);
          if (syncRes.company) {
            onUpdateCompanyDetails?.(
              mapCompanyRecordToDetails(
                syncRes.company,
                syncRes.email,
                companyDetails
              )
            );
          }
        } else if (syncRes.unauthenticated || syncRes.notConfigured) {
          setHasRemoteSession(Boolean(isSupabaseAuthenticated));
        }

        if (catRes.ok) {
          setHasRemoteSession(true);
          const applyCatalogueDisplaySync = (
            cfg: StoreBuilderConfig
          ): StoreBuilderConfig => ({
            ...cfg,
            catalogueDisplay: {
              ...cfg.catalogueDisplay,
              layout: catRes.settings.defaultLayout,
              showProductCount: catRes.settings.displayProductCount,
            },
            productDisplay: {
              ...cfg.productDisplay,
              layout: catRes.settings.defaultLayout,
              showPrice: catRes.settings.showPrices,
              showSku: catRes.settings.showSku,
            },
          });
          nextBaseState = {
            ...nextBaseState,
            savedConfig: applyCatalogueDisplaySync(nextBaseState.savedConfig),
            publishedConfig: nextBaseState.publishedConfig
              ? applyCatalogueDisplaySync(nextBaseState.publishedConfig)
              : null,
          };
        }

        saveStoreBuilderState(merchantBusinessId, nextBaseState);
        setPersistedState(nextBaseState);
        setDraftConfig(nextBaseState.savedConfig);
      }
    );

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [merchantBusinessId, isSupabaseAuthenticated]);

  const hasUnsavedChanges = useMemo(
    () =>
      JSON.stringify(draftConfig) !==
      JSON.stringify(persistedState.savedConfig),
    [draftConfig, persistedState.savedConfig]
  );

  const hasUnpublishedSavedChanges = useMemo(() => {
    if (persistedState.publicationStatus !== 'published') return false;
    if (!persistedState.publishedConfig) return true;
    return (
      JSON.stringify(persistedState.savedConfig) !==
      JSON.stringify(persistedState.publishedConfig)
    );
  }, [persistedState]);

  const commitPersistedState = (
    next: StoreBuilderPersistedState,
    toast?: string
  ) => {
    setPersistedState(next);
    saveStoreBuilderState(merchantBusinessId, next);
    if (toast) onNotify(toast);
  };

  const buildCompanyPatchFromStoreConfig = (
    config: StoreBuilderConfig
  ): CompanyEditablePatch => {
    const rawLogo = config.profile.storeLogoUrl.trim();
    const logoPatch: Pick<CompanyEditablePatch, 'logo_url'> =
      rawLogo === ''
        ? { logo_url: null }
        : rawLogo.startsWith('https://') || rawLogo.startsWith('http://')
          ? { logo_url: rawLogo }
          : {};

    return {
      company_name:
        config.profile.businessName.trim() || config.profile.storeName.trim(),
      domain: `${sanitizeStoreSlug(config.domain.storeSlug)}.kivosell.store`,
      phone_number: config.profile.contactPhone.trim(),
      whatsapp_business_number: config.profile.whatsappNumber.trim(),
      address: config.profile.businessAddress.trim(),
      about_you: config.profile.businessDescription.trim(),
      website_url: config.profile.socialLinks.website.trim(),
      instagram: config.profile.socialLinks.instagram.trim(),
      facebook_page: config.profile.socialLinks.facebook.trim(),
      youtube_channel: config.profile.socialLinks.youtube.trim(),
      ...logoPatch,
    };
  };

  const handleUploadStoreAsset = async (
    file: File,
    target: 'storeLogoUrl' | 'storeBannerUrl'
  ): Promise<string | null> => {
    if (!hasRemoteSession && !isSupabaseAuthenticated) {
      return readStoreImageFileAsDataUrl(file);
    }

    if (target === 'storeLogoUrl') {
      const res = await uploadCompanyLogoFile(file);
      if (!res.ok || !res.logoUrl) {
        throw new Error(res.error || 'Unable to upload store logo.');
      }
      onUpdateCompanyDetails?.({ businessLogoUrl: res.logoUrl });
      onNotify('Store logo uploaded to Supabase Storage.');
      return res.logoUrl;
    }

    const res = await uploadStoreAssetFile(file, 'banner');
    if (!res.ok || !res.publicUrl) {
      throw new Error(res.error || 'Unable to upload store banner.');
    }
    onNotify('Store banner uploaded to Supabase Storage.');
    return res.publicUrl;
  };

  const handleSaveChanges = async (
    overrideConfig?: StoreBuilderConfig,
    activityNote?: string,
    syncCompany = false
  ) => {
    const targetConfig = overrideConfig ?? draftConfig;
    // Keep domain.storeSlug & seo.storeSlug synchronized cleanly
    const syncedSlug = sanitizeStoreSlug(targetConfig.domain.storeSlug);
    const normalizedConfig: StoreBuilderConfig = {
      ...targetConfig,
      domain: {
        ...targetConfig.domain,
        storeSlug: syncedSlug,
      },
      seo: {
        ...targetConfig.seo,
        storeSlug: syncedSlug,
      },
    };
    setDraftConfig(normalizedConfig);
    const nowIso = new Date().toISOString();
    const isRemote = hasRemoteSession || Boolean(isSupabaseAuthenticated);

    const nextState: StoreBuilderPersistedState = {
      ...persistedState,
      savedConfig: normalizedConfig,
      lastSavedAt: nowIso,
      activities: [
        {
          id: `sact-${Date.now()}`,
          title:
            activityNote ||
            (isRemote
              ? 'Storefront changes saved and synced'
              : 'Storefront changes saved locally'),
          detail: `${normalizedConfig.profile.storeName} configuration saved (${normalizedConfig.theme.themeId}).`,
          timestamp: 'Just now',
        },
        ...persistedState.activities.slice(0, 14),
      ],
    };

    if (!isRemote) {
      commitPersistedState(nextState, 'Storefront changes saved locally.');
      return;
    }

    commitPersistedState(nextState);
    setIsSyncing(true);
    const syncRes = await saveOwnStoreSyncState({
      companyPatch: syncCompany
        ? buildCompanyPatchFromStoreConfig(normalizedConfig)
        : undefined,
      storeBuilderSnapshot: {
        publicationStatus: nextState.publicationStatus,
        savedConfig: normalizedConfig,
        publishedConfig: nextState.publishedConfig,
        lastSavedAt: nowIso,
        lastPublishedAt: nextState.lastPublishedAt,
      },
      // Saving draft edits must not silently replace the customer-facing
      // published snapshot. Only the explicit Publish action updates it.
      publicStorefrontPatch: buildPublicStorefrontPatchFromConfig(
        nextState.publicationStatus === 'published' && nextState.publishedConfig
          ? nextState.publishedConfig
          : normalizedConfig,
        nextState.publicationStatus
      ),
    });
    setIsSyncing(false);

    if (!syncRes.ok) {
      onNotify(
        syncRes.error || 'Unable to sync storefront changes to Supabase.'
      );
      return;
    }

    if (syncRes.company) {
      onUpdateCompanyDetails?.(
        mapCompanyRecordToDetails(
          syncRes.company,
          normalizedConfig.profile.businessEmail ||
            companyDetails?.emailAddress ||
            '',
          companyDetails
        )
      );
    }
    onNotify(activityNote || 'Storefront changes saved and synced.');
  };

  const handleConfirmDiscard = () => {
    setDraftConfig(persistedState.savedConfig);
    setConfirmModal(null);
    onNotify('Unsaved storefront edits discarded.');
  };

  const handleConfirmPublish = async () => {
    const syncedSlug = sanitizeStoreSlug(draftConfig.domain.storeSlug);
    const normalizedConfig: StoreBuilderConfig = {
      ...draftConfig,
      domain: { ...draftConfig.domain, storeSlug: syncedSlug },
      seo: { ...draftConfig.seo, storeSlug: syncedSlug },
    };
    setDraftConfig(normalizedConfig);
    const nowIso = new Date().toISOString();
    const isRemote = hasRemoteSession || Boolean(isSupabaseAuthenticated);
    const nextState: StoreBuilderPersistedState = {
      ...persistedState,
      publicationStatus: 'published',
      savedConfig: normalizedConfig,
      publishedConfig: normalizedConfig,
      lastSavedAt: nowIso,
      lastPublishedAt: nowIso,
      activities: [
        {
          id: `sact-${Date.now()}`,
          title: isRemote
            ? 'Storefront published'
            : 'Storefront published (Local Preview)',
          detail: `${normalizedConfig.profile.storeName} snapshot is active.`,
          timestamp: 'Just now',
        },
        ...persistedState.activities.slice(0, 14),
      ],
    };
    setConfirmModal(null);

    if (!isRemote) {
      commitPersistedState(
        nextState,
        'Storefront published for local customer preview.'
      );
      return;
    }

    commitPersistedState(nextState);
    setIsSyncing(true);
    const syncRes = await saveOwnStoreSyncState({
      storeBuilderSnapshot: {
        publicationStatus: 'published',
        savedConfig: normalizedConfig,
        publishedConfig: normalizedConfig,
        lastSavedAt: nowIso,
        lastPublishedAt: nowIso,
      },
      publicStorefrontPatch: buildPublicStorefrontPatchFromConfig(
        normalizedConfig,
        'published'
      ),
    });
    setIsSyncing(false);

    if (!syncRes.ok) {
      onNotify(
        syncRes.error || 'Unable to publish storefront state to Supabase.'
      );
      return;
    }
    onNotify('Storefront published and synced.');
  };

  const handleConfirmUnpublish = async () => {
    const isRemote = hasRemoteSession || Boolean(isSupabaseAuthenticated);
    const nextState: StoreBuilderPersistedState = {
      ...persistedState,
      publicationStatus: 'unpublished',
      activities: [
        {
          id: `sact-${Date.now()}`,
          title: 'Storefront unpublished',
          detail: 'Storefront returned to draft preview status.',
          timestamp: 'Just now',
        },
        ...persistedState.activities.slice(0, 14),
      ],
    };
    setConfirmModal(null);

    if (!isRemote) {
      commitPersistedState(nextState, 'Storefront moved back to Unpublished.');
      return;
    }

    commitPersistedState(nextState);
    setIsSyncing(true);
    const syncRes = await saveOwnStoreSyncState({
      storeBuilderSnapshot: {
        publicationStatus: 'unpublished',
        savedConfig: nextState.savedConfig,
        publishedConfig: nextState.publishedConfig,
        lastSavedAt: nextState.lastSavedAt,
        lastPublishedAt: nextState.lastPublishedAt,
      },
      publicStorefrontPatch: buildPublicStorefrontPatchFromConfig(
        nextState.savedConfig,
        'unpublished'
      ),
    });
    setIsSyncing(false);

    if (!syncRes.ok) {
      onNotify(
        syncRes.error || 'Unable to unpublish storefront state in Supabase.'
      );
      return;
    }
    onNotify('Storefront moved back to Unpublished.');
  };

  const handleEnquirySubmitted = (enquiry: StoreEnquiryRecord) => {
    const nextState: StoreBuilderPersistedState = {
      ...persistedState,
      enquiries: [enquiry, ...persistedState.enquiries],
      visitorsBaseline: persistedState.visitorsBaseline + 1,
      activities: [
        {
          id: `sact-${Date.now()}`,
          title: `New Store Enquiry from ${enquiry.customerName}`,
          detail: `${enquiry.itemsSummary} · Demo Preview Enquiry`,
          timestamp: 'Just now',
        },
        ...persistedState.activities.slice(0, 14),
      ],
    };
    commitPersistedState(
      nextState,
      `Enquiry from ${enquiry.customerName} recorded in Store Overview.`
    );
    onRecordDemoStorefrontOrder?.(enquiry);
  };

  const resolvedMeta =
    SECTION_META[activeSubNavId] ?? SECTION_META['store-overview'];

  const effectivePreviewConfig =
    previewSource === 'published' && persistedState.publishedConfig
      ? persistedState.publishedConfig
      : draftConfig;

  return (
    <div className="space-y-6">
      {/* Page Title & Live Save / Publish Control Bar */}
      <div className="rounded-2xl border border-[#1E2D47] bg-[#0D1729] p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-medium text-[#94A3B8]">
                Merchant Web Portal / Store Management /{' '}
                <span className="text-[#00C6E8]">{resolvedMeta.title}</span>
              </p>

              {/* State Status Badges */}
              {hasUnsavedChanges ? (
                <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/45 bg-amber-950/45 px-2 py-0.5 text-[11px] font-bold text-amber-300">
                  Unsaved Changes
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-md border border-sky-500/40 bg-sky-950/40 px-2 py-0.5 text-[11px] font-semibold text-sky-300">
                  Saved Changes
                </span>
              )}

              <span
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                  persistedState.publicationStatus === 'published'
                    ? 'border-emerald-500/40 bg-emerald-950/45 text-emerald-300'
                    : 'border-slate-600/45 bg-slate-800/60 text-slate-300'
                }`}
              >
                {persistedState.publicationStatus === 'published'
                  ? hasUnpublishedSavedChanges
                    ? 'Published Store (Update Pending)'
                    : 'Published Store (Local Preview)'
                  : 'Unpublished Draft'}
              </span>
            </div>

            <h1 className="mt-1 font-display text-xl sm:text-2xl font-bold text-white">
              {resolvedMeta.title}
            </h1>
            <p className="mt-0.5 text-xs sm:text-sm text-[#94A3B8]">
              {resolvedMeta.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {hasUnsavedChanges && (
              <button
                type="button"
                onClick={() => setConfirmModal('discard')}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#1E2D47] bg-[#101C32] px-3.5 text-xs font-semibold text-[#CBD5E1] hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Discard Changes</span>
              </button>
            )}

            <button
              type="button"
              disabled={isSyncing}
              onClick={() => void handleSaveChanges()}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#00C6E8]/45 bg-[#1261FF]/20 px-3.5 text-xs font-semibold text-[#00C6E8] hover:bg-[#1261FF]/30 disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{isSyncing ? 'Saving...' : 'Save Changes'}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsFullscreenPreview(true)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#1E2D47] bg-[#101C32] px-3.5 text-xs font-semibold text-white hover:border-[#00C6E8]/55 hover:text-[#00C6E8]"
            >
              <Eye className="h-3.5 w-3.5 text-[#00C6E8]" />
              <span>Preview Store</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setConfirmModal(
                  persistedState.publicationStatus === 'published'
                    ? 'unpublish'
                    : 'publish'
                )
              }
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-4 text-xs font-semibold text-white ${
                persistedState.publicationStatus === 'published'
                  ? 'border border-amber-500/40 bg-amber-950/45 text-amber-200 hover:bg-amber-950/70'
                  : 'bg-gradient-to-r from-[#1261FF] to-[#00C6E8] hover:brightness-110'
              }`}
            >
              <Rocket className="h-3.5 w-3.5" />
              <span>
                {persistedState.publicationStatus === 'published'
                  ? 'Unpublish Store'
                  : 'Publish Store'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Active Store Management Sub-Workspace */}
      {activeSubNavId === 'store-enquiries' ? (
        <StoreEnquiriesPanel />
      ) : activeSubNavId === 'store-overview' ? (
        <StoreOverviewPanel
          config={draftConfig}
          publicationStatus={persistedState.publicationStatus}
          catalogues={catalogues}
          products={products}
          visitorsBaseline={persistedState.visitorsBaseline}
          enquiries={persistedState.enquiries}
          activities={persistedState.activities}
          onNavigateSubSection={onSelectSubNav}
          onOpenCataloguesModule={onOpenCataloguesModule}
          onOpenFullscreenPreview={() => setIsFullscreenPreview(true)}
          onRequestPublishToggle={() =>
            setConfirmModal(
              persistedState.publicationStatus === 'published'
                ? 'unpublish'
                : 'publish'
            )
          }
          onNotify={onNotify}
        />
      ) : activeSubNavId === 'store-profile' ? (
        <StoreProfilePanel
          profile={draftConfig.profile}
          savedProfile={persistedState.savedConfig.profile}
          isSaving={isSyncing}
          onUploadAsset={handleUploadStoreAsset}
          onChange={(nextProfile) =>
            setDraftConfig((prev) => ({ ...prev, profile: nextProfile }))
          }
          onSaveProfile={(nextProfile) => {
            const updated: StoreBuilderConfig = {
              ...draftConfig,
              profile: nextProfile,
            };
            void handleSaveChanges(updated, 'Store profile updated.', true);
          }}
          onRevertProfile={() =>
            setDraftConfig((prev) => ({
              ...prev,
              profile: persistedState.savedConfig.profile,
            }))
          }
        />
      ) : activeSubNavId === 'store-domain' ? (
        <StoreDomainPanel
          domain={draftConfig.domain}
          isSaving={isSyncing}
          onChange={(nextDomain) =>
            setDraftConfig((prev) => ({
              ...prev,
              domain: nextDomain,
              seo: { ...prev.seo, storeSlug: nextDomain.storeSlug },
            }))
          }
          onSaveDomain={(nextDomain) => {
            const updated: StoreBuilderConfig = {
              ...draftConfig,
              domain: nextDomain,
              seo: { ...draftConfig.seo, storeSlug: nextDomain.storeSlug },
            };
            void handleSaveChanges(
              updated,
              'Store domain & URL updated.',
              true
            );
          }}
          onNotify={onNotify}
        />
      ) : activeSubNavId === 'store-design' ? (
        <StoreDesignPanel
          config={draftConfig}
          catalogues={catalogues}
          products={products}
          isPublished={persistedState.publicationStatus === 'published'}
          onUpdateTheme={(nextTheme) =>
            setDraftConfig((prev) => ({ ...prev, theme: nextTheme }))
          }
          onOpenFullscreenPreview={() => setIsFullscreenPreview(true)}
        />
      ) : activeSubNavId === 'store-homepage' ? (
        <StoreHomepageBuilderPanel
          config={draftConfig}
          catalogues={catalogues}
          products={products}
          isPublished={persistedState.publicationStatus === 'published'}
          onChangeSections={(nextSections) =>
            setDraftConfig((prev) => ({
              ...prev,
              homepageSections: nextSections,
            }))
          }
        />
      ) : activeSubNavId === 'store-catalogues' ? (
        <StoreCatalogueDisplayPanel
          catalogues={catalogues}
          config={draftConfig}
          onChangeCatalogueDisplay={(next) =>
            setDraftConfig((prev) => ({ ...prev, catalogueDisplay: next }))
          }
          onToggleCataloguePublished={onToggleCataloguePublished}
        />
      ) : activeSubNavId === 'store-products' ? (
        <StoreProductDisplayPanel
          catalogues={catalogues}
          products={products}
          config={draftConfig}
          onChangeProductDisplay={(next) =>
            setDraftConfig((prev) => ({ ...prev, productDisplay: next }))
          }
        />
      ) : activeSubNavId === 'store-menu' ? (
        <StoreMenuBuilderPanel
          menu={draftConfig.navigationMenu}
          catalogues={catalogues}
          pages={draftConfig.pages}
          onChangeMenu={(nextMenu) =>
            setDraftConfig((prev) => ({ ...prev, navigationMenu: nextMenu }))
          }
        />
      ) : activeSubNavId === 'store-footer' ? (
        <StoreFooterPanel
          storeName={draftConfig.profile.storeName}
          footer={draftConfig.footer}
          pages={draftConfig.pages}
          onChangeFooter={(nextFooter) =>
            setDraftConfig((prev) => ({ ...prev, footer: nextFooter }))
          }
        />
      ) : activeSubNavId === 'store-pages' ? (
        <StorePagesPanel
          pages={draftConfig.pages}
          onChangePages={(nextPages) =>
            setDraftConfig((prev) => ({ ...prev, pages: nextPages }))
          }
        />
      ) : activeSubNavId === 'store-seo' ? (
        <StoreSeoPanel
          seo={draftConfig.seo}
          onChangeSeo={(nextSeo) =>
            setDraftConfig((prev) => ({
              ...prev,
              seo: nextSeo,
              domain: { ...prev.domain, storeSlug: nextSeo.storeSlug },
            }))
          }
        />
      ) : (
        /* store-preview responsive multi-device frame */
        <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'desktop', label: 'Desktop', icon: Laptop },
                  { id: 'tablet', label: 'Tablet', icon: Tablet },
                  { id: 'mobile', label: 'Mobile', icon: Smartphone },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setPreviewViewport(id)}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold ${
                    previewViewport === id
                      ? 'border-[#00C6E8] bg-[#1261FF]/20 text-[#00C6E8]'
                      : 'border-[#1E2D47] bg-[#0D1729] text-[#CBD5E1]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {persistedState.publishedConfig && (
                <select
                  value={previewSource}
                  onChange={(e) =>
                    setPreviewSource(e.target.value as 'draft' | 'published')
                  }
                  className="h-9 rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs font-semibold text-white"
                >
                  <option value="draft">Live Draft Preview</option>
                  <option value="published">Published Snapshot</option>
                </select>
              )}
              <button
                type="button"
                onClick={() => setIsFullscreenPreview(true)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-4 text-xs font-semibold text-white"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Open Fullscreen Public Store</span>
              </button>
            </div>
          </div>

          <div className="flex justify-center overflow-x-auto rounded-2xl border border-[#1E2D47] bg-[#050B18] p-2 sm:p-4">
            <div
              className={`h-[700px] overflow-y-auto rounded-xl border border-[#1E2D47] shadow-2xl transition-all ${
                previewViewport === 'mobile'
                  ? 'w-[375px]'
                  : previewViewport === 'tablet'
                    ? 'w-[768px]'
                    : 'w-full'
              }`}
            >
              <PublicStorefrontView
                config={effectivePreviewConfig}
                catalogues={catalogues}
                products={products}
                isPublished={
                  persistedState.publicationStatus === 'published' &&
                  previewSource === 'published'
                }
                onSubmitEnquiry={handleEnquirySubmitted}
              />
            </div>
          </div>
        </section>
      )}

      {/* Fullscreen Separate Customer-Facing Store Preview Overlay */}
      {isFullscreenPreview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Customer-Facing Public Store Preview"
          className="fixed inset-0 z-50 overflow-y-auto bg-[#050B18]"
        >
          <PublicStorefrontView
            config={effectivePreviewConfig}
            catalogues={catalogues}
            products={products}
            isPublished={persistedState.publicationStatus === 'published'}
            onExitPreview={() => setIsFullscreenPreview(false)}
            onSubmitEnquiry={handleEnquirySubmitted}
          />
        </div>
      )}

      {/* Publish / Unpublish / Discard Confirmation Dialog */}
      {confirmModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Store Action"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setConfirmModal(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#1E2D47] bg-[#0D1729] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                {confirmModal === 'publish' ? (
                  <CheckCircle2 className="h-5 w-5 text-[#00C6E8]" />
                ) : (
                  <AlertTriangle className="h-5 w-5 text-amber-400" />
                )}
                <h3 className="font-display text-lg font-bold text-white">
                  {confirmModal === 'publish'
                    ? 'Publish Storefront Preview?'
                    : confirmModal === 'unpublish'
                      ? 'Unpublish Storefront Preview?'
                      : 'Discard Unsaved Changes?'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                aria-label="Close confirmation"
                className="rounded-lg p-1 text-[#94A3B8] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-3 text-xs sm:text-sm leading-relaxed text-[#94A3B8]">
              {confirmModal === 'publish'
                ? 'This saves your current customization snapshot and marks your storefront as Published inside this browser preview. Live public internet hosting requires backend deployment.'
                : confirmModal === 'unpublish'
                  ? 'Your storefront status will return to Unpublished Draft. Saved settings and products stay intact.'
                  : 'All unsaved edits made since your last save will be discarded and restored from saved settings.'}
            </p>

            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                className="min-h-[38px] rounded-xl border border-[#1E2D47] bg-[#101C32] px-4 text-xs font-semibold text-[#CBD5E1] hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (confirmModal === 'publish') handleConfirmPublish();
                  else if (confirmModal === 'unpublish')
                    handleConfirmUnpublish();
                  else handleConfirmDiscard();
                }}
                className={`min-h-[38px] rounded-xl px-4 text-xs font-semibold text-white ${
                  confirmModal === 'publish'
                    ? 'bg-gradient-to-r from-[#1261FF] to-[#00C6E8]'
                    : 'bg-amber-600 hover:bg-amber-500'
                }`}
              >
                {confirmModal === 'publish'
                  ? 'Confirm & Publish'
                  : confirmModal === 'unpublish'
                    ? 'Confirm Unpublish'
                    : 'Yes, Discard'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

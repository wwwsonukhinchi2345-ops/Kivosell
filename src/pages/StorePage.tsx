import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  ChevronRight,
  Globe,
  Pencil,
  Share2,
  Smartphone,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  EditDomainModal,
  PublishCataloguesModal,
} from '../components/store/StoreModals';
import {
  StoreSubPagesPart1,
  type StorePart1Id,
} from '../components/store/StoreSubPagesPart1';
import {
  StoreSubPagesPart2,
  type StorePart2Id,
} from '../components/store/StoreSubPagesPart2';
import {
  createInitialStoreState,
  STORE_SECTION_GROUPS,
} from '../constants/storeConfig';
import {
  DEFAULT_CATALOGUE_SETTINGS,
  fetchOwnCatalogueSettings,
  type CatalogueSettingsData,
} from '../services/catalogueSettingsService';
import {
  mapCompanyRecordToDetails,
  updateOwnCompanyProfile,
  uploadCompanyLogoFile,
  type CompanyEditablePatch,
} from '../services/companiesService';
import {
  fetchOwnStoreSyncState,
  normalizePublicSlugFromDomainOrSlug,
  saveOwnStoreSyncState,
  type StoreAppRemoteSnapshot,
} from '../services/storeSettingsService';
import type { CatalogueItem } from '../types/dashboard';
import type { CompanyDetailsData } from '../types/settings';
import type { StoreState, StoreSubPageId } from '../types/store';
import { readStoreImageFileAsDataUrl } from '../utils/storeBuilderStorage';
import {
  addStoreCustomer,
  deleteStoreCustomer,
  fetchStoreCustomers,
} from '../services/storeCustomersService';

interface StorePageProps {
  isSupabaseAuthenticated?: boolean;
  companyDetails: CompanyDetailsData;
  catalogues: CatalogueItem[];
  onUpdateCompanyDetails: (updated: CompanyDetailsData) => void;
  onSyncPublishedCatalogues?: (publishedIds: string[]) => void;
  onBack: () => void;
}

const PART1_IDS = new Set<StoreSubPageId>([
  'manage-app',
  'customer-management',
  'themes',
  'site-menu',
  'basic-details',
  'catalogues',
  'front-page',
  'product-options',
  'language',
  'catalogue-privacy',
  'custom-fields',
  'metal-rates',
  'product-type',
]);

export function StorePage({
  isSupabaseAuthenticated,
  companyDetails,
  catalogues,
  onUpdateCompanyDetails,
  onSyncPublishedCatalogues,
  onBack,
}: StorePageProps) {
  const [hasRemoteSession, setHasRemoteSession] = useState(
    Boolean(isSupabaseAuthenticated)
  );
  const [store, setStore] = useState<StoreState>(() => {
    const initial = createInitialStoreState(
      companyDetails.companyName || 'Your Store',
      companyDetails.domain
    );
    return {
      ...initial,
      gstin: companyDetails.gstin || initial.gstin,
      publishedCatalogueIds: catalogues
        .filter((cat) => cat.isPublishedToHomepage)
        .map((cat) => cat.id),
    };
  });
  const [activeSubPage, setActiveSubPage] = useState<StoreSubPageId | null>(
    null
  );
  const storeRef = useRef(store);
  useEffect(() => {
    storeRef.current = store;
  }, [store]);
  const [isEditDomainOpen, setIsEditDomainOpen] = useState(false);
  const [isPublishModalOpen, setIsPublishModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [catalogueSettings, setCatalogueSettings] =
    useState<CatalogueSettingsData>(DEFAULT_CATALOGUE_SETTINGS);
  const [hasManualPublishChange, setHasManualPublishChange] = useState(false);

  useEffect(() => {
    let cancelled = false;

    fetchOwnStoreSyncState().then((syncRes) => {
      if (cancelled || !syncRes.ok) return;
      setHasRemoteSession(true);

      if (syncRes.company) {
        const mapped = mapCompanyRecordToDetails(
          syncRes.company,
          syncRes.email,
          companyDetails
        );
        onUpdateCompanyDetails(mapped);
      }

      const snap = syncRes.storeAppSnapshot;
      const remotePubSlug = syncRes.publicStorefront?.public_slug?.trim();
      const companyDomain = syncRes.company?.domain?.trim();
      // Older records may contain a bare slug, a legacy .kivosell.app host,
      // or an incomplete `name.kivosell` value. Always resolve to the
      // canonical KivoSell storefront host instead of sharing a broken URL.
      const domainSource = remotePubSlug || companyDomain;
      const resolvedDomain = domainSource
        ? `${normalizePublicSlugFromDomainOrSlug(domainSource)}.kivosell.store`
        : undefined;

      setStore((prev) => {
        const next: StoreState = {
          ...prev,
          ...(snap
            ? {
                domain: snap.domain ?? prev.domain,
                publishedCatalogueIds:
                  Array.isArray(snap.publishedCatalogueIds) &&
                  !hasManualPublishChange
                    ? snap.publishedCatalogueIds
                    : prev.publishedCatalogueIds,
                appEnabled: snap.appEnabled ?? prev.appEnabled,
                appName: snap.appName ?? prev.appName,
                appInstallBanner:
                  snap.appInstallBanner ?? prev.appInstallBanner,
                appPushAlerts: snap.appPushAlerts ?? prev.appPushAlerts,
                selectedThemeId: snap.selectedThemeId ?? prev.selectedThemeId,
                accentColor: snap.accentColor ?? prev.accentColor,
                headerStyle: snap.headerStyle ?? prev.headerStyle,
                showStoreBanner: snap.showStoreBanner ?? prev.showStoreBanner,
                siteMenuItems: Array.isArray(snap.siteMenuItems)
                  ? snap.siteMenuItems
                  : prev.siteMenuItems,
                heroTitle: snap.heroTitle ?? prev.heroTitle,
                heroSubtitle: snap.heroSubtitle ?? prev.heroSubtitle,
                showFeaturedCatalogues:
                  snap.showFeaturedCatalogues ?? prev.showFeaturedCatalogues,
                showNewArrivals: snap.showNewArrivals ?? prev.showNewArrivals,
                showAboutSection:
                  snap.showAboutSection ?? prev.showAboutSection,
                showWhatsappButton:
                  snap.showWhatsappButton ?? prev.showWhatsappButton,
                storeLanguage: snap.storeLanguage ?? prev.storeLanguage,
                cataloguePrivacyMode:
                  snap.cataloguePrivacyMode ?? prev.cataloguePrivacyMode,
                requireBuyerApproval:
                  snap.requireBuyerApproval ?? prev.requireBuyerApproval,
                showMetalRatesOnStore:
                  snap.showMetalRatesOnStore ?? prev.showMetalRatesOnStore,
                productOptions: Array.isArray(snap.productOptions) ? snap.productOptions : prev.productOptions,
                customFields: Array.isArray(snap.customFields) ? snap.customFields : prev.customFields,
                metalRates: Array.isArray(snap.metalRates) ? snap.metalRates : prev.metalRates,
                productTypes: Array.isArray(snap.productTypes) ? snap.productTypes : prev.productTypes,
              }
            : {}),
          ...(resolvedDomain ? { domain: resolvedDomain } : {}),
          gstin: syncRes.company?.gstin ?? prev.gstin,
        };
        if (
          syncRes.publicStorefront?.store_title &&
          !snap?.heroTitle
        ) {
          next.heroTitle = syncRes.publicStorefront.store_title;
        }
        return next;
      });
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchOwnCatalogueSettings().then((res) => {
      if (cancelled || !res.ok) return;
      setHasRemoteSession(true);
      setCatalogueSettings(res.settings);
      setStore((prev) => ({
        ...prev,
        publishedCatalogueIds: hasManualPublishChange
          ? prev.publishedCatalogueIds
          : prev.publishedCatalogueIds.length > 0
            ? prev.publishedCatalogueIds
            : res.settings.defaultVisibility === 'draft'
              ? []
              : catalogues
                  .filter((cat) => cat.isPublishedToHomepage)
                  .map((cat) => cat.id),
      }));
    });
    return () => {
      cancelled = true;
    };
  }, [catalogues, hasManualPublishChange]);

  useEffect(() => {
    if (
      activeSubPage !== 'customer-management' ||
      (!hasRemoteSession && !isSupabaseAuthenticated)
    ) {
      return;
    }

    let cancelled = false;
    fetchStoreCustomers().then((res) => {
      if (cancelled) return;
      if (!res.ok) {
        setToastMessage(res.error || 'Unable to load customers from Supabase.');
        return;
      }
      setStore((prev) => ({ ...prev, customers: res.customers }));
    });

    return () => {
      cancelled = true;
    };
  }, [activeSubPage, hasRemoteSession, isSupabaseAuthenticated]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => {
      setToastMessage(null);
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const toStoreAppSnapshot = (target: StoreState): StoreAppRemoteSnapshot => ({
    domain: target.domain,
    publishedCatalogueIds: target.publishedCatalogueIds,
    appEnabled: target.appEnabled,
    appName: target.appName,
    appInstallBanner: target.appInstallBanner,
    appPushAlerts: target.appPushAlerts,
    selectedThemeId: target.selectedThemeId,
    accentColor: target.accentColor,
    headerStyle: target.headerStyle,
    showStoreBanner: target.showStoreBanner,
    siteMenuItems: target.siteMenuItems,
    heroTitle: target.heroTitle,
    heroSubtitle: target.heroSubtitle,
    showFeaturedCatalogues: target.showFeaturedCatalogues,
    showNewArrivals: target.showNewArrivals,
    showAboutSection: target.showAboutSection,
    showWhatsappButton: target.showWhatsappButton,
    storeLanguage: target.storeLanguage,
    cataloguePrivacyMode: target.cataloguePrivacyMode,
    requireBuyerApproval: target.requireBuyerApproval,
    showMetalRatesOnStore: target.showMetalRatesOnStore,
    productOptions: target.productOptions,
    customFields: target.customFields,
    metalRates: target.metalRates,
    productTypes: target.productTypes,
  });

  const persistStoreSync = async (
    targetStore: StoreState,
    options?: {
      syncCatalogues?: boolean;
      syncFrontPage?: boolean;
      publicSlug?: string;
      companyPatch?: CompanyEditablePatch;
    }
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!hasRemoteSession && !isSupabaseAuthenticated) {
      return { ok: true };
    }

    const res = await saveOwnStoreSyncState({
      companyPatch: options?.companyPatch,
      storeAppSnapshot: toStoreAppSnapshot(targetStore),
      publicStorefrontPatch:
        options?.publicSlug || options?.syncCatalogues || options?.syncFrontPage
          ? {
              ...(options?.publicSlug ? { public_slug: options.publicSlug } : {}),
              ...(options?.syncCatalogues
                ? {
                    is_published:
                      targetStore.publishedCatalogueIds.length > 0,
                  }
                : {}),
              ...(options?.syncFrontPage
                ? {
                    store_title:
                      targetStore.heroTitle.trim() ||
                      companyDetails.companyName.trim() ||
                      'KivoSell Store',
                    store_description:
                      targetStore.heroSubtitle.trim() ||
                      companyDetails.aboutYou.trim(),
                  }
                : {}),
            }
          : undefined,
    });

    if (!res.ok) {
      setToastMessage(
        res.error || 'Unable to sync store changes with Supabase.'
      );
    }
    return { ok: res.ok, error: res.error };
  };

  const handleUploadStoreLogo = async (
    file: File
  ): Promise<string | null> => {
    if (!hasRemoteSession && !isSupabaseAuthenticated) {
      return readStoreImageFileAsDataUrl(file);
    }
    const res = await uploadCompanyLogoFile(file);
    if (!res.ok || !res.logoUrl) {
      throw new Error(res.error || 'Unable to upload company logo.');
    }
    onUpdateCompanyDetails({
      ...companyDetails,
      businessLogoUrl: res.logoUrl,
    });
    return res.logoUrl;
  };

  const handleSaveBasicDetails = async (
    updated: CompanyDetailsData
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!hasRemoteSession && !isSupabaseAuthenticated) {
      onUpdateCompanyDetails(updated);
      return { ok: true };
    }

    const rawLogo = updated.businessLogoUrl.trim();
    const logoPatch: Pick<CompanyEditablePatch, 'logo_url'> =
      rawLogo === ''
        ? { logo_url: null }
        : rawLogo.startsWith('https://') || rawLogo.startsWith('http://')
          ? { logo_url: rawLogo }
          : {};

    const res = await updateOwnCompanyProfile({
      company_name: updated.companyName.trim(),
      phone_number: updated.mobileNumber.trim(),
      instagram: updated.instagram.trim(),
      address: updated.businessAddress.trim(),
      about_you: updated.aboutYou.trim(),
      facebook_page: updated.facebookPage.trim(),
      whatsapp_business_number: updated.whatsappBusinessNumber.trim(),
      ...logoPatch,
    });

    if (!res.ok) {
      return {
        ok: false,
        error: res.error || 'Unable to save Company Details to Supabase.',
      };
    }

    const mapped = mapCompanyRecordToDetails(
      res.company,
      updated.emailAddress || companyDetails.emailAddress,
      updated
    );
    onUpdateCompanyDetails(mapped);

    const syncRes = await saveOwnStoreSyncState({
      publicStorefrontPatch: {
        store_title: mapped.companyName || 'KivoSell Store',
        store_description: mapped.aboutYou,
      },
    });

    if (!syncRes.ok) {
      return {
        ok: false,
        error: syncRes.error || 'Saved profile, but syncing storefront failed.',
      };
    }

    return { ok: true };
  };

  const validPublishedIds = store.publishedCatalogueIds.filter((id) =>
    catalogues.some((cat) => cat.id === id)
  );
  const publishedCount = validPublishedIds.length;

  const storeWebsiteUrl = `https://${store.domain}`;
  const appSlug =
    (companyDetails.companyName.trim() || 'your-store')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'your-store';
  const storeAppUrl = `https://app.kivosell.app/${appSlug}`;

  const handleShareLink = async (url: string, label: string) => {
    if (typeof navigator === 'undefined') return;

    if (navigator.share) {
      try {
        await navigator.share({
          title: companyDetails.companyName.trim() || 'KivoSell Store',
          url,
        });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return;
      }
    }

    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard access is unavailable in this browser.');
      }
      await navigator.clipboard.writeText(url);
      setToastMessage(`${label} copied to clipboard.`);
    } catch {
      setToastMessage(`Unable to copy automatically. Copy this link manually: ${url}`);
    }
  };

  if (activeSubPage !== null) {
    if (PART1_IDS.has(activeSubPage)) {
      return (
        <StoreSubPagesPart1
          pageId={activeSubPage as StorePart1Id}
          store={store}
          companyDetails={companyDetails}
          catalogues={catalogues}
          catalogueSettings={catalogueSettings}
          onUpdateStore={(updater) => {
            setStore((prev) => {
              const next = updater(prev);
              storeRef.current = next;
              return next;
            });
          }}
          onUpdateCompanyDetails={onUpdateCompanyDetails}
          onUploadLogoFile={handleUploadStoreLogo}
          onSaveBasicDetails={handleSaveBasicDetails}
          onPersistStore={async (nextStore, options) => {
            const target = nextStore ?? storeRef.current;
            if (!hasRemoteSession && !isSupabaseAuthenticated) {
              return {
                ok: false,
                error: 'Sign in to your Supabase workspace before saving Store content settings.',
              };
            }
            if (options?.syncCatalogues) {
              setHasManualPublishChange(true);
              onSyncPublishedCatalogues?.(target.publishedCatalogueIds);
            }
            const saved = await persistStoreSync(target, options);
            if (!saved.ok) return saved;

            const verification = await fetchOwnStoreSyncState();
            if (!verification.ok) {
              return {
                ok: false,
                error: verification.error || 'Store settings were saved but could not be verified in Supabase.',
              };
            }
            const remote = verification.storeAppSnapshot;
            const expected = toStoreAppSnapshot(target);
            const matches = Boolean(remote) && Object.entries(expected).every(
              ([key, value]) =>
                JSON.stringify(remote?.[key as keyof StoreAppRemoteSnapshot]) === JSON.stringify(value)
            );
            if (!matches) {
              return {
                ok: false,
                error: 'Supabase did not return the latest Store content settings. Please try saving again.',
              };
            }
            return { ok: true };
          }}
          onSaveAppSettings={async (nextStore) => {
            if (!hasRemoteSession && !isSupabaseAuthenticated) {
              return {
                ok: false,
                error: 'Sign in to your Supabase workspace before saving Store App settings.',
              };
            }

            const saveResult = await persistStoreSync(nextStore);
            if (!saveResult.ok) return saveResult;

            // Read the values back from Supabase before showing a Saved confirmation.
            const verification = await fetchOwnStoreSyncState();
            if (!verification.ok) {
              return {
                ok: false,
                error: verification.error || 'Settings were submitted but could not be verified in Supabase.',
              };
            }

            const savedApp = verification.storeAppSnapshot;
            const matches =
              savedApp?.appName === nextStore.appName &&
              savedApp?.appEnabled === nextStore.appEnabled &&
              savedApp?.appInstallBanner === nextStore.appInstallBanner &&
              savedApp?.appPushAlerts === nextStore.appPushAlerts;

            if (!matches) {
              return {
                ok: false,
                error: 'Supabase did not return the latest App settings. Please try Save Changes again.',
              };
            }

            return { ok: true };
          }}
          onSaveDesignSettings={async (nextStore) => {
            if (!hasRemoteSession && !isSupabaseAuthenticated) {
              return {
                ok: false,
                error: 'Sign in to your Supabase workspace before saving Themes or Site Menu settings.',
              };
            }

            const saveResult = await persistStoreSync(nextStore);
            if (!saveResult.ok) return saveResult;

            const verification = await fetchOwnStoreSyncState();
            if (!verification.ok) {
              return {
                ok: false,
                error: verification.error || 'Design settings were submitted but could not be verified in Supabase.',
              };
            }

            const saved = verification.storeAppSnapshot;
            const matches =
              saved?.selectedThemeId === nextStore.selectedThemeId &&
              saved?.accentColor === nextStore.accentColor &&
              saved?.headerStyle === nextStore.headerStyle &&
              saved?.showStoreBanner === nextStore.showStoreBanner &&
              JSON.stringify(saved?.siteMenuItems ?? []) === JSON.stringify(nextStore.siteMenuItems);

            if (!matches) {
              return {
                ok: false,
                error: 'Supabase did not return the latest Theme or Site Menu settings. Please try again.',
              };
            }

            return { ok: true };
          }}
          onAddCustomer={async (input) => {
            if (!hasRemoteSession && !isSupabaseAuthenticated) {
              return {
                ok: false,
                error: 'Sign in to save customers to your Supabase workspace.',
              };
            }
            return addStoreCustomer(input);
          }}
          onDeleteCustomer={async (customerId) => {
            if (!hasRemoteSession && !isSupabaseAuthenticated) {
              return {
                ok: false,
                error: 'Sign in to remove customers from your Supabase workspace.',
              };
            }
            return deleteStoreCustomer(customerId);
          }}
          onBack={() => setActiveSubPage(null)}
          onNotify={(msg) => setToastMessage(msg)}
        />
      );
    }

    return (
      <StoreSubPagesPart2
        pageId={activeSubPage as StorePart2Id}
        store={store}
        companyDetails={companyDetails}
        publishedCount={publishedCount}
        onUpdateStore={setStore}
        onPersistStore={(nextStore) => {
          const target = nextStore ?? store;
          const patch =
            activeSubPage === 'taxes' && target.gstin !== companyDetails.gstin
              ? { gstin: target.gstin }
              : undefined;
          if (patch) {
            onUpdateCompanyDetails({ ...companyDetails, gstin: target.gstin });
          }
          return persistStoreSync(target, { companyPatch: patch });
        }}
        onBack={() => setActiveSubPage(null)}
        onNotify={(msg) => setToastMessage(msg)}
      />
    );
  }

  return (
    <div className="relative flex min-h-dvh w-full flex-col overflow-x-hidden bg-[#050B18] text-white">
      {/* Subtle KivoSell dark navy & blue-cyan ambient glow */}
      <div
        className="pointer-events-none fixed inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <div className="absolute -top-44 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-gradient-to-b from-[#1261FF]/14 via-[#00C6E8]/8 to-transparent blur-3xl" />
      </div>

      {/* Store Header */}
      <header className="pt-safe sticky top-0 z-30 border-b border-[#152544] bg-[#081020]/95 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-4xl items-center gap-3 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Dashboard"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[#CBD5E1] transition-colors hover:bg-[#12203A] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8]"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="min-w-0 flex-1">
            <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight text-white">
              Online Store
            </h1>
            <p className="text-xs text-[#94A3B8] truncate">
              {companyDetails.companyName.trim() || 'Your KivoSell Store'}
            </p>
          </div>
        </div>
      </header>

      {/* Main Scrollable Content */}
      <main className="relative z-10 mx-auto w-full max-w-4xl flex-1 space-y-6 px-4 py-5 pb-28 sm:px-6 sm:py-6">
        {/* 1a. Store Website Card */}
        <section
          aria-label="Store Website"
          className="rounded-3xl border border-[#1B2E52] bg-gradient-to-br from-[#0D1729] via-[#0F1F3B] to-[#0B162C] p-5 shadow-[0_16px_44px_-20px_rgba(2,8,23,0.95)]"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1261FF]/25 to-[#00C6E8]/20 text-[#00C6E8]">
                <Globe className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="font-display text-base font-bold text-white">
                  Store Website
                </h2>
                <p className="mt-0.5 text-xs sm:text-sm font-medium text-[#00C6E8] break-all">
                  {storeWebsiteUrl}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <div
              role="status"
              aria-label="Website launch pending"
              title="This is a status indicator, not an active share button"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 text-xs sm:text-sm font-bold text-amber-200"
            >
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              <span>Launch Pending</span>
            </div>

            <button
              type="button"
              onClick={() => setIsEditDomainOpen(true)}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#1E355E] bg-[#081020] px-4 text-xs sm:text-sm font-semibold text-[#CBD5E1] transition-colors hover:border-[#00C6E8]/60 hover:text-white"
            >
              <Pencil className="h-4 w-4 text-[#00C6E8]" aria-hidden="true" />
              <span>Edit Domain</span>
            </button>
          </div>
          <p className="mt-3 text-xs text-amber-200/90">
            Public customer storefront is still being built. This address is not ready to share until public storefront hosting and routing are connected.
          </p>
        </section>

        {/* 1b. Store App Card */}
        <section
          aria-label="Store App"
          className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5 shadow-[0_14px_38px_-18px_rgba(2,8,23,0.9)]"
        >
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#1E355E] bg-[#081020] text-[#00C6E8]">
              <Smartphone className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-base font-bold text-white">
                Store App
              </h2>
              <p className="mt-0.5 text-xs sm:text-sm font-medium text-[#94A3B8] break-all">
                {storeAppUrl}
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => handleShareLink(storeAppUrl, 'Store app link')}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#1E355E] bg-[#081020] px-4 text-xs sm:text-sm font-semibold text-white transition-colors hover:border-[#00C6E8]/60 hover:text-[#00C6E8]"
            >
              <Share2 className="h-4 w-4 text-[#00C6E8]" aria-hidden="true" />
              <span>Share App Link</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSubPage('manage-app')}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#1E355E] bg-[#081020] px-4 text-xs sm:text-sm font-semibold text-[#CBD5E1] transition-colors hover:border-[#00C6E8]/60 hover:text-white"
            >
              <span>Manage App</span>
              <ChevronRight className="h-4 w-4 text-[#00C6E8]" aria-hidden="true" />
            </button>
          </div>
        </section>

        {/* 1c. Published Catalogues Card */}
        <section
          aria-label="Published Catalogues"
          className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5 shadow-[0_14px_38px_-18px_rgba(2,8,23,0.9)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#1E355E] bg-[#081020] text-[#00C6E8]">
                <BookOpen className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-base font-bold text-white">
                  Published Catalogues
                </h2>
                <p className="text-xs font-medium tabular-nums text-[#94A3B8]">
                  {publishedCount}{' '}
                  {publishedCount === 1 ? 'catalogue' : 'catalogues'} live on
                  store
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsPublishModalOpen(true)}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-4 text-xs sm:text-sm font-bold text-white shadow-[0_8px_20px_-6px_rgba(0,198,232,0.5)] hover:brightness-110 active:scale-[0.98]"
            >
              <span>Publish Catalogues</span>
            </button>
          </div>

          <p className="mt-3 text-[11px] text-[#94A3B8]">
            Catalogue Settings: {catalogueSettings.catalogueLayout === 'list' ? 'List' : 'Grid'} layout
            {' · '}
            {catalogueSettings.showPrices ? 'Prices shown' : 'Prices hidden'}
            {' · '}
            {catalogueSettings.showSku ? 'SKU shown' : 'SKU hidden'}
            {' · '}
            {catalogueSettings.whatsappEnquiry ? 'WhatsApp enquiry on' : 'WhatsApp enquiry off'}
            {' · '}
            Default {catalogueSettings.defaultVisibility}
          </p>

          {publishedCount === 0 && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2.5 rounded-2xl border border-amber-400/35 bg-amber-500/10 px-4 py-3 text-xs sm:text-sm text-amber-200"
            >
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-300"
                aria-hidden="true"
              />
              <span>
                No catalogues are published yet. Select at least one catalogue
                to display products on your online store.
              </span>
            </div>
          )}
        </section>

        {/* 1d. Additional Store Quick Options */}
        <section aria-label="Additional Options">
          <h3 className="mb-2.5 px-1 text-[11px] font-bold tracking-[0.14em] text-[#00C6E8]">
            STORE MANAGEMENT
          </h3>
          <div className="overflow-hidden rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 divide-y divide-[#162747]">
            <button
              type="button"
              onClick={() => setIsEditDomainOpen(true)}
              className="group flex min-h-[60px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[#132240] sm:px-5"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#1E355E] bg-[#081020] text-[#00C6E8]">
                  <Globe className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white group-hover:text-[#00C6E8]">
                    Edit Domain
                  </p>
                  <p className="text-xs text-[#94A3B8] truncate">
                    {store.domain}
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-[#64748B] group-hover:text-[#00C6E8]" />
            </button>

            <button
              type="button"
              onClick={() => setActiveSubPage('manage-app')}
              className="group flex min-h-[60px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[#132240] sm:px-5"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#1E355E] bg-[#081020] text-[#00C6E8]">
                  <Smartphone className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white group-hover:text-[#00C6E8]">
                    Manage App
                  </p>
                  <p className="text-xs text-[#94A3B8] truncate">
                    Configure store app settings and install prompts
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-[#64748B] group-hover:text-[#00C6E8]" />
            </button>

            <button
              type="button"
              onClick={() => setActiveSubPage('customer-management')}
              className="group flex min-h-[60px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[#132240] sm:px-5"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#1E355E] bg-[#081020] text-[#00C6E8]">
                  <Users className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white group-hover:text-[#00C6E8]">
                    Customer Management
                  </p>
                  <p className="text-xs text-[#94A3B8] truncate">
                    Add and organize your store customer directory
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-[#64748B] group-hover:text-[#00C6E8]" />
            </button>
          </div>
        </section>

        {/* 2–5. Categorized Store Sections (DESIGN, CONTENT, MARKETING, SETTINGS) */}
        {STORE_SECTION_GROUPS.map((group) => (
          <section key={group.heading} aria-label={group.heading}>
            <h3 className="mb-2.5 px-1 text-[11px] font-bold tracking-[0.14em] text-[#00C6E8]">
              {group.heading}
            </h3>

            <div className="overflow-hidden rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 divide-y divide-[#162747] shadow-[0_14px_38px_-18px_rgba(2,8,23,0.9)]">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveSubPage(item.id)}
                    className="group flex min-h-[62px] w-full items-center justify-between gap-3.5 px-4 py-3 text-left transition-colors hover:bg-[#132240] active:bg-[#172A4E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#00C6E8] sm:px-5"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3.5">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#1E355E] bg-[#081020] text-[#00C6E8] group-hover:border-[#00C6E8]/45">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm sm:text-[15px] font-semibold text-white group-hover:text-[#00C6E8] truncate">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-xs text-[#94A3B8] truncate">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    <ChevronRight
                      className="h-4 w-4 shrink-0 text-[#64748B] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#00C6E8]"
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </main>

      {/* Modals */}
      <EditDomainModal
        isOpen={isEditDomainOpen}
        initialDomain={store.domain}
        onClose={() => setIsEditDomainOpen(false)}
        onSave={async (nextDomain) => {
          const nextStore: StoreState = { ...store, domain: nextDomain };
          const nextSlug = normalizePublicSlugFromDomainOrSlug(
            nextDomain,
            companyDetails.companyName
          );
          const res = await persistStoreSync(nextStore, {
            companyPatch: { domain: nextDomain },
            publicSlug: nextSlug,
          });
          if (!res.ok) {
            throw new Error(res.error || 'Store domain could not be saved. Your current domain has not been changed.');
          }
          setStore(nextStore);
          onUpdateCompanyDetails({ ...companyDetails, domain: nextDomain });
          setIsEditDomainOpen(false);
          setToastMessage(`Store domain updated to ${nextDomain}.`);
        }}
      />

      <PublishCataloguesModal
        isOpen={isPublishModalOpen}
        catalogues={catalogues}
        selectedIds={validPublishedIds}
        onClose={() => setIsPublishModalOpen(false)}
        onSaveSelection={(nextIds) => {
          setHasManualPublishChange(true);
          const nextStore: StoreState = {
            ...store,
            publishedCatalogueIds: nextIds,
          };
          setStore(nextStore);
          onSyncPublishedCatalogues?.(nextIds);
          setIsPublishModalOpen(false);
          void persistStoreSync(nextStore, { syncCatalogues: true }).then(
            (res) => {
              if (res.ok) {
                setToastMessage(
                  `${nextIds.length} catalogue${
                    nextIds.length === 1 ? '' : 's'
                  } published to store.`
                );
              }
            }
          );
        }}
      />

      {/* Toast */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 z-40 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center justify-between gap-3 rounded-2xl border border-[#00C6E8]/45 bg-[#0D1729]/95 px-4 py-3 text-xs sm:text-sm font-medium text-white shadow-2xl backdrop-blur-md"
        >
          <span className="min-w-0 flex-1">{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            aria-label="Dismiss toast"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#94A3B8] hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}

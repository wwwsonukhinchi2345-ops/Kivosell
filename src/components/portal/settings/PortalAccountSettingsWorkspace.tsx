import { ArrowLeft, Search, Settings as SettingsIcon } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { PORTAL_NAVIGATION } from '../../../data/portalSampleData';
import {
  DEFAULT_CATALOGUE_SETTINGS,
  fetchOwnCatalogueSettings,
  saveOwnCatalogueSettings,
  toPortalCataloguePreferences,
  type CatalogueSettingsData,
} from '../../../services/catalogueSettingsService';
import {
  mapCompanyRecordToDetails,
  updateOwnCompanyProfile,
  uploadCompanyLogoFile,
  type CompanyEditablePatch,
} from '../../../services/companiesService';
import {
  applyRemoteSyncToStoreBuilderState,
  buildPublicStorefrontPatchFromConfig,
  fetchOwnStoreSyncState,
  saveOwnStoreSyncState,
} from '../../../services/storeSettingsService';
import type { PendingTeamInvite } from '../../../services/teamAccessService';
import type {
  AccountSettingsState,
  CataloguePreferencesSettings,
} from '../../../types/accountSettings';
import type { Catalogue, Order, Product } from '../../../types/portal';
import type {
  BusinessTypeOption,
  CompanyDetailsData,
} from '../../../types/settings';
import type {
  StoreBuilderConfig,
  StoreBuilderPersistedState,
} from '../../../types/storeBuilder';
import {
  downloadMerchantWorkspaceJsonExport,
  loadAccountSettingsState,
  saveAccountSettingsState,
} from '../../../utils/accountSettingsStorage';
import {
  loadStoreBuilderState,
  readStoreImageFileAsDataUrl,
  saveStoreBuilderState,
} from '../../../utils/storeBuilderStorage';
import { StoreDesignPanel } from '../store/StoreDesignAndHomepagePanel';
import { StoreMenuBuilderPanel } from '../store/StoreNavigationFooterPanel';
import { StorePagesPanel } from '../store/StorePagesAndSeoPanel';
import {
  DeveloperApiPanel,
  MetalRatesPanel,
  PlansAndBillingPanel,
  SupportAndMorePanel,
} from './SettingsAdvancedSupportPanels';
import {
  CompanyDetailsSettingsPanel,
  DomainSettingsPanel,
  TeamAccountAccessPanel,
} from './SettingsBusinessProfilePanels';
import {
  CatalogueTileSettingsPanel,
  CustomFieldsSettingsPanel,
  ProductOptionsSettingsPanel,
  ProductTileSettingsPanel,
  ProductTypeSettingsPanel,
} from './SettingsContentLayoutPanels';
import {
  CouponsPanel,
  CustomerGroupsPanel,
  MarketingTrackingPanel,
  ReportsAnalyticsPanel,
  WebhooksSettingsPanel,
} from './SettingsMarketingOperationsPanels';
import {
  PaymentGatewaySettingsPanel,
  ShippingCostSettingsPanel,
  TaxSettingsPanel,
} from './SettingsPaymentsShippingTaxPanels';
import {
  CatalogueSettingsPanel,
  CheckoutSettingsPanel,
  GeneralSettingsPanel,
  InventorySettingsPanel,
  LanguageSettingsPanel,
  PrivacySettingsPanel,
} from './SettingsStoreOpsPanels';

interface PortalAccountSettingsWorkspaceProps {
  isSupabaseAuthenticated?: boolean;
  isActiveWorkspaceOwner?: boolean;
  merchantBusinessId: string;
  businessName: string;
  merchantOwnerName?: string;
  merchantPhone?: string;
  companyDetails?: Partial<CompanyDetailsData>;
  activeSubNavId: string;
  catalogues: Catalogue[];
  products: Product[];
  orders: Order[];
  pendingInvites?: PendingTeamInvite[];
  acceptingInviteId?: string | null;
  onAcceptInvite?: (invite: PendingTeamInvite) => void | Promise<void>;
  onWorkspaceRefresh?: () => void | Promise<void>;
  onSelectSubNav: (subId: string) => void;
  onBackToOverview: () => void;
  onOpenProductsWorkspace: () => void;
  onOpenStoreManagement: () => void;
  onUpdateCompanyDetails?: (patch: Partial<CompanyDetailsData>) => void;
  onNotify: (message: string) => void;
}

export function PortalAccountSettingsWorkspace({
  isSupabaseAuthenticated,
  isActiveWorkspaceOwner = true,
  merchantBusinessId,
  businessName,
  merchantOwnerName,
  merchantPhone,
  companyDetails,
  activeSubNavId,
  catalogues,
  products,
  orders,
  pendingInvites,
  acceptingInviteId,
  onAcceptInvite,
  onWorkspaceRefresh,
  onSelectSubNav,
  onBackToOverview,
  onOpenProductsWorkspace,
  onOpenStoreManagement,
  onUpdateCompanyDetails,
  onNotify,
}: PortalAccountSettingsWorkspaceProps) {
  const [quickJumpQuery, setQuickJumpQuery] = useState('');
  const [hasRemoteSession, setHasRemoteSession] = useState(
    Boolean(isSupabaseAuthenticated)
  );
  const [isSavingCompanyDetails, setIsSavingCompanyDetails] = useState(false);

  const [settingsState, setSettingsState] = useState<AccountSettingsState>(() =>
    loadAccountSettingsState({
      merchantBusinessId,
      businessName,
      merchantOwnerName,
      merchantPhone,
      companyDetails,
    })
  );

  const [storeState, setStoreState] = useState<StoreBuilderPersistedState>(() =>
    loadStoreBuilderState({
      merchantBusinessId,
      businessName,
      merchantPhone,
      companyDetails,
      catalogues,
      products,
    })
  );

  const [catalogueDbSettings, setCatalogueDbSettings] =
    useState<CatalogueSettingsData>(DEFAULT_CATALOGUE_SETTINGS);
  const [catalogueLoading, setCatalogueLoading] = useState(false);
  const [catalogueSaving, setCatalogueSaving] = useState(false);
  const [catalogueError, setCatalogueError] = useState<string | null>(null);

  const loadSupabaseCatalogueSettings = useCallback(async () => {
    setCatalogueLoading(true);
    setCatalogueError(null);
    const res = await fetchOwnCatalogueSettings();
    setCatalogueLoading(false);

    if (!res.ok) {
      if (!res.unauthenticated && !res.notConfigured) {
        setCatalogueError(
          res.error || 'Unable to load catalogue settings from Supabase.'
        );
      } else {
        setCatalogueError(res.error || null);
      }
      return;
    }

    setHasRemoteSession(true);
    setCatalogueDbSettings(res.settings);
    const prefs = toPortalCataloguePreferences(res.settings);
    setSettingsState((prev) => ({
      ...prev,
      cataloguePreferences: prefs,
    }));
  }, []);

  const loadRemoteStoreAndCompanySync = useCallback(async () => {
    const syncRes = await fetchOwnStoreSyncState();
    if (!syncRes.ok) {
      if (syncRes.unauthenticated || syncRes.notConfigured) {
        setHasRemoteSession(Boolean(isSupabaseAuthenticated));
      }
      return;
    }

    setHasRemoteSession(true);
    setStoreState((prev) => {
      const merged = applyRemoteSyncToStoreBuilderState(prev, syncRes);
      saveStoreBuilderState(merchantBusinessId, merged);
      return merged;
    });

    if (syncRes.company) {
      const mappedCompany = mapCompanyRecordToDetails(
        syncRes.company,
        syncRes.email,
        companyDetails
      );
      onUpdateCompanyDetails?.(mappedCompany);
      setSettingsState((prev) => {
        const remoteGeneral =
          syncRes.rawSettings?.accountGeneral &&
          typeof syncRes.rawSettings.accountGeneral === 'object' &&
          !Array.isArray(syncRes.rawSettings.accountGeneral)
            ? (syncRes.rawSettings.accountGeneral as Partial<
                AccountSettingsState['general']
              >)
            : null;
        const next: AccountSettingsState = {
          ...prev,
          tax: {
            ...prev.tax,
            gstin: mappedCompany.gstin || prev.tax.gstin,
            gstRegistered: Boolean(mappedCompany.gstin || prev.tax.gstin),
          },
          general: remoteGeneral
            ? { ...prev.general, ...remoteGeneral }
            : prev.general,
        };
        saveAccountSettingsState(merchantBusinessId, next);
        return next;
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [merchantBusinessId, isSupabaseAuthenticated]);

  useEffect(() => {
    setSettingsState(
      loadAccountSettingsState({
        merchantBusinessId,
        businessName,
        merchantOwnerName,
        merchantPhone,
        companyDetails,
      })
    );
    setStoreState(
      loadStoreBuilderState({
        merchantBusinessId,
        businessName,
        merchantPhone,
        companyDetails,
        catalogues,
        products,
      })
    );
    void loadSupabaseCatalogueSettings();
    void loadRemoteStoreAndCompanySync();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    merchantBusinessId,
    loadSupabaseCatalogueSettings,
    loadRemoteStoreAndCompanySync,
  ]);

  useEffect(() => {
    if (activeSubNavId === 'set-catalogue-settings') {
      void loadSupabaseCatalogueSettings();
    } else if (
      activeSubNavId === 'set-business-profile' ||
      activeSubNavId === 'set-domain' ||
      activeSubNavId === 'set-custom-themes' ||
      activeSubNavId === 'set-taxes' ||
      activeSubNavId === 'set-general'
    ) {
      void loadRemoteStoreAndCompanySync();
    }
  }, [
    activeSubNavId,
    loadSupabaseCatalogueSettings,
    loadRemoteStoreAndCompanySync,
  ]);

  const commitSettings = (
    updater: (prev: AccountSettingsState) => AccountSettingsState
  ) => {
    setSettingsState((prev) => {
      const next = updater(prev);
      saveAccountSettingsState(merchantBusinessId, next);
      return next;
    });
  };

  const commitStoreConfig = (
    updater: (prev: StoreBuilderConfig) => StoreBuilderConfig
  ): StoreBuilderConfig => {
    let computedSavedConfig = storeState.savedConfig;
    setStoreState((prev) => {
      const nextSaved = updater(prev.savedConfig);
      computedSavedConfig = nextSaved;
      const nextState: StoreBuilderPersistedState = {
        ...prev,
        savedConfig: nextSaved,
        lastSavedAt: new Date().toISOString(),
      };
      saveStoreBuilderState(merchantBusinessId, nextState);
      return nextState;
    });
    return computedSavedConfig;
  };

  const persistRemoteStoreConfig = async (
    nextSavedConfig: StoreBuilderConfig,
    options?: {
      companyPatch?: CompanyEditablePatch;
      includePublicStorefront?: boolean;
    }
  ) => {
    if (!hasRemoteSession && !isSupabaseAuthenticated) {
      return { ok: true };
    }
    return saveOwnStoreSyncState({
      companyPatch: options?.companyPatch,
      storeBuilderSnapshot: {
        publicationStatus: storeState.publicationStatus,
        savedConfig: nextSavedConfig,
        publishedConfig: storeState.publishedConfig,
        lastSavedAt: new Date().toISOString(),
        lastPublishedAt: storeState.lastPublishedAt,
      },
      publicStorefrontPatch: options?.includePublicStorefront
        ? buildPublicStorefrontPatchFromConfig(
            nextSavedConfig,
            storeState.publicationStatus
          )
        : undefined,
    });
  };

  const handleSavePortalCataloguePreferences = async (
    next: CataloguePreferencesSettings
  ) => {
    setCatalogueSaving(true);
    setCatalogueError(null);

    const res = await saveOwnCatalogueSettings({
      defaultLayout: next.defaultLayout,
      catalogueLayout: next.defaultLayout,
      productsPerPage: next.productsPerPage,
      defaultVisibility: next.defaultVisibility,
      productSorting: next.productSorting,
      displayProductCount: next.displayProductCount,
      displayProductPrices: next.displayProductPrices,
      showPrices: next.displayProductPrices,
    });

    setCatalogueSaving(false);

    if (!res.ok) {
      const msg =
        res.error || 'Unable to save catalogue settings to Supabase.';
      setCatalogueError(msg);
      onNotify(msg);
      return;
    }

    setCatalogueDbSettings(res.settings);
    const savedPrefs = toPortalCataloguePreferences(res.settings);
    setSettingsState((prev) => ({
      ...prev,
      cataloguePreferences: savedPrefs,
    }));

    commitStoreConfig((prev) => ({
      ...prev,
      catalogueDisplay: {
        ...prev.catalogueDisplay,
        layout: savedPrefs.defaultLayout,
        showProductCount: savedPrefs.displayProductCount,
      },
      productDisplay: {
        ...prev.productDisplay,
        layout: savedPrefs.defaultLayout,
        showPrice: savedPrefs.displayProductPrices,
        showSku: res.settings.showSku,
      },
    }));

    onNotify('Catalogue settings saved and synced with storefront.');
  };

  const settingsNavConfig = useMemo(
    () => PORTAL_NAVIGATION.find((n) => n.id === 'account-settings'),
    []
  );

  const activeItemMeta = useMemo(() => {
    return (
      settingsNavConfig?.subItems.find((s) => s.id === activeSubNavId) ??
      settingsNavConfig?.subItems[0]
    );
  }, [settingsNavConfig, activeSubNavId]);

  const matchingSubItems = useMemo(() => {
    const q = quickJumpQuery.trim().toLowerCase();
    if (!q || !settingsNavConfig) return [];
    return settingsNavConfig.subItems.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        (item.group ?? '').toLowerCase().includes(q)
    );
  }, [quickJumpQuery, settingsNavConfig]);

  const handleUploadCompanyLogo = async (
    file: File
  ): Promise<string | null> => {
    if (!hasRemoteSession && !isSupabaseAuthenticated) {
      return readStoreImageFileAsDataUrl(file);
    }

    if (!isActiveWorkspaceOwner) {
      onNotify(
        'Only the Company Owner can update the logo for a shared team workspace.'
      );
      return null;
    }

    const res = await uploadCompanyLogoFile(file);
    if (!res.ok || !res.logoUrl) {
      throw new Error(res.error || 'Unable to upload company logo.');
    }

    const nextConfig = commitStoreConfig((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        storeLogoUrl: res.logoUrl ?? prev.profile.storeLogoUrl,
      },
      footer: {
        ...prev.footer,
        logoUrl: res.logoUrl ?? prev.footer.logoUrl,
      },
    }));
    void persistRemoteStoreConfig(nextConfig);

    onUpdateCompanyDetails?.({ businessLogoUrl: res.logoUrl });
    onNotify('Company logo uploaded and saved.');
    return res.logoUrl;
  };

  const handleSaveCompanyDetails = async (payload: {
    storeProfilePatch: Partial<StoreBuilderConfig['profile']>;
    gstin: string;
    contactPerson: string;
    businessType: BusinessTypeOption | '';
    businessCategory: string;
  }) => {
    const isRemote = hasRemoteSession || Boolean(isSupabaseAuthenticated);

    if (isRemote) {
      if (!isActiveWorkspaceOwner) {
        onNotify(
          'Only the Company Owner can modify Company Details in this shared workspace.'
        );
        return;
      }
      setIsSavingCompanyDetails(true);
      const rawLogo = (payload.storeProfilePatch.storeLogoUrl ?? '').trim();
      const logoPatch: Pick<CompanyEditablePatch, 'logo_url'> =
        rawLogo === ''
          ? { logo_url: null }
          : rawLogo.startsWith('https://') || rawLogo.startsWith('http://')
            ? { logo_url: rawLogo }
            : {};

      const companySave = await updateOwnCompanyProfile({
        company_name: payload.storeProfilePatch.businessName?.trim(),
        phone_number: payload.storeProfilePatch.contactPhone?.trim() ?? '',
        address: payload.storeProfilePatch.businessAddress?.trim() ?? '',
        about_you:
          payload.storeProfilePatch.businessDescription?.trim() ?? '',
        website_url:
          payload.storeProfilePatch.socialLinks?.website?.trim() ?? '',
        gstin: payload.gstin,
        contact_person: payload.contactPerson.trim(),
        business_type: payload.businessType,
        business_category: payload.businessCategory.trim(),
        ...logoPatch,
      });

      if (!companySave.ok) {
        setIsSavingCompanyDetails(false);
        onNotify(
          companySave.error || 'Unable to save Company Details to Supabase.'
        );
        return;
      }

      const nextSavedConfig = commitStoreConfig((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          ...payload.storeProfilePatch,
        },
        footer: {
          ...prev.footer,
          logoUrl:
            payload.storeProfilePatch.storeLogoUrl ?? prev.footer.logoUrl,
          businessDescription:
            payload.storeProfilePatch.businessDescription ??
            prev.footer.businessDescription,
          contactPhone:
            payload.storeProfilePatch.contactPhone ?? prev.footer.contactPhone,
          email: payload.storeProfilePatch.businessEmail ?? prev.footer.email,
          address:
            payload.storeProfilePatch.businessAddress ?? prev.footer.address,
        },
      }));

      const syncSave = await persistRemoteStoreConfig(nextSavedConfig, {
        includePublicStorefront: true,
      });
      setIsSavingCompanyDetails(false);

      commitSettings((prev) => ({
        ...prev,
        tax: {
          ...prev.tax,
          gstin: payload.gstin,
          gstRegistered: Boolean(payload.gstin),
        },
      }));

      if (companySave.company) {
        onUpdateCompanyDetails?.(
          mapCompanyRecordToDetails(
            companySave.company,
            payload.storeProfilePatch.businessEmail ||
              companyDetails?.emailAddress ||
              '',
            companyDetails
          )
        );
      }

      if (!syncSave.ok) {
        onNotify(
          syncSave.error ||
            'Company Details saved, but syncing storefront settings failed.'
        );
        return;
      }

      onNotify('Company Details saved and synced across Portal & Storefront.');
      return;
    }

    commitStoreConfig((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        ...payload.storeProfilePatch,
      },
      footer: {
        ...prev.footer,
        logoUrl:
          payload.storeProfilePatch.storeLogoUrl ?? prev.footer.logoUrl,
        businessDescription:
          payload.storeProfilePatch.businessDescription ??
          prev.footer.businessDescription,
        contactPhone:
          payload.storeProfilePatch.contactPhone ?? prev.footer.contactPhone,
        email: payload.storeProfilePatch.businessEmail ?? prev.footer.email,
        address:
          payload.storeProfilePatch.businessAddress ?? prev.footer.address,
      },
    }));

    commitSettings((prev) => ({
      ...prev,
      tax: {
        ...prev.tax,
        gstin: payload.gstin,
        gstRegistered: Boolean(payload.gstin),
      },
    }));

    onUpdateCompanyDetails?.({
      companyName: payload.storeProfilePatch.businessName,
      businessLogoUrl: payload.storeProfilePatch.storeLogoUrl,
      mobileNumber: payload.storeProfilePatch.contactPhone,
      emailAddress: payload.storeProfilePatch.businessEmail,
      businessAddress: payload.storeProfilePatch.businessAddress,
      aboutYou: payload.storeProfilePatch.businessDescription,
      websiteUrl: payload.storeProfilePatch.socialLinks?.website,
      gstin: payload.gstin,
      contactPerson: payload.contactPerson,
      businessType: payload.businessType,
      businessCategory: payload.businessCategory,
    });

    onNotify('Company Details saved and synced across Portal & Storefront.');
  };

  const handleExportWorkspaceJson = () => {
    const maskPhone = settingsState.privacy.maskCustomerPhoneInExports;
    const sanitizedOrders = orders.map((ord) => ({
      ...ord,
      customer: {
        ...ord.customer,
        phone: maskPhone ? '******' + ord.customer.phone.slice(-4) : ord.customer.phone,
      },
    }));

    downloadMerchantWorkspaceJsonExport({
      exportedAt: new Date().toISOString(),
      merchantBusinessId,
      businessName,
      accountSettings: settingsState,
      storeConfig: storeState.savedConfig,
      cataloguesCount: catalogues.length,
      productsCount: products.length,
      ordersCount: sanitizedOrders.length,
      orders: sanitizedOrders,
    });
    onNotify('Downloaded merchant workspace JSON export.');
  };

  return (
    <div className="space-y-6">
      {/* Top Account Settings Header Toolbar */}
      <div className="flex flex-col gap-4 rounded-2xl border border-[#1E2D47] bg-[#101C32] p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToOverview}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#1E2D47] bg-[#0D1729] text-[#94A3B8] hover:text-white"
            aria-label="Back to Overview"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <SettingsIcon className="h-4 w-4 text-[#00C6E8]" />
              <h1 className="font-display text-lg font-bold text-white sm:text-xl">
                Account Settings
              </h1>
              {activeItemMeta?.group && (
                <span className="rounded-md border border-[#1E2D47] bg-[#0D1729] px-2 py-0.5 text-[11px] font-semibold text-[#00C6E8]">
                  {activeItemMeta.group}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-[#94A3B8]">
              Configuring <span className="font-semibold text-white">{activeItemMeta?.label}</span> for {storeState.savedConfig.profile.businessName || businessName}
            </p>
          </div>
        </div>

        {/* Quick Search / Jump Across 37 Settings */}
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
          <input
            type="text"
            value={quickJumpQuery}
            onChange={(e) => setQuickJumpQuery(e.target.value)}
            placeholder="Jump to any setting..."
            className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] py-2 pl-9 pr-3 text-xs text-white placeholder-[#64748B] focus:border-[#00C6E8] focus:outline-none"
          />
          {matchingSubItems.length > 0 && (
            <div className="absolute right-0 top-full z-30 mt-2 max-h-64 w-full overflow-y-auto rounded-xl border border-[#1E2D47] bg-[#0D1729] p-1.5 shadow-2xl">
              {matchingSubItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectSubNav(item.id);
                    setQuickJumpQuery('');
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs text-white hover:bg-[#101C32]"
                >
                  <span>{item.label}</span>
                  <span className="text-[10px] text-[#64748B]">
                    {item.group}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Active Settings Sub-Page */}
      {activeSubNavId === 'set-business-profile' && (
        <CompanyDetailsSettingsPanel
          storeConfig={storeState.savedConfig}
          merchantOwnerName={merchantOwnerName}
          companyDetails={companyDetails}
          initialGstin={settingsState.tax.gstin}
          isSaving={isSavingCompanyDetails}
          onUploadLogoFile={handleUploadCompanyLogo}
          onSaveCompanyDetails={handleSaveCompanyDetails}
          onNotify={onNotify}
        />
      )}

      {activeSubNavId === 'set-team-access' && (
        <TeamAccountAccessPanel
          isSupabaseAuthenticated={hasRemoteSession || Boolean(isSupabaseAuthenticated)}
          teamMembers={settingsState.teamMembers}
          pendingInvites={pendingInvites}
          acceptingInviteId={acceptingInviteId}
          onAcceptInvite={onAcceptInvite}
          onTeamContextChanged={onWorkspaceRefresh}
          onChangeTeamMembers={(next) =>
            commitSettings((prev) => ({ ...prev, teamMembers: next }))
          }
          onNotify={onNotify}
        />
      )}

      {activeSubNavId === 'set-domain' && (
        <DomainSettingsPanel
          domain={storeState.savedConfig.domain}
          onSaveDomain={(nextDomain) => {
            const nextConfig = commitStoreConfig((prev) => ({
              ...prev,
              domain: nextDomain,
              seo: { ...prev.seo, storeSlug: nextDomain.storeSlug },
            }));
            const fullDomain = `${nextDomain.storeSlug}.kivosell.store`;
            onUpdateCompanyDetails?.({ domain: fullDomain });
            if (hasRemoteSession || isSupabaseAuthenticated) {
              void persistRemoteStoreConfig(nextConfig, {
                companyPatch: { domain: fullDomain },
                includePublicStorefront: true,
              }).then((res) => {
                if (!res.ok) {
                  onNotify(
                    res.error || 'Unable to save domain settings to Supabase.'
                  );
                  return;
                }
                onNotify('Domain preferences saved and synced.');
              });
              return;
            }
            onNotify('Domain preferences saved to Store Management.');
          }}
          onNotify={onNotify}
        />
      )}

      {activeSubNavId === 'set-payment-gateway' && (
        <PaymentGatewaySettingsPanel
          gateways={settingsState.paymentGateways}
          onChangeGateways={(next) =>
            commitSettings((prev) => ({ ...prev, paymentGateways: next }))
          }
          onNotify={onNotify}
        />
      )}

      {activeSubNavId === 'set-shipping-cost' && (
        <ShippingCostSettingsPanel
          shipping={settingsState.shipping}
          onSaveShipping={(next) => {
            commitSettings((prev) => ({ ...prev, shipping: next }));
            onNotify('Shipping cost settings saved locally.');
          }}
        />
      )}

      {activeSubNavId === 'set-taxes' && (
        <TaxSettingsPanel
          tax={settingsState.tax}
          onSaveTax={(next) => {
            commitSettings((prev) => ({ ...prev, tax: next }));
            onUpdateCompanyDetails?.({ gstin: next.gstin });
            if (hasRemoteSession || isSupabaseAuthenticated) {
              if (!isActiveWorkspaceOwner) {
                onNotify(
                  'Only the Company Owner can update company GSTIN in this shared workspace.'
                );
                return;
              }
              void updateOwnCompanyProfile({ gstin: next.gstin }).then((res) => {
                if (!res.ok) {
                  onNotify(
                    res.error || 'Unable to save GSTIN to Supabase.'
                  );
                  return;
                }
                onNotify('Tax settings & GSTIN saved.');
              });
              return;
            }
            onNotify('Tax settings saved locally.');
          }}
        />
      )}

      {activeSubNavId === 'set-custom-themes' && (
        <StoreDesignPanel
          config={storeState.savedConfig}
          catalogues={catalogues}
          products={products}
          isPublished={storeState.publicationStatus === 'published'}
          onUpdateTheme={(nextTheme) => {
            const nextConfig = commitStoreConfig((prev) => ({
              ...prev,
              theme: nextTheme,
            }));
            void persistRemoteStoreConfig(nextConfig);
            onNotify('Updated Storefront Theme in Store Management.');
          }}
          onOpenFullscreenPreview={onOpenStoreManagement}
        />
      )}

      {activeSubNavId === 'set-product-grid-tile' && (
        <ProductTileSettingsPanel
          mode="grid"
          productDisplay={storeState.savedConfig.productDisplay}
          onChangeProductDisplay={(next) => {
            const nextConfig = commitStoreConfig((prev) => ({
              ...prev,
              productDisplay: next,
            }));
            void persistRemoteStoreConfig(nextConfig);
          }}
          onNotify={onNotify}
        />
      )}

      {activeSubNavId === 'set-product-list-tile' && (
        <ProductTileSettingsPanel
          mode="list"
          productDisplay={storeState.savedConfig.productDisplay}
          onChangeProductDisplay={(next) => {
            const nextConfig = commitStoreConfig((prev) => ({
              ...prev,
              productDisplay: next,
            }));
            void persistRemoteStoreConfig(nextConfig);
          }}
          onNotify={onNotify}
        />
      )}

      {activeSubNavId === 'set-catalogue-grid-tile' && (
        <CatalogueTileSettingsPanel
          catalogueDisplay={storeState.savedConfig.catalogueDisplay}
          onChangeCatalogueDisplay={(next) => {
            const nextConfig = commitStoreConfig((prev) => ({
              ...prev,
              catalogueDisplay: next,
            }));
            void persistRemoteStoreConfig(nextConfig);
          }}
          onNotify={onNotify}
        />
      )}

      {activeSubNavId === 'set-pages' && (
        <StorePagesPanel
          pages={storeState.savedConfig.pages}
          onChangePages={(nextPages) => {
            const nextConfig = commitStoreConfig((prev) => ({
              ...prev,
              pages: nextPages,
            }));
            void persistRemoteStoreConfig(nextConfig);
            onNotify('Storefront pages saved.');
          }}
        />
      )}

      {activeSubNavId === 'set-custom-fields' && (
        <CustomFieldsSettingsPanel
          customFields={settingsState.customFields}
          onChangeCustomFields={(next) =>
            commitSettings((prev) => ({ ...prev, customFields: next }))
          }
          onNotify={onNotify}
        />
      )}

      {activeSubNavId === 'set-product-options' && (
        <ProductOptionsSettingsPanel
          presets={settingsState.productOptionPresets}
          products={products}
          onChangePresets={(next) =>
            commitSettings((prev) => ({ ...prev, productOptionPresets: next }))
          }
          onOpenProductsWorkspace={onOpenProductsWorkspace}
          onNotify={onNotify}
        />
      )}

      {activeSubNavId === 'set-product-type' && (
        <ProductTypeSettingsPanel
          productTypes={settingsState.productTypes}
          onChangeProductTypes={(next) =>
            commitSettings((prev) => ({ ...prev, productTypes: next }))
          }
          onNotify={onNotify}
        />
      )}

      {activeSubNavId === 'set-menu-builder' && (
        <StoreMenuBuilderPanel
          menu={storeState.savedConfig.navigationMenu}
          catalogues={catalogues}
          pages={storeState.savedConfig.pages}
          onChangeMenu={(nextMenu) => {
            const nextConfig = commitStoreConfig((prev) => ({
              ...prev,
              navigationMenu: nextMenu,
            }));
            void persistRemoteStoreConfig(nextConfig);
            onNotify('Storefront navigation menu updated.');
          }}
        />
      )}

      {activeSubNavId === 'set-general' && (
        <GeneralSettingsPanel
          general={settingsState.general}
          onSaveGeneral={(next) => {
            commitSettings((prev) => ({ ...prev, general: next }));
            if (hasRemoteSession || isSupabaseAuthenticated) {
              void saveOwnStoreSyncState({
                accountGeneral: next as unknown as Record<string, unknown>,
              }).then((res) => {
                if (!res.ok) {
                  onNotify(
                    res.error || 'Unable to save general settings to Supabase.'
                  );
                  return;
                }
                onNotify('General settings saved.');
              });
              return;
            }
            onNotify('General settings saved locally.');
          }}
        />
      )}

      {activeSubNavId === 'set-catalogue-settings' && (
        <CatalogueSettingsPanel
          preferences={toPortalCataloguePreferences(catalogueDbSettings)}
          isLoading={catalogueLoading}
          isSaving={catalogueSaving}
          errorMessage={catalogueError}
          onRetry={() => void loadSupabaseCatalogueSettings()}
          onSavePreferences={(next) => {
            void handleSavePortalCataloguePreferences(next);
          }}
        />
      )}

      {activeSubNavId === 'set-language' && (
        <LanguageSettingsPanel
          language={settingsState.language}
          onSaveLanguage={(next) => {
            commitSettings((prev) => ({ ...prev, language: next }));
            onNotify('Language preference saved locally.');
          }}
        />
      )}

      {activeSubNavId === 'set-checkout' && (
        <CheckoutSettingsPanel
          checkout={settingsState.checkout}
          onSaveCheckout={(next) => {
            commitSettings((prev) => ({ ...prev, checkout: next }));
            onNotify('Checkout settings saved locally.');
          }}
        />
      )}

      {activeSubNavId === 'set-privacy' && (
        <PrivacySettingsPanel
          privacy={settingsState.privacy}
          onSavePrivacy={(next) => {
            commitSettings((prev) => ({ ...prev, privacy: next }));
            onNotify('Privacy preferences saved locally.');
          }}
          onExportWorkspaceData={handleExportWorkspaceJson}
          onNotify={onNotify}
        />
      )}

      {activeSubNavId === 'set-inventory' && (
        <InventorySettingsPanel
          inventory={settingsState.inventory}
          products={products}
          onSaveInventory={(next) => {
            commitSettings((prev) => ({ ...prev, inventory: next }));
            onNotify('Inventory settings saved locally.');
          }}
          onOpenProductsWorkspace={onOpenProductsWorkspace}
        />
      )}

      {activeSubNavId === 'set-customer-groups' && (
        <CustomerGroupsPanel
          groups={settingsState.customerGroups}
          orders={orders}
          onChangeGroups={(next) =>
            commitSettings((prev) => ({ ...prev, customerGroups: next }))
          }
          onNotify={onNotify}
        />
      )}

      {activeSubNavId === 'set-coupons' && (
        <CouponsPanel
          coupons={settingsState.coupons}
          onChangeCoupons={(next) =>
            commitSettings((prev) => ({ ...prev, coupons: next }))
          }
          onNotify={onNotify}
        />
      )}

      {activeSubNavId === 'set-reports' && (
        <ReportsAnalyticsPanel
          orders={orders}
          products={products}
          catalogues={catalogues}
        />
      )}

      {activeSubNavId === 'set-fb-pixel' && (
        <MarketingTrackingPanel
          channel="fb-pixel"
          marketing={settingsState.marketing}
          onSaveMarketing={(next) => {
            commitSettings((prev) => ({ ...prev, marketing: next }));
            onNotify('Facebook Pixel preferences saved locally.');
          }}
        />
      )}

      {activeSubNavId === 'set-ga' && (
        <MarketingTrackingPanel
          channel="ga"
          marketing={settingsState.marketing}
          onSaveMarketing={(next) => {
            commitSettings((prev) => ({ ...prev, marketing: next }));
            onNotify('Google Analytics preferences saved locally.');
          }}
        />
      )}

      {activeSubNavId === 'set-gsc' && (
        <MarketingTrackingPanel
          channel="gsc"
          marketing={settingsState.marketing}
          onSaveMarketing={(next) => {
            commitSettings((prev) => ({ ...prev, marketing: next }));
            onNotify('Google Search Console preferences saved locally.');
          }}
        />
      )}

      {activeSubNavId === 'set-webhooks' && (
        <WebhooksSettingsPanel
          webhooks={settingsState.webhooks}
          onChangeWebhooks={(next) =>
            commitSettings((prev) => ({ ...prev, webhooks: next }))
          }
          onNotify={onNotify}
        />
      )}

      {activeSubNavId === 'set-developer-api' && (
        <DeveloperApiPanel
          developerApi={settingsState.developerApi}
          onChangeDeveloperApi={(next) =>
            commitSettings((prev) => ({ ...prev, developerApi: next }))
          }
          onNotify={onNotify}
        />
      )}

      {activeSubNavId === 'set-metal-rates' && (
        <MetalRatesPanel
          metalRates={settingsState.metalRates}
          onChangeMetalRates={(next) =>
            commitSettings((prev) => ({ ...prev, metalRates: next }))
          }
          onNotify={onNotify}
        />
      )}

      {activeSubNavId === 'set-plans-billing' && (
        <PlansAndBillingPanel
          subscription={settingsState.subscription}
          catalogueCount={catalogues.length}
          productCount={products.length}
          teamCount={settingsState.teamMembers.length}
          onChangeSubscription={(next) =>
            commitSettings((prev) => ({ ...prev, subscription: next }))
          }
          onNotify={onNotify}
        />
      )}

      {(activeSubNavId === 'set-demo' ||
        activeSubNavId === 'set-refer' ||
        activeSubNavId === 'set-knowledge-center' ||
        activeSubNavId === 'set-help-support' ||
        activeSubNavId === 'set-about' ||
        activeSubNavId === 'set-feedback') && (
        <SupportAndMorePanel
          subNavId={activeSubNavId}
          businessName={storeState.savedConfig.profile.businessName || businessName}
          entries={settingsState.supportEntries}
          onAddEntry={(entry) =>
            commitSettings((prev) => ({
              ...prev,
              supportEntries: [entry, ...prev.supportEntries],
            }))
          }
          onNotify={onNotify}
        />
      )}
    </div>
  );
}

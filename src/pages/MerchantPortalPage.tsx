import { AlertCircle, Check, CheckCircle2, UserPlus, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CreateLabelModal,
  ManageLabelsModal,
} from '../components/dashboard/LabelModals';
import { PortalContextualSidebar } from '../components/portal/PortalContextualSidebar';
import { PortalMainSidebar } from '../components/portal/PortalMainSidebar';
import { PortalOverviewDashboard } from '../components/portal/PortalOverviewDashboard';
import { PortalPhaseModuleView } from '../components/portal/PortalPhaseModuleView';
import { PortalTopHeader } from '../components/portal/PortalTopHeader';
import type { CatalogueFormValues } from '../components/portal/catalogues/CatalogueFormModal';
import { PortalCataloguesWorkspace } from '../components/portal/catalogues/PortalCataloguesWorkspace';
import { PortalGlobalProductDataWorkspace } from '../components/portal/globalData/PortalGlobalProductDataWorkspace';
import { PortalOrdersWorkspace } from '../components/portal/orders/PortalOrdersWorkspace';
import { PortalProductsWorkspace } from '../components/portal/products/PortalProductsWorkspace';
import type { ProductFormPayload } from '../components/portal/products/ProductFormView';
import { PortalAccountSettingsWorkspace } from '../components/portal/settings/PortalAccountSettingsWorkspace';
import { PortalStoreWorkspace } from '../components/portal/store/PortalStoreWorkspace';
import {
  PORTAL_NAVIGATION,
  PORTAL_UPDATES_NOTIFICATIONS,
  loadPortalState,
  savePortalState,
} from '../data/portalSampleData';
import type { CatalogueItem } from '../types/dashboard';
import type {
  Catalogue,
  CatalogueLabel,
  Order,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  PortalMainNavId,
  PortalPersistedState,
  PortalTimeframeId,
  Product,
  ProductStatus,
  ProductSubcategory,
} from '../types/portal';
import type { CompanyDetailsData } from '../types/settings';
import type { StoreEnquiryRecord } from '../types/storeBuilder';
import {
  createCatalogueLabelId,
  createDraftCatalogueId,
  formatCatalogueDate,
  loadCatalogueLabels,
  loadCatalogues,
  saveCatalogueLabels,
  saveCatalogues,
} from '../utils/catalogueStorage';
import {
  applyOrderMerchantNote,
  applyOrderPaymentUpdate,
  applyOrderStatusTransition,
  createOrderId,
  createOrderTimelineId,
  loadPortalOrders,
  savePortalOrders,
} from '../utils/orderStorage';
import {
  createSubcategoryId,
  loadProductSubcategories,
  saveProductSubcategories,
} from '../utils/productAdvancedEdit';
import {
  createProductId,
  createProductVariantId,
  loadProductsAsync,
  loadProductsSync,
  saveProductsAll,
  syncCataloguesWithProducts,
} from '../utils/productStorage';
import { getSupabaseClient } from '../lib/supabase';
import {
  mapCompanyRecordToDetails,
  setSelectedWorkspaceCompanyId,
} from '../services/companiesService';
import {
  createMerchantCatalogue,
  createOrSaveMerchantProduct,
  deleteMerchantCatalogues,
  deleteMerchantProducts,
  fetchMerchantCatalogues,
  saveUiCatalogueLabelsForId,
  syncProductCatalogueLinks,
  setMerchantCataloguePublished,
  updateMerchantCatalogueTitle,
} from '../services/supabaseCataloguesService';
import {
  acceptTeamInviteViaFunction,
  listPendingTeamInvitesViaFunction,
  resolveAccessibleCompanyWorkspaces,
  type AccessibleCompanyWorkspace,
  type PendingTeamInvite,
} from '../services/teamAccessService';
import { sanitizeStoreSlug } from '../utils/storeBuilderStorage';
import { clearTeamInviteContext } from '../utils/teamInviteContext';

interface MerchantPortalPageProps {
  authUser?: {
    id: string;
    email?: string | null;
  } | null;
  merchantBusinessId?: string;
  businessName?: string;
  merchantOwnerName?: string;
  merchantPhone?: string;
  companyDetails?: Partial<CompanyDetailsData>;
  catalogues?: CatalogueItem[];
  onWorkspaceRefresh?: () => void | Promise<void>;
  onBackToMobileDashboard?: () => void;
  onUpdateCompanyDetails?: (patch: Partial<CompanyDetailsData>) => void;
  onSignOut?: () => void;
}

export function MerchantPortalPage({
  authUser,
  merchantBusinessId,
  businessName,
  merchantOwnerName,
  merchantPhone,
  companyDetails,
  catalogues: providedCatalogues,
  onWorkspaceRefresh,
  onBackToMobileDashboard,
  onUpdateCompanyDetails,
  onSignOut,
}: MerchantPortalPageProps) {
  const [standaloneUserId, setStandaloneUserId] = useState<string | null>(
    authUser?.id ?? null
  );
  const resolvedAuthUserId = authUser?.id ?? standaloneUserId;
  const isSupabaseAuthenticated = Boolean(resolvedAuthUserId);

  const [portalState, setPortalState] = useState<PortalPersistedState>(() =>
    loadPortalState()
  );
  const [products, setProducts] = useState<Product[]>(() =>
    authUser?.id ? [] : loadProductsSync()
  );
  const [orders, setOrders] = useState<Order[]>(() =>
    loadPortalOrders(authUser?.id ? [] : loadProductsSync())
  );
  const [catalogues, setCatalogues] = useState<Catalogue[]>(() => {
    if (authUser?.id) {
      return providedCatalogues ?? [];
    }
    const stored = loadCatalogues();
    const base =
      stored.length > 0
        ? stored
        : providedCatalogues?.length
          ? providedCatalogues
          : [];
    return syncCataloguesWithProducts(base, loadProductsSync());
  });
  const [labels, setLabels] = useState<CatalogueLabel[]>(() =>
    loadCatalogueLabels()
  );
  const [productSubcategories, setProductSubcategories] = useState<
    ProductSubcategory[]
  >(() => loadProductSubcategories(loadProductsSync()));
  const [selectedLabelId, setSelectedLabelId] = useState<string>('all');
  const [selectedProductCatalogueId, setSelectedProductCatalogueId] =
    useState<string>('all');
  const [pendingProductCreateTrigger, setPendingProductCreateTrigger] =
    useState(0);
  const [isManageLabelsOpen, setIsManageLabelsOpen] = useState(false);
  const [isCreateLabelOpen, setIsCreateLabelOpen] = useState(false);
  const [remoteCompanyDetails, setRemoteCompanyDetails] =
    useState<Partial<CompanyDetailsData> | null>(null);
  const [pendingInvites, setPendingInvites] = useState<PendingTeamInvite[]>([]);
  const [acceptingInviteId, setAcceptingInviteId] = useState<string | null>(null);
  const [workspaces, setWorkspaces] = useState<AccessibleCompanyWorkspace[]>([]);
  const [activeWorkspace, setActiveWorkspace] =
    useState<AccessibleCompanyWorkspace | null>(null);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const effectiveCompanyDetails = useMemo<
    Partial<CompanyDetailsData> | undefined
  >(() => {
    if (!companyDetails && !remoteCompanyDetails) return undefined;
    return {
      ...(companyDetails ?? {}),
      ...(remoteCompanyDetails ?? {}),
    };
  }, [companyDetails, remoteCompanyDetails]);

  const resolvedBusinessName =
    effectiveCompanyDetails?.companyName?.trim() ||
    businessName?.trim() ||
    (isSupabaseAuthenticated ? 'Your KivoSell Store' : 'Sonu Enterprises');
  const resolvedOwnerName =
    effectiveCompanyDetails?.contactPerson?.trim() ||
    effectiveCompanyDetails?.name?.trim() ||
    merchantOwnerName;
  const resolvedMerchantPhone =
    effectiveCompanyDetails?.mobileNumber?.trim() || merchantPhone;
  const resolvedMerchantBusinessId =
    merchantBusinessId?.trim() ||
    sanitizeStoreSlug(resolvedBusinessName || resolvedAuthUserId || 'kivosell');
  const resolvedCurrency =
    (effectiveCompanyDetails?.currency ?? '').trim().toUpperCase() || 'INR';

  const handlePortalCompanyDetailsUpdate = useCallback(
    (patch: Partial<CompanyDetailsData>) => {
      setRemoteCompanyDetails((prev) => ({ ...(prev ?? {}), ...patch }));
      onUpdateCompanyDetails?.(patch);
    },
    [onUpdateCompanyDetails]
  );

  const refreshSupabasePortalData = useCallback(async (showSuccessToast = false) => {
    const res = await fetchMerchantCatalogues();
    if (!res.ok) {
      if (res.error) {
        setToastMessage(res.error);
      }
      return;
    }
    setCatalogues(res.catalogues);
    setProducts(res.products);
    if (showSuccessToast) {
      setToastMessage('Catalogues and Product Library refreshed from Supabase.');
    }
  }, []);

  const loadCompanyAndInviteContext = useCallback(
    async (emailHint?: string) => {
      const [accessCtx, pendingRes] = await Promise.all([
        resolveAccessibleCompanyWorkspaces(),
        listPendingTeamInvitesViaFunction(),
      ]);

      if (accessCtx.ok) {
        setWorkspaces(accessCtx.workspaces);
        setActiveWorkspace(accessCtx.activeWorkspace);
        if (accessCtx.activeWorkspace?.companyRecord) {
          setRemoteCompanyDetails(
            mapCompanyRecordToDetails(
              accessCtx.activeWorkspace.companyRecord,
              accessCtx.email || emailHint || '',
              companyDetails
            )
          );
        }
      }

      if (pendingRes.ok) {
        setPendingInvites(pendingRes.invites);
      }
      return accessCtx.ok ? accessCtx.activeWorkspace : null;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [authUser?.email]
  );

  const handleAcceptInvite = useCallback(
    async (invite: PendingTeamInvite) => {
      setAcceptingInviteId(invite.id);
      const res = await acceptTeamInviteViaFunction({
        invitationId: invite.id,
        companyId: invite.companyId,
      });
      setAcceptingInviteId(null);

      if (!res.ok) {
        setToastMessage(res.error || 'Unable to accept team invitation.');
        return;
      }

      clearTeamInviteContext();
      if (resolvedAuthUserId) {
        setSelectedWorkspaceCompanyId(resolvedAuthUserId, invite.companyId);
      }
      setPendingInvites((prev) => prev.filter((item) => item.id !== invite.id));
      await loadCompanyAndInviteContext(authUser?.email || '');
      await refreshSupabasePortalData(false);
      await onWorkspaceRefresh?.();
      setToastMessage(
        `Joined ${invite.companyName} (Company #${invite.companyId}) as ${invite.role}. Now viewing ${invite.companyName}.`
      );
    },
    [
      authUser?.email,
      loadCompanyAndInviteContext,
      onWorkspaceRefresh,
      refreshSupabasePortalData,
      resolvedAuthUserId,
    ]
  );

  const handleSwitchWorkspace = useCallback(
    async (companyId: number) => {
      if (!resolvedAuthUserId) return;
      setSelectedWorkspaceCompanyId(resolvedAuthUserId, companyId);
      await loadCompanyAndInviteContext(authUser?.email || '');
      await refreshSupabasePortalData(false);
      await onWorkspaceRefresh?.();
      const target = workspaces.find((w) => w.companyId === companyId);
      setToastMessage(
        target
          ? `Switched workspace to ${target.companyName} (Company #${target.companyId} · ${target.role}).`
          : `Switched workspace to Company #${companyId}.`
      );
    },
    [
      authUser?.email,
      loadCompanyAndInviteContext,
      onWorkspaceRefresh,
      refreshSupabasePortalData,
      resolvedAuthUserId,
      workspaces,
    ]
  );

  // Detect standalone Supabase session on /web and hydrate company, catalogues & products from Supabase (or IndexedDB fallback)
  useEffect(() => {
    let active = true;

    async function hydrateWorkspace() {
      let currentUserId = authUser?.id ?? null;
      let currentEmail = authUser?.email?.trim() || '';
      if (!currentUserId) {
        const supabase = await getSupabaseClient();
        if (supabase) {
          const { data } = await supabase.auth.getUser();
          currentUserId = data.user?.id ?? null;
          currentEmail = (data.user?.email || currentEmail).trim();
          if (active && currentUserId) {
            setStandaloneUserId(currentUserId);
          }
        }
      }

      if (!active) return;

      if (currentUserId) {
        const resolvedWorkspace = await loadCompanyAndInviteContext(currentEmail);
        if (!active) return;
        if (resolvedWorkspace) {
          await refreshSupabasePortalData(false);
        }
        return;
      }

      const loaded = await loadProductsAsync();
      if (!active) return;
      setProducts(loaded);
      setCatalogues((prev) => syncCataloguesWithProducts(prev, loaded));
    }

    void hydrateWorkspace();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authUser?.id, authUser?.email, refreshSupabasePortalData, loadCompanyAndInviteContext]);

  useEffect(() => {
    savePortalState(portalState);
  }, [portalState]);

  useEffect(() => {
    savePortalOrders(orders);
  }, [orders]);

  useEffect(() => {
    if (!isSupabaseAuthenticated) {
      saveCatalogues(catalogues);
    }
  }, [catalogues, isSupabaseAuthenticated]);

  useEffect(() => {
    saveCatalogueLabels(labels);
  }, [labels]);

  useEffect(() => {
    saveProductSubcategories(productSubcategories);
  }, [productSubcategories]);

  useEffect(() => {
    if (
      selectedLabelId !== 'all' &&
      !labels.some((lbl) => lbl.id === selectedLabelId)
    ) {
      setSelectedLabelId('all');
    }
  }, [labels, selectedLabelId]);

  useEffect(() => {
    if (
      selectedProductCatalogueId !== 'all' &&
      selectedProductCatalogueId !== '__prompt__' &&
      !catalogues.some((cat) => cat.id === selectedProductCatalogueId)
    ) {
      setSelectedProductCatalogueId('all');
    }
  }, [catalogues, selectedProductCatalogueId]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const commitProducts = useCallback(
    (updater: (prev: Product[]) => Product[]) => {
      setProducts((prev) => {
        const next = updater(prev);
        if (!isSupabaseAuthenticated) {
          void saveProductsAll(next);
        }
        setCatalogues((prevCats) => syncCataloguesWithProducts(prevCats, next));
        return next;
      });
    },
    [isSupabaseAuthenticated]
  );

  const activeMainConfig = useMemo(
    () =>
      PORTAL_NAVIGATION.find((item) => item.id === portalState.activeMainNav) ??
      PORTAL_NAVIGATION[0],
    [portalState.activeMainNav]
  );

  const activeSubNavId = useMemo(() => {
    const candidate = portalState.activeSubNavByMain[activeMainConfig.id];
    const exists = activeMainConfig.subItems.some((sub) => sub.id === candidate);
    return exists ? candidate : activeMainConfig.subItems[0].id;
  }, [activeMainConfig, portalState.activeSubNavByMain]);

  const activeSubItem = useMemo(
    () =>
      activeMainConfig.subItems.find((sub) => sub.id === activeSubNavId) ??
      activeMainConfig.subItems[0],
    [activeMainConfig, activeSubNavId]
  );

  const notifications = useMemo(
    () =>
      PORTAL_UPDATES_NOTIFICATIONS.map((note) => ({
        ...note,
        isRead:
          note.isRead || portalState.readNotificationIds.includes(note.id),
      })),
    [portalState.readNotificationIds]
  );

  const handleSelectMainNav = (mainId: PortalMainNavId) => {
    setPortalState((prev) => ({
      ...prev,
      activeMainNav: mainId,
    }));
  };

  const handleSelectSubNav = (mainId: PortalMainNavId, subId: string) => {
    setPortalState((prev) => ({
      ...prev,
      activeMainNav: mainId,
      activeSubNavByMain: {
        ...prev.activeSubNavByMain,
        [mainId]: subId,
      },
    }));
  };

  const handleChangeTimeframe = (timeframe: PortalTimeframeId) => {
    setPortalState((prev) => ({
      ...prev,
      timeframe,
    }));
  };

  const handleMarkNotificationRead = (id: string) => {
    setPortalState((prev) => ({
      ...prev,
      readNotificationIds: prev.readNotificationIds.includes(id)
        ? prev.readNotificationIds
        : [...prev.readNotificationIds, id],
    }));
  };

  const handleMarkAllNotificationsRead = () => {
    setPortalState((prev) => ({
      ...prev,
      readNotificationIds: PORTAL_UPDATES_NOTIFICATIONS.map((n) => n.id),
    }));
    setToastMessage('All portal updates marked as read.');
  };

  // Phase 2: Catalogue CRUD & Bulk Mutations (Supabase-backed when authenticated)
  const handleCreateCatalogue = async (
    values: CatalogueFormValues
  ): Promise<Catalogue> => {
    if (isSupabaseAuthenticated) {
      const res = await createMerchantCatalogue({ title: values.title });
      if (!res.ok || !res.catalogue) {
        setToastMessage(
          res.error || 'Unable to create catalogue in Supabase.'
        );
        return {
          id: '',
          name: values.title,
          lastOpenedDate: formatCatalogueDate(),
          productCount: 0,
          visitorCount: 0,
          enquiryCount: 0,
        };
      }
      if (values.labelIds.length > 0) {
        saveUiCatalogueLabelsForId(res.catalogue.id, values.labelIds);
      }
      const created: Catalogue = {
        ...res.catalogue,
        description: values.description,
        coverImage: values.coverImage || res.catalogue.coverImage,
        visibility: values.visibility,
        isPublishedToHomepage: values.visibility === 'published',
        labelIds: values.labelIds,
      };
      setCatalogues((prev) => [created, ...prev]);
      setToastMessage(`Catalogue "${created.name}" created.`);
      return created;
    }

    const today = formatCatalogueDate();
    const id = createDraftCatalogueId();
    const slugBase = values.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    const created: Catalogue = {
      id,
      name: values.title,
      description: values.description,
      coverImage: values.coverImage || undefined,
      createdAt: today,
      lastOpenedDate: today,
      productCount: 0,
      visitorCount: 0,
      enquiryCount: 0,
      publicSlug: `${slugBase || 'catalogue'}-${id.slice(-5)}`,
      visibility: values.visibility,
      isPublishedToHomepage: values.visibility === 'published',
      labelIds: values.labelIds,
      products: [],
    };
    setCatalogues((prev) => [created, ...prev]);
    setToastMessage(`Catalogue "${created.name}" created.`);
    return created;
  };

  const handleUpdateCatalogue = async (
    catalogueId: string,
    updater: (cat: Catalogue) => Catalogue
  ) => {
    const previous = catalogues.find((cat) => cat.id === catalogueId);
    if (!previous) {
      setToastMessage('Catalogue not found. No changes were saved.');
      return;
    }
    const nextCat = updater(previous);

    if (isSupabaseAuthenticated) {
      if (
        nextCat.name.trim() &&
        nextCat.name.trim() !== previous.name.trim()
      ) {
        const res = await updateMerchantCatalogueTitle(
          catalogueId,
          nextCat.name.trim()
        );
        if (!res.ok) {
          setToastMessage(
            res.error || 'Could not update catalogue title in Supabase.'
          );
          return;
        }
      }
      if (nextCat.labelIds !== previous.labelIds) {
        saveUiCatalogueLabelsForId(catalogueId, nextCat.labelIds ?? []);
      }
    }

    setCatalogues((prev) =>
      prev.map((cat) => (cat.id === catalogueId ? nextCat : cat))
    );
    setToastMessage(`Catalogue "${nextCat.name}" updated successfully.`);
  };

  const handleDuplicateCatalogue = async (
    catalogueId: string
  ): Promise<Catalogue> => {
    const source = catalogues.find((c) => c.id === catalogueId);
    const baseName = source ? `${source.name} (Copy)` : 'Catalogue Copy';

    if (isSupabaseAuthenticated) {
      const res = await createMerchantCatalogue({ title: baseName });
      if (!res.ok || !res.catalogue) {
        setToastMessage(
          res.error || 'Unable to duplicate catalogue in Supabase.'
        );
        return (
          source ?? {
            id: '',
            name: baseName,
            lastOpenedDate: formatCatalogueDate(),
            productCount: 0,
            visitorCount: 0,
            enquiryCount: 0,
          }
        );
      }
      const copy: Catalogue = {
        ...res.catalogue,
        visibility: 'draft',
        isPublishedToHomepage: false,
        labelIds: source?.labelIds ? [...source.labelIds] : [],
      };
      if (copy.labelIds && copy.labelIds.length > 0) {
        saveUiCatalogueLabelsForId(copy.id, copy.labelIds);
      }
      setCatalogues((prev) => [copy, ...prev]);
      setToastMessage(`Duplicated "${source?.name ?? 'Catalogue'}".`);
      return copy;
    }

    const today = formatCatalogueDate();
    const copyId = createDraftCatalogueId();
    const slugBase = baseName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    const copy: Catalogue = {
      ...(source ?? {
        productCount: 0,
        visitorCount: 0,
        enquiryCount: 0,
      }),
      id: copyId,
      name: baseName,
      createdAt: today,
      lastOpenedDate: today,
      visitorCount: 0,
      enquiryCount: 0,
      publicSlug: `${slugBase || 'catalogue'}-${copyId.slice(-5)}`,
      visibility: 'draft',
      isPublishedToHomepage: false,
      labelIds: source?.labelIds ? [...source.labelIds] : [],
      products: [],
      productCount: 0,
    };
    setCatalogues((prev) => [copy, ...prev]);
    setToastMessage(`Duplicated "${source?.name ?? 'Catalogue'}" as Draft.`);
    return copy;
  };

  const handleDeleteCatalogues = (catalogueIds: string[]) => {
    if (isSupabaseAuthenticated) {
      void deleteMerchantCatalogues(catalogueIds).then((res) => {
        if (!res.ok) {
          setToastMessage(
            res.error || 'Unable to delete catalogue(s) in Supabase.'
          );
          return;
        }
        const deletedSet = new Set(res.deletedIds);
        setProducts((prevProducts) => {
          const cleaned = prevProducts.map((prod) => {
            if (!prod.catalogueIds.some((cid) => deletedSet.has(cid))) {
              return prod;
            }
            const remainingIds = prod.catalogueIds.filter(
              (cid) => !deletedSet.has(cid)
            );
            return {
              ...prod,
              catalogueIds: remainingIds,
              catalogueAssignments: prod.catalogueAssignments.filter(
                (a) => !deletedSet.has(a.catalogueId)
              ),
              updatedAt: new Date().toISOString(),
            };
          });
          setCatalogues((prevCats) =>
            syncCataloguesWithProducts(
              prevCats.filter((cat) => !deletedSet.has(cat.id)),
              cleaned
            )
          );
          return cleaned;
        });
        setToastMessage(
          res.deletedIds.length === 1
            ? 'Catalogue deleted and product links updated.'
            : `${res.deletedIds.length} catalogues deleted and product links updated.`
        );
      });
      return;
    }

    const idSet = new Set(catalogueIds);
    // Remove deleted catalogue IDs cleanly from every product to avoid orphaned references
    setProducts((prevProducts) => {
      const cleaned = prevProducts.map((prod) => {
        if (!prod.catalogueIds.some((cid) => idSet.has(cid))) return prod;
        const remainingIds = prod.catalogueIds.filter((cid) => !idSet.has(cid));
        const remainingAssignments = prod.catalogueAssignments.filter(
          (a) => !idSet.has(a.catalogueId)
        );
        return {
          ...prod,
          catalogueIds: remainingIds,
          catalogueAssignments: remainingAssignments,
          updatedAt: new Date().toISOString(),
        };
      });
      void saveProductsAll(cleaned);
      setCatalogues((prevCats) =>
        syncCataloguesWithProducts(
          prevCats.filter((cat) => !idSet.has(cat.id)),
          cleaned
        )
      );
      return cleaned;
    });
    setToastMessage(
      catalogueIds.length === 1
        ? 'Catalogue deleted and product links updated.'
        : `${catalogueIds.length} catalogues deleted and product links updated.`
    );
  };

  const handleBulkPublish = async (catalogueIds: string[], publish: boolean) => {
    const supabaseCatalogueIds = catalogueIds.filter((id) =>
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
    );
    if (supabaseCatalogueIds.length > 0) {
      const results = await Promise.all(
        supabaseCatalogueIds.map((id) => setMerchantCataloguePublished(id, publish))
      );
      const failed = results.find((result) => !result.ok);
      if (failed) {
        setToastMessage(failed.error || 'Unable to update catalogue publication status.');
        return;
      }
    }
    const idSet = new Set(catalogueIds);
    const today = formatCatalogueDate();
    setCatalogues((prev) =>
      prev.map((cat) =>
        idSet.has(cat.id)
          ? {
              ...cat,
              visibility: publish ? 'published' : 'draft',
              isPublishedToHomepage: publish,
              lastOpenedDate: today,
            }
          : cat
      )
    );
    setToastMessage(
      publish
        ? `${catalogueIds.length} ${catalogueIds.length === 1 ? 'catalogue' : 'catalogues'} published to store.`
        : `${catalogueIds.length} ${catalogueIds.length === 1 ? 'catalogue' : 'catalogues'} moved to Draft.`
    );
  };

  const handleBulkAddLabels = (catalogueIds: string[], labelIds: string[]) => {
    const idSet = new Set(catalogueIds);
    const today = formatCatalogueDate();
    setCatalogues((prev) =>
      prev.map((cat) => {
        if (!idSet.has(cat.id)) return cat;
        const merged = Array.from(new Set([...(cat.labelIds ?? []), ...labelIds]));
        return { ...cat, labelIds: merged, lastOpenedDate: today };
      })
    );
    setToastMessage(
      `Applied ${labelIds.length} ${labelIds.length === 1 ? 'label' : 'labels'} to ${catalogueIds.length} ${catalogueIds.length === 1 ? 'catalogue' : 'catalogues'}.`
    );
  };

  const handleBulkRemoveLabels = (catalogueIds: string[], labelIds: string[]) => {
    const idSet = new Set(catalogueIds);
    const removeSet = new Set(labelIds);
    const today = formatCatalogueDate();
    setCatalogues((prev) =>
      prev.map((cat) => {
        if (!idSet.has(cat.id)) return cat;
        return {
          ...cat,
          labelIds: (cat.labelIds ?? []).filter((id) => !removeSet.has(id)),
          lastOpenedDate: today,
        };
      })
    );
    setToastMessage(
      `Removed ${labelIds.length} ${labelIds.length === 1 ? 'label' : 'labels'} from ${catalogueIds.length} ${catalogueIds.length === 1 ? 'catalogue' : 'catalogues'}.`
    );
  };

  // Phase 2: Label Management Handlers
  const handleCreateLabel = (
    name: string
  ): { ok: boolean; error?: string } => {
    const trimmed = name.trim();
    if (!trimmed) return { ok: false, error: 'Please enter a label name.' };
    if (
      labels.some((lbl) => lbl.name.trim().toLowerCase() === trimmed.toLowerCase())
    ) {
      return { ok: false, error: 'A label with this name already exists.' };
    }
    const created: CatalogueLabel = {
      id: createCatalogueLabelId(),
      name: trimmed,
      createdAt: new Date().toISOString(),
    };
    setLabels((prev) => [...prev, created]);
    setToastMessage(`Label "${trimmed}" created.`);
    return { ok: true };
  };

  const handleRenameLabel = (
    labelId: string,
    nextName: string
  ): { ok: boolean; error?: string } => {
    const trimmed = nextName.trim();
    if (!trimmed) return { ok: false, error: 'Label name cannot be empty.' };
    if (
      labels.some(
        (lbl) =>
          lbl.id !== labelId &&
          lbl.name.trim().toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      return { ok: false, error: 'A label with this name already exists.' };
    }
    setLabels((prev) =>
      prev.map((lbl) => (lbl.id === labelId ? { ...lbl, name: trimmed } : lbl))
    );
    setToastMessage(`Label renamed to "${trimmed}".`);
    return { ok: true };
  };

  const handleDeleteLabel = (labelId: string) => {
    const deleted = labels.find((lbl) => lbl.id === labelId);
    setLabels((prev) => prev.filter((lbl) => lbl.id !== labelId));
    setCatalogues((prev) =>
      prev.map((cat) => ({
        ...cat,
        labelIds: (cat.labelIds ?? []).filter((id) => id !== labelId),
      }))
    );
    if (selectedLabelId === labelId) {
      setSelectedLabelId('all');
    }
    if (deleted) {
      setToastMessage(`Label "${deleted.name}" deleted.`);
    }
  };

  // Phase 3: Product CRUD & Bulk Mutations
  const handleCreateProduct = async (
    payload: ProductFormPayload
  ): Promise<Product | null> => {
    const now = new Date().toISOString();
    const validCatIds = new Set(catalogues.map((c) => c.id));
    const filteredCatalogueIds = payload.catalogueIds.filter((id) =>
      validCatIds.has(id)
    );

    if (isSupabaseAuthenticated) {
      const primaryImg =
        payload.images.find((i) => i.isPrimary) || payload.images[0];
      const res = await createOrSaveMerchantProduct({
        name: payload.name,
        description: payload.description,
        sku: payload.sku,
        price: payload.sellingPrice,
        currency: resolvedCurrency,
        imageFile: primaryImg?.file ?? null,
        imageUrl: primaryImg?.file ? undefined : primaryImg?.url,
        imagePath: primaryImg?.storagePath,
        catalogueIds: filteredCatalogueIds,
      });

      if (!res.ok || !res.product) {
        setToastMessage(
          res.error || 'Unable to save product to Supabase.'
        );
        return null;
      }

      const savedProduct: Product = {
        ...res.product,
        mrp: payload.mrp,
        unit: payload.unit,
        stockQuantity: payload.stockQuantity,
        availableStock: payload.stockQuantity,
        minimumOrderQuantity: payload.minimumOrderQuantity,
        status: payload.status,
        variants: payload.variants,
        specifications: payload.specifications,
        privateInfo: payload.privateInfo,
      };
      commitProducts((prev) => {
        const exists = prev.some((p) => p.id === savedProduct.id);
        return exists
          ? prev.map((p) => (p.id === savedProduct.id ? savedProduct : p))
          : [savedProduct, ...prev];
      });
      await refreshSupabasePortalData(false);
      setToastMessage(
        res.reusedExisting
          ? `Updated existing product "${savedProduct.name}" (matching SKU).`
          : `Product "${savedProduct.name}" added.`
      );
      return savedProduct;
    }

    const created: Product = {
      id: createProductId(),
      name: payload.name,
      description: payload.description,
      sellingPrice: payload.sellingPrice,
      mrp: payload.mrp,
      sku: payload.sku,
      unit: payload.unit,
      stockQuantity: payload.stockQuantity,
      minimumOrderQuantity: payload.minimumOrderQuantity,
      status: payload.status,
      images: payload.images,
      catalogueIds: filteredCatalogueIds,
      catalogueAssignments: filteredCatalogueIds.map((cid) => ({
        catalogueId: cid,
        assignedAt: now,
      })),
      variants: payload.variants,
      specifications: payload.specifications,
      privateInfo: payload.privateInfo,
      createdAt: now,
      updatedAt: now,
    };
    commitProducts((prev) => [created, ...prev]);
    setToastMessage(`Product "${created.name}" added.`);
    return created;
  };

  const handleUpdateProduct = async (
    productId: string,
    payload: ProductFormPayload
  ): Promise<Product | null> => {
    const now = new Date().toISOString();
    const validCatIds = new Set(catalogues.map((c) => c.id));
    const filteredCatalogueIds = payload.catalogueIds.filter((id) =>
      validCatIds.has(id)
    );
    const existing = products.find((p) => p.id === productId);

    if (isSupabaseAuthenticated) {
      const primaryImg =
        payload.images.find((i) => i.isPrimary) || payload.images[0];
      const res = await createOrSaveMerchantProduct({
        id: productId,
        name: payload.name,
        description: payload.description,
        sku: payload.sku,
        price: payload.sellingPrice,
        currency: existing?.currency || resolvedCurrency,
        imageFile: primaryImg?.file ?? null,
        imageUrl: primaryImg?.file ? undefined : primaryImg?.url ?? '',
        imagePath: primaryImg?.storagePath,
        catalogueIds: filteredCatalogueIds,
      });

      if (!res.ok || !res.product) {
        setToastMessage(
          res.error || 'Unable to update product in Supabase.'
        );
        return null;
      }

      const updated: Product = {
        ...res.product,
        mrp: payload.mrp,
        unit: payload.unit,
        stockQuantity: payload.stockQuantity,
        availableStock: payload.stockQuantity,
        minimumOrderQuantity: payload.minimumOrderQuantity,
        status: payload.status,
        variants: payload.variants,
        specifications: payload.specifications,
        privateInfo: payload.privateInfo,
      };
      commitProducts((prev) =>
        prev.map((p) => (p.id === productId ? updated : p))
      );
      await refreshSupabasePortalData(false);
      setToastMessage(`Product "${updated.name}" updated.`);
      return updated;
    }

    const updated: Product = {
      id: productId,
      name: payload.name,
      description: payload.description,
      sellingPrice: payload.sellingPrice,
      mrp: payload.mrp,
      sku: payload.sku,
      unit: payload.unit,
      stockQuantity: payload.stockQuantity,
      minimumOrderQuantity: payload.minimumOrderQuantity,
      status: payload.status,
      images: payload.images,
      catalogueIds: filteredCatalogueIds,
      catalogueAssignments: filteredCatalogueIds.map((cid) => {
        const match = existing?.catalogueAssignments.find(
          (a) => a.catalogueId === cid
        );
        return { catalogueId: cid, assignedAt: match?.assignedAt || now };
      }),
      variants: payload.variants,
      specifications: payload.specifications,
      privateInfo: payload.privateInfo,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };
    commitProducts((prev) =>
      prev.map((p) => (p.id === productId ? updated : p))
    );
    setToastMessage(`Product "${updated.name}" updated.`);
    return updated;
  };

  const handleSaveEditedProducts = (
    updatedItems: Product[],
    customToast?: string
  ) => {
    if (updatedItems.length === 0) return;

    if (isSupabaseAuthenticated) {
      void (async () => {
        for (const item of updatedItems) {
          const primaryImg =
            item.images.find((i) => i.isPrimary) || item.images[0];
          const res = await createOrSaveMerchantProduct({
            id: item.id,
            name: item.name,
            description: item.description,
            sku: item.sku,
            price: item.sellingPrice,
            currency: item.currency || resolvedCurrency,
            imageFile: primaryImg?.file ?? null,
            imageUrl: primaryImg?.file ? undefined : primaryImg?.url ?? '',
            imagePath: primaryImg?.storagePath,
            catalogueIds: item.catalogueIds,
          });
          if (!res.ok) {
            setToastMessage(
              res.error || `Failed to update "${item.name}" in Supabase.`
            );
            return;
          }
        }
        await refreshSupabasePortalData(false);
        setToastMessage(
          customToast ||
            (updatedItems.length === 1
              ? `Updated "${updatedItems[0].name}".`
              : `Updated ${updatedItems.length} products.`)
        );
      })();
      return;
    }

    const updatedById = new Map(updatedItems.map((p) => [p.id, p]));
    commitProducts((prev) =>
      prev.map((existing) => updatedById.get(existing.id) ?? existing)
    );
    setToastMessage(
      customToast ||
        (updatedItems.length === 1
          ? `Updated "${updatedItems[0].name}".`
          : `Updated ${updatedItems.length} products.`)
    );
  };

  const handleAddProductSubcategory = (
    name: string
  ): { ok: boolean; error?: string } => {
    const trimmed = name.trim();
    if (!trimmed) {
      return { ok: false, error: 'Please enter a subcategory name.' };
    }
    if (
      productSubcategories.some(
        (s) => s.name.trim().toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      return { ok: false, error: 'A subcategory with this name already exists.' };
    }
    const created: ProductSubcategory = {
      id: createSubcategoryId(),
      name: trimmed,
      createdAt: new Date().toISOString(),
    };
    setProductSubcategories((prev) => [...prev, created]);
    setToastMessage(`Subcategory "${trimmed}" added.`);
    return { ok: true };
  };

  const handleRenameProductSubcategory = (
    subcategoryId: string,
    nextName: string
  ): { ok: boolean; error?: string } => {
    const trimmed = nextName.trim();
    if (!trimmed) {
      return { ok: false, error: 'Subcategory name cannot be empty.' };
    }
    if (
      productSubcategories.some(
        (s) =>
          s.id !== subcategoryId &&
          s.name.trim().toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      return { ok: false, error: 'A subcategory with this name already exists.' };
    }
    const target = productSubcategories.find((s) => s.id === subcategoryId);
    if (!target) return { ok: false, error: 'Subcategory not found.' };

    const oldLower = target.name.trim().toLowerCase();
    setProductSubcategories((prev) =>
      prev.map((s) => (s.id === subcategoryId ? { ...s, name: trimmed } : s))
    );
    const now = new Date().toISOString();
    commitProducts((prev) =>
      prev.map((prod) => {
        if (
          !prod.subcategories?.some((sub) => sub.trim().toLowerCase() === oldLower)
        ) {
          return prod;
        }
        return {
          ...prod,
          subcategories: Array.from(
            new Set(
              prod.subcategories.map((sub) =>
                sub.trim().toLowerCase() === oldLower ? trimmed : sub
              )
            )
          ),
          updatedAt: now,
        };
      })
    );
    setToastMessage(`Subcategory renamed to "${trimmed}".`);
    return { ok: true };
  };

  const handleDeleteProductSubcategory = (subcategoryId: string) => {
    const target = productSubcategories.find((s) => s.id === subcategoryId);
    if (!target) return;
    const targetLower = target.name.trim().toLowerCase();
    setProductSubcategories((prev) =>
      prev.filter((s) => s.id !== subcategoryId)
    );
    const now = new Date().toISOString();
    commitProducts((prev) =>
      prev.map((prod) => {
        if (
          !prod.subcategories?.some(
            (sub) => sub.trim().toLowerCase() === targetLower
          )
        ) {
          return prod;
        }
        return {
          ...prod,
          subcategories: prod.subcategories.filter(
            (sub) => sub.trim().toLowerCase() !== targetLower
          ),
          updatedAt: now,
        };
      })
    );
    setToastMessage(`Subcategory "${target.name}" removed.`);
  };

  const handleDuplicateProduct = async (
    productId: string
  ): Promise<Product | null> => {
    const source = products.find((p) => p.id === productId);
    if (!source) return null;

    if (isSupabaseAuthenticated) {
      const primaryImg =
        source.images.find((i) => i.isPrimary) || source.images[0];
      const uniqueSuffix = Date.now().toString().slice(-4);
      const res = await createOrSaveMerchantProduct({
        name: `${source.name} (Copy)`,
        description: source.description,
        sku: source.sku ? `${source.sku}-COPY-${uniqueSuffix}` : '',
        price: source.sellingPrice,
        currency: source.currency || resolvedCurrency,
        imageUrl: primaryImg?.url,
        imagePath: primaryImg?.storagePath,
        catalogueIds: source.catalogueIds,
      });
      if (!res.ok || !res.product) {
        setToastMessage(
          res.error || 'Unable to duplicate product in Supabase.'
        );
        return null;
      }
      await refreshSupabasePortalData(false);
      setToastMessage(`Duplicated "${source.name}".`);
      return res.product;
    }

    const now = new Date().toISOString();
    const copy: Product = {
      ...source,
      id: createProductId(),
      name: `${source.name} (Copy)`,
      sku: source.sku ? `${source.sku}-COPY` : '',
      status: 'draft',
      images: source.images.map((img) => ({ ...img })),
      variants: source.variants.map((v) => ({
        ...v,
        id: createProductVariantId(),
      })),
      specifications: source.specifications.map((s) => ({ ...s })),
      catalogueIds: [...source.catalogueIds],
      catalogueAssignments: source.catalogueIds.map((cid) => ({
        catalogueId: cid,
        assignedAt: now,
      })),
      privateInfo: { ...source.privateInfo },
      createdAt: now,
      updatedAt: now,
    };
    commitProducts((prev) => [copy, ...prev]);
    setToastMessage(`Duplicated "${source.name}" as Draft.`);
    return copy;
  };

  const handleDeleteProducts = (productIds: string[]) => {
    if (isSupabaseAuthenticated) {
      void deleteMerchantProducts(productIds).then(async (res) => {
        if (!res.ok) {
          setToastMessage(
            res.error || 'Unable to delete product(s) from Supabase.'
          );
          return;
        }
        await refreshSupabasePortalData(false);
        setToastMessage(
          res.deletedIds.length === 1
            ? 'Product deleted.'
            : `${res.deletedIds.length} products deleted.`
        );
      });
      return;
    }

    const idSet = new Set(productIds);
    commitProducts((prev) => prev.filter((p) => !idSet.has(p.id)));
    setToastMessage(
      productIds.length === 1
        ? 'Product deleted.'
        : `${productIds.length} products deleted.`
    );
  };

  const handleChangeProductsStatus = (
    productIds: string[],
    status: ProductStatus
  ) => {
    const idSet = new Set(productIds);
    const now = new Date().toISOString();
    commitProducts((prev) =>
      prev.map((p) =>
        idSet.has(p.id) ? { ...p, status, updatedAt: now } : p
      )
    );
    setToastMessage(
      `${productIds.length} ${productIds.length === 1 ? 'product' : 'products'} marked as ${status === 'active' ? 'Active' : 'Draft'}.`
    );
  };

  const handleMoveProductsToCatalogue = (
    productIds: string[],
    targetCatalogueId: string,
    mode: 'replace' | 'add'
  ) => {
    const idSet = new Set(productIds);
    const now = new Date().toISOString();
    const targetCat = catalogues.find((c) => c.id === targetCatalogueId);
    if (!targetCat) return;

    if (isSupabaseAuthenticated) {
      void (async () => {
        for (const prod of products) {
          if (!idSet.has(prod.id)) continue;
          const nextIds =
            mode === 'replace'
              ? [targetCatalogueId]
              : Array.from(new Set([...prod.catalogueIds, targetCatalogueId]));
          const res = await syncProductCatalogueLinks(prod.id, nextIds);
          if (!res.ok) {
            setToastMessage(
              res.error || 'Unable to update product catalogue links.'
            );
            return;
          }
        }
        await refreshSupabasePortalData(false);
        setToastMessage(
          `${productIds.length} ${productIds.length === 1 ? 'product' : 'products'} linked to "${targetCat.name}".`
        );
      })();
      return;
    }

    commitProducts((prev) =>
      prev.map((p) => {
        if (!idSet.has(p.id)) return p;
        const nextCatalogueIds =
          mode === 'replace'
            ? [targetCatalogueId]
            : Array.from(new Set([...p.catalogueIds, targetCatalogueId]));
        const nextAssignments = nextCatalogueIds.map((cid) => {
          const existing = p.catalogueAssignments.find(
            (a) => a.catalogueId === cid
          );
          return { catalogueId: cid, assignedAt: existing?.assignedAt || now };
        });
        return {
          ...p,
          catalogueIds: nextCatalogueIds,
          catalogueAssignments: nextAssignments,
          updatedAt: now,
        };
      })
    );
    setToastMessage(
      `${productIds.length} ${productIds.length === 1 ? 'product' : 'products'} moved to "${targetCat.name}".`
    );
  };

  // Phase 4: Order Management Handlers
  const orderSubNavCounts = useMemo(
    () => ({
      'orders-all': orders.length,
      'orders-confirmed': orders.filter((o) => o.orderStatus === 'Confirmed')
        .length,
      'orders-accepted': orders.filter((o) => o.orderStatus === 'Accepted')
        .length,
      'orders-completed': orders.filter((o) => o.orderStatus === 'Completed')
        .length,
      'orders-unconfirmed': orders.filter(
        (o) => o.orderStatus === 'Unconfirmed'
      ).length,
      'orders-rejected': orders.filter((o) => o.orderStatus === 'Rejected')
        .length,
    }),
    [orders]
  );

  const handleTransitionOrders = (
    orderIds: string[],
    nextStatus: OrderStatus,
    rejectionReason?: string
  ) => {
    const idSet = new Set(orderIds);
    let updatedCount = 0;
    setOrders((prev) =>
      prev.map((order) => {
        if (!idSet.has(order.id)) return order;
        const transitioned = applyOrderStatusTransition(order, nextStatus, {
          rejectionReason,
        });
        if (!transitioned) return order;
        updatedCount += 1;
        return transitioned;
      })
    );
    if (updatedCount === 0) {
      setToastMessage('Selected orders cannot transition to that status.');
      return;
    }
    setToastMessage(
      updatedCount === 1
        ? `Order updated to ${nextStatus}.`
        : `${updatedCount} orders updated to ${nextStatus}.`
    );
  };

  const handleUpdateOrderPayment = (
    orderId: string,
    paymentStatus: PaymentStatus,
    paymentMethod: PaymentMethod
  ) => {
    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId
          ? applyOrderPaymentUpdate(order, paymentStatus, paymentMethod)
          : order
      )
    );
    setToastMessage(`Payment updated to ${paymentStatus} (${paymentMethod}).`);
  };

  const handleUpdateMerchantNote = (orderId: string, note: string) => {
    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId ? applyOrderMerchantNote(order, note) : order
      )
    );
    setToastMessage('Merchant order note saved.');
  };

  const handleCreateManualOrder = (newOrder: Order) => {
    setOrders((prev) => [newOrder, ...prev]);
    setToastMessage(`Manual Order #${newOrder.orderNumber} created.`);
  };

  const handleQuickAction = (
    action: 'create-catalogue' | 'add-product' | 'view-store' | 'manage-orders'
  ) => {
    if (action === 'create-catalogue') {
      handleSelectSubNav('catalogues', 'cat-all');
      setToastMessage('Opened Catalogues workspace.');
      return;
    }
    if (action === 'add-product') {
      setSelectedProductCatalogueId('all');
      handleSelectSubNav('products', 'prod-all');
      setPendingProductCreateTrigger((prev) => prev + 1);
      return;
    }
    if (action === 'view-store') {
      handleSelectSubNav('view-store', 'store-preview');
      setToastMessage('Opened Storefront Preview workspace.');
      return;
    }
    handleSelectSubNav('orders', 'orders-all');
    setToastMessage('Opened Orders workspace.');
  };

  return (
    <div className="flex min-h-dvh w-full flex-col overflow-x-hidden bg-[#050B18] text-white">
      {/* A. Top Header */}
      <PortalTopHeader
        businessName={resolvedBusinessName}
        merchantOwnerName={resolvedOwnerName}
        merchantPhone={resolvedMerchantPhone}
        notifications={notifications}
        pendingInvites={pendingInvites}
        acceptingInviteId={acceptingInviteId}
        workspaces={workspaces}
        activeCompanyId={activeWorkspace?.companyId ?? null}
        activeRole={activeWorkspace?.role}
        hasMobileDashboardReturn={Boolean(onBackToMobileDashboard)}
        onOpenMobileDrawer={() => setIsMobileDrawerOpen(true)}
        onSelectOverview={() => handleSelectSubNav('overview', 'overview-summary')}
        onViewStore={() => {
          handleSelectSubNav('view-store', 'store-preview');
          setToastMessage('Viewing Store Management workspace.');
        }}
        onOpenCompanyProfile={() =>
          handleSelectSubNav('account-settings', 'set-business-profile')
        }
        onOpenAccountSettings={() => handleSelectMainNav('account-settings')}
        onAcceptInvite={(invite) => void handleAcceptInvite(invite)}
        onSwitchWorkspace={(companyId) => void handleSwitchWorkspace(companyId)}
        onMarkNotificationRead={handleMarkNotificationRead}
        onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
        onSwitchToMobileDashboard={onBackToMobileDashboard}
        onSignOut={onSignOut}
      />

      {/* Three-Part Workspace Body */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* B. Left Main Sidebar + Mobile/Tablet Drawer */}
        <PortalMainSidebar
          items={PORTAL_NAVIGATION}
          activeMainNav={portalState.activeMainNav}
          activeSubNavId={activeSubNavId}
          isCollapsed={portalState.isMainSidebarCollapsed}
          isMobileDrawerOpen={isMobileDrawerOpen}
          businessName={resolvedBusinessName}
          onSelectMainNav={handleSelectMainNav}
          onSelectSubNav={handleSelectSubNav}
          onToggleCollapse={() =>
            setPortalState((prev) => ({
              ...prev,
              isMainSidebarCollapsed: !prev.isMainSidebarCollapsed,
            }))
          }
          onCloseMobileDrawer={() => setIsMobileDrawerOpen(false)}
        />

        {/* C. Contextual Second Sidebar */}
        <PortalContextualSidebar
          section={activeMainConfig}
          activeSubNavId={activeSubNavId}
          onSelectSubNav={(subId) =>
            handleSelectSubNav(activeMainConfig.id, subId)
          }
          catalogueSidebar={
            portalState.activeMainNav === 'catalogues'
              ? {
                  catalogues,
                  labels,
                  selectedLabelId,
                  onSelectLabel: setSelectedLabelId,
                  onOpenCreateLabel: () => setIsCreateLabelOpen(true),
                  onOpenEditLabels: () => setIsManageLabelsOpen(true),
                }
              : undefined
          }
          productSidebar={
            portalState.activeMainNav === 'products'
              ? {
                  products,
                  catalogues,
                  selectedCatalogueFilterId: selectedProductCatalogueId,
                  onSelectCatalogueFilter: setSelectedProductCatalogueId,
                  onOpenAddProduct: () =>
                    setPendingProductCreateTrigger((prev) => prev + 1),
                }
              : undefined
          }
          subNavCounts={
            portalState.activeMainNav === 'orders'
              ? orderSubNavCounts
              : undefined
          }
        />

        {/* D. Main Workspace Viewport */}
        <main
          aria-label="Merchant web portal workspace"
          className="min-w-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8"
        >
          <div className="mx-auto w-full max-w-6xl">
            {pendingInvites.length > 0 && (
              <section
                aria-label="Pending team invitations"
                className="mb-5 space-y-2.5 rounded-2xl border border-[#00C6E8]/45 bg-[#0D1729] p-4 shadow-[0_14px_36px_-18px_rgba(2,8,23,0.9)]"
              >
                <div className="flex items-center gap-2">
                  <UserPlus className="h-4 w-4 text-[#00C6E8]" aria-hidden="true" />
                  <h2 className="font-display text-sm font-bold text-white">
                    Pending Team Invitation{pendingInvites.length > 1 ? 's' : ''} ({pendingInvites.length})
                  </h2>
                </div>
                <div className="space-y-2">
                  {pendingInvites.map((invite) => {
                    const isAccepting = acceptingInviteId === invite.id;
                    return (
                      <div
                        key={invite.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#1E2D47] bg-[#101C32] px-4 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-white">
                            {invite.companyName}
                          </p>
                          <p className="text-xs text-[#94A3B8]">
                            Company #{invite.companyId} · Role: {invite.role}
                            {invite.invitedAt ? ` · Invited ${invite.invitedAt}` : ''}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={Boolean(acceptingInviteId)}
                          onClick={() => void handleAcceptInvite(invite)}
                          className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-4 text-xs font-semibold text-white hover:brightness-110 disabled:opacity-50"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{isAccepting ? 'Accepting...' : 'Accept'}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
            {portalState.activeMainNav === 'overview' ? (
              <PortalOverviewDashboard
                businessName={resolvedBusinessName}
                activeSubNavId={activeSubNavId}
                timeframe={portalState.timeframe}
                catalogues={catalogues}
                liveProductTotal={products.length}
                onChangeTimeframe={handleChangeTimeframe}
                onQuickAction={handleQuickAction}
                onInspectOrder={() => {}}
              />
            ) : portalState.activeMainNav === 'catalogues' ? (
              <PortalCataloguesWorkspace
                businessName={resolvedBusinessName}
                catalogues={catalogues}
                labels={labels}
                selectedLabelId={selectedLabelId}
                onSelectLabelFilter={setSelectedLabelId}
                onCreateCatalogue={handleCreateCatalogue}
                onUpdateCatalogue={handleUpdateCatalogue}
                onDuplicateCatalogue={handleDuplicateCatalogue}
                onDeleteCatalogues={handleDeleteCatalogues}
                onBulkPublish={handleBulkPublish}
                onBulkAddLabels={handleBulkAddLabels}
                onBulkRemoveLabels={handleBulkRemoveLabels}
                onOpenCreateLabel={() => setIsCreateLabelOpen(true)}
                onOpenManageLabels={() => setIsManageLabelsOpen(true)}
                onRefreshFromStorage={() => {
                  if (isSupabaseAuthenticated) {
                    void refreshSupabasePortalData(true);
                    return;
                  }
                  const synced = syncCataloguesWithProducts(
                    loadCatalogues(),
                    products
                  );
                  setCatalogues(synced);
                  setLabels(loadCatalogueLabels());
                }}
                onNotify={setToastMessage}
                onOpenProductsForCatalogue={(catId, openAddForm) => {
                  setSelectedProductCatalogueId(catId);
                  handleSelectSubNav('products', 'prod-all');
                  if (openAddForm) {
                    setPendingProductCreateTrigger((prev) => prev + 1);
                  }
                }}
              />
            ) : portalState.activeMainNav === 'products' ? (
              <PortalProductsWorkspace
                businessName={resolvedBusinessName}
                products={products}
                catalogues={catalogues}
                subcategories={productSubcategories}
                activeSubNavId={activeSubNavId}
                selectedCatalogueFilterId={selectedProductCatalogueId}
                pendingCreateTrigger={pendingProductCreateTrigger}
                onSelectCatalogueFilter={setSelectedProductCatalogueId}
                onSelectStatusFilterSubNav={(subId) =>
                  handleSelectSubNav('products', subId)
                }
                onCreateProduct={handleCreateProduct}
                onUpdateProduct={handleUpdateProduct}
                onSaveEditedProducts={handleSaveEditedProducts}
                onAddSubcategory={handleAddProductSubcategory}
                onRenameSubcategory={handleRenameProductSubcategory}
                onDeleteSubcategory={handleDeleteProductSubcategory}
                onDuplicateProduct={handleDuplicateProduct}
                onDeleteProducts={handleDeleteProducts}
                onChangeProductsStatus={handleChangeProductsStatus}
                onMoveProductsToCatalogue={handleMoveProductsToCatalogue}
                onRefreshProducts={() => {
                  if (isSupabaseAuthenticated) {
                    void refreshSupabasePortalData(true);
                    return;
                  }
                  loadProductsAsync().then((loaded) => {
                    setProducts(loaded);
                    setCatalogues((prev) =>
                      syncCataloguesWithProducts(prev, loaded)
                    );
                    setToastMessage('Product list refreshed.');
                  });
                }}
              />
            ) : portalState.activeMainNav === 'orders' ? (
              <PortalOrdersWorkspace
                businessName={resolvedBusinessName}
                orders={orders}
                products={products}
                activeSubNavId={activeSubNavId}
                onSelectStatusSubNav={(subId) =>
                  handleSelectSubNav('orders', subId)
                }
                onTransitionOrders={handleTransitionOrders}
                onUpdateOrderPayment={handleUpdateOrderPayment}
                onUpdateMerchantNote={handleUpdateMerchantNote}
                onCreateManualOrder={handleCreateManualOrder}
                onRefreshOrders={() => {
                  setOrders(loadPortalOrders(products));
                  setToastMessage('Orders refreshed.');
                }}
                onNotify={setToastMessage}
              />
            ) : portalState.activeMainNav === 'view-store' ? (
              <PortalStoreWorkspace
                isSupabaseAuthenticated={isSupabaseAuthenticated}
                merchantBusinessId={resolvedMerchantBusinessId}
                businessName={resolvedBusinessName}
                merchantPhone={resolvedMerchantPhone}
                companyDetails={effectiveCompanyDetails}
                activeSubNavId={activeSubNavId}
                catalogues={catalogues}
                products={products}
                onSelectSubNav={(subId) =>
                  handleSelectSubNav('view-store', subId)
                }
                onOpenCataloguesModule={() =>
                  handleSelectSubNav('catalogues', 'cat-all')
                }
                onToggleCataloguePublished={(catId, publish) =>
                  handleBulkPublish([catId], publish)
                }
                onUpdateCompanyDetails={handlePortalCompanyDetailsUpdate}
                onRecordDemoStorefrontOrder={(enquiry: StoreEnquiryRecord) => {
                  const nowIso = new Date().toISOString();
                  const demoOrder: Order = {
                    id: createOrderId(),
                    orderNumber: `KS-${Math.floor(5100 + Math.random() * 4000)}`,
                    orderDate: nowIso,
                    orderStatus: 'Unconfirmed',
                    paymentStatus: 'Pending',
                    paymentMethod: 'UPI',
                    orderSource: 'Public Storefront',
                    customer: {
                      id: `cust-${Date.now()}`,
                      name: enquiry.customerName,
                      phone: enquiry.customerPhone,
                      businessName: enquiry.businessName,
                      address: {
                        line1: 'Submitted via Store Preview',
                        city:
                          effectiveCompanyDetails?.businessAddress ||
                          'Storefront Enquiry',
                        state: 'India',
                        postalCode: '000000',
                      },
                    },
                    items: [
                      {
                        id: `item-${Date.now()}`,
                        name: enquiry.itemsSummary || 'Storefront Product Enquiry',
                        quantity: 1,
                        unitPrice: enquiry.totalAmount,
                        totalPrice: enquiry.totalAmount,
                      },
                    ],
                    totalQuantity: 1,
                    subtotal: enquiry.totalAmount,
                    discount: 0,
                    tax: 0,
                    shippingCost: 0,
                    grandTotal: enquiry.totalAmount,
                    customerNotes: enquiry.notes,
                    merchantNotes: '',
                    timeline: [
                      {
                        id: createOrderTimelineId(),
                        previousStatus: null,
                        newStatus: 'Unconfirmed',
                        description:
                          'Demo storefront enquiry submitted via Public Store Preview',
                        timestamp: nowIso,
                        type: 'created',
                      },
                    ],
                    createdAt: nowIso,
                    updatedAt: nowIso,
                  };
                  setOrders((prev) => [demoOrder, ...prev]);
                }}
                onNotify={setToastMessage}
              />
            ) : portalState.activeMainNav === 'account-settings' ? (
              <PortalAccountSettingsWorkspace
                isSupabaseAuthenticated={isSupabaseAuthenticated}
                isActiveWorkspaceOwner={activeWorkspace ? activeWorkspace.isOwner : true}
                merchantBusinessId={resolvedMerchantBusinessId}
                businessName={resolvedBusinessName}
                merchantOwnerName={resolvedOwnerName}
                merchantPhone={resolvedMerchantPhone}
                companyDetails={effectiveCompanyDetails}
                activeSubNavId={activeSubNavId}
                catalogues={catalogues}
                products={products}
                orders={orders}
                pendingInvites={pendingInvites}
                acceptingInviteId={acceptingInviteId}
                onAcceptInvite={handleAcceptInvite}
                onWorkspaceRefresh={async () => {
                  await loadCompanyAndInviteContext(authUser?.email || '');
                  await refreshSupabasePortalData(false);
                  await onWorkspaceRefresh?.();
                }}
                onSelectSubNav={(subId) =>
                  handleSelectSubNav('account-settings', subId)
                }
                onBackToOverview={() =>
                  handleSelectSubNav('overview', 'overview-summary')
                }
                onOpenProductsWorkspace={() =>
                  handleSelectSubNav('products', 'prod-all')
                }
                onOpenStoreManagement={() =>
                  handleSelectSubNav('view-store', 'store-preview')
                }
                onUpdateCompanyDetails={handlePortalCompanyDetailsUpdate}
                onNotify={setToastMessage}
              />
            ) : portalState.activeMainNav === 'sync-global-data' ? (
              <PortalGlobalProductDataWorkspace
                merchantBusinessId={resolvedMerchantBusinessId}
                businessName={resolvedBusinessName}
                activeSubNavId={activeSubNavId}
                catalogues={catalogues}
                products={products}
                onSelectSubNav={(subId) =>
                  handleSelectSubNav('sync-global-data', subId)
                }
                onCreateProduct={handleCreateProduct}
                onViewInMyProducts={(catId) => {
                  setSelectedProductCatalogueId(catId || 'all');
                  handleSelectSubNav('products', 'prod-all');
                }}
                onOpenCataloguesToCreate={() =>
                  handleSelectSubNav('catalogues', 'cat-all')
                }
                onNotify={setToastMessage}
              />
            ) : (
              <PortalPhaseModuleView
                businessName={resolvedBusinessName}
                section={activeMainConfig}
                activeSubItem={activeSubItem}
                catalogues={catalogues}
                onBackToOverview={() =>
                  handleSelectSubNav('overview', 'overview-summary')
                }
                onSelectSubNav={(subId) =>
                  handleSelectSubNav(activeMainConfig.id, subId)
                }
                onNotify={setToastMessage}
              />
            )}
          </div>
        </main>
      </div>

      {/* Label Management Modals (Reused from existing components) */}
      <ManageLabelsModal
        isOpen={isManageLabelsOpen}
        labels={labels}
        catalogues={catalogues}
        onClose={() => setIsManageLabelsOpen(false)}
        onOpenCreateLabel={() => setIsCreateLabelOpen(true)}
        onOpenLabelDetails={(labelId) => {
          setIsManageLabelsOpen(false);
          setSelectedLabelId(labelId);
          handleSelectMainNav('catalogues');
        }}
        onRenameLabel={handleRenameLabel}
        onDeleteLabel={handleDeleteLabel}
      />

      <CreateLabelModal
        isOpen={isCreateLabelOpen}
        existingLabels={labels}
        onClose={() => setIsCreateLabelOpen(false)}
        onCreateLabel={handleCreateLabel}
      />

      {/* Consistent action feedback for catalogue, product, order, payment and store actions */}
      {toastMessage && (() => {
        const isError = /unable|could not|failed|failure|error|cannot|not found|please enter|invalid|denied/i.test(toastMessage);
        return (
          <div
            role={isError ? 'alert' : 'status'}
            aria-live={isError ? 'assertive' : 'polite'}
            className={`fixed bottom-5 right-5 z-50 flex max-w-sm items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs font-medium text-white shadow-2xl backdrop-blur-md sm:text-sm ${isError ? 'border-rose-400/50 bg-[#25111A]/95' : 'border-emerald-400/45 bg-[#0D211D]/95'}`}
          >
            <span className="flex min-w-0 flex-1 items-center gap-2">
              {isError ? (
                <AlertCircle className="h-5 w-5 shrink-0 text-rose-300" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-300" aria-hidden="true" />
              )}
              <span>{toastMessage}</span>
            </span>
            <button
              type="button"
              onClick={() => setToastMessage(null)}
              aria-label="Dismiss notification"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#94A3B8] hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        );
      })()}
    </div>
  );
}

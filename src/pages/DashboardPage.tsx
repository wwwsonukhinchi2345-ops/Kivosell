import {
  ArrowLeft,
  BookOpen,
  Building2,
  Check,
  CheckSquare,
  ChevronRight,
  CreditCard,
  Crown,
  Eye,
  Gift,
  Globe,
  Headset,
  Loader2,
  Lock,
  LogOut,
  MoreVertical,
  Plus,
  RefreshCw,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Store,
  Tags,
  UserPlus,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { KivoSellLogo } from '../components/brand/KivoSellLogo';
import { BulkShareSheet } from '../components/catalogues/BulkShareSheet';
import { CatalogueCard } from '../components/dashboard/CatalogueCard';
import { CatalogueEditor } from '../components/dashboard/CatalogueEditor';
import { DashboardBottomNav } from '../components/dashboard/DashboardBottomNav';
import { DashboardHeader } from '../components/dashboard/DashboardHeader';
import {
  AssignCatalogueLabelsModal,
  CreateLabelModal,
  LabelDetailsModal,
  ManageLabelsModal,
} from '../components/dashboard/LabelModals';
import type {
  CatalogueItem,
  CatalogueLabel,
  DashboardMenuSectionId,
  DashboardTabId,
  TimeFilterId,
} from '../types/dashboard';
import type { OnboardingFormData } from '../types/onboarding';
import type { CompanyDetailsData } from '../types/settings';
import { CompanyProfilePage } from './CompanyProfilePage';
import { MerchantPortalPage } from './MerchantPortalPage';
import { OrdersPage } from './OrdersPage';
import { PaymentDashboardPage } from './PaymentDashboardPage';
import { SelectCataloguesPage } from './SelectCataloguesPage';
import { SettingsPage } from './SettingsPage';
import { StorePage } from './StorePage';
import {
  bulkAddLabels,
  bulkDeleteCatalogues,
  bulkPublishCatalogues,
  bulkRemoveLabels,
  createLabelRecord,
  deleteLabelRecord,
  renameLabelRecord,
  saveCatalogueRecord,
  setCatalogueLabelsRecord,
  syncCataloguesAndLabels,
} from '../services/cataloguesClient';
import {
  mapCompanyRecordToDetails,
  setSelectedWorkspaceCompanyId,
  updateSupabasePassword,
} from '../services/companiesService';
import {
  deleteMerchantCatalogues,
  fetchMerchantCatalogues,
  saveUiCatalogueLabelsForId,
  setMerchantCataloguePublished,
} from '../services/supabaseCataloguesService';
import {
  acceptTeamInviteViaFunction,
  listPendingTeamInvitesViaFunction,
  resolveAccessibleCompanyWorkspaces,
  type AccessibleCompanyWorkspace,
  type PendingTeamInvite,
} from '../services/teamAccessService';
import { deriveMerchantBusinessId } from '../services/paymentsClient';
import {
  createCatalogueLabelId,
  createDraftCatalogueId,
  formatCatalogueDate,
  loadCatalogueLabels,
  loadCatalogues,
  saveCatalogueLabels,
  saveCatalogues,
  upsertCatalogueList,
} from '../utils/catalogueStorage';
import { clearTeamInviteContext } from '../utils/teamInviteContext';

interface DashboardPageProps {
  authUser?: {
    id: string;
    email?: string | null;
  } | null;
  companyName?: string;
  phoneNumber?: string;
  onboardingData: OnboardingFormData;
  hasCompletedOnboarding: boolean;
  inviteFlowActive?: boolean;
  inviteUrlError?: string | null;
  onDismissInviteUrlError?: () => void;
  onSignOut: () => void;
}

const TIME_FILTERS: Array<{ id: TimeFilterId; label: string }> = [
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'This Week' },
  { id: 'month', label: 'This Month' },
  { id: 'all', label: 'All Time' },
];

interface EditorSession {
  catalogue: CatalogueItem;
  isNew: boolean;
}

const PLACEHOLDER_SECTIONS: Record<
  Exclude<DashboardTabId, 'catalogues'>,
  {
    title: string;
    description: string;
    icon: typeof BookOpen;
  }
> = {
  learn: {
    title: 'Learn',
    description:
      'Step-by-step KivoSell merchant guides and catalogue growth tips will be added here in the next step.',
    icon: BookOpen,
  },
  orders: {
    title: 'Orders',
    description:
      'Customer order tracking, status updates, and invoice management will be added here in the next step.',
    icon: ShoppingBag,
  },
  store: {
    title: 'Store',
    description:
      'Your digital storefront appearance, branding, and custom store link settings will be added here in the next step.',
    icon: Store,
  },
  referral: {
    title: 'Referral',
    description:
      'Merchant referral rewards and invite links will be added here in the next step.',
    icon: Gift,
  },
};

const MENU_PLACEHOLDER_SECTIONS: Record<
  DashboardMenuSectionId,
  {
    title: string;
    description: string;
    icon: typeof Settings;
  }
> = {
  settings: {
    title: 'Settings',
    description:
      'Store preferences, business profile controls, and account configuration will be added here in the next step.',
    icon: Settings,
  },
  'manage-labels': {
    title: 'Manage Catalogue Labels',
    description:
      'Create and organize custom catalogue tags and labels here in the next step.',
    icon: Tags,
  },
  'payment-dashboard': {
    title: 'Payment Dashboard',
    description:
      'Settlement summaries, payout methods, and payment collection tracking will be added here in the next step.',
    icon: CreditCard,
  },
  'select-catalogues': {
    title: 'Select Catalogues',
    description:
      'Bulk catalogue selection and batch sharing actions will be added here in the next step.',
    icon: CheckSquare,
  },
  'kivosell-web': {
    title: 'Access KivoSell Web',
    description:
      'Desktop browser sync and QR pairing for managing catalogues on KivoSell Web will be added here in the next step.',
    icon: Globe,
  },
};

export function DashboardPage({
  authUser,
  companyName,
  phoneNumber,
  onboardingData,
  hasCompletedOnboarding,
  inviteFlowActive = false,
  inviteUrlError = null,
  onDismissInviteUrlError,
  onSignOut,
}: DashboardPageProps) {
  const [activeTab, setActiveTab] = useState<DashboardTabId>('catalogues');
  const [activeMenuSection, setActiveMenuSection] =
    useState<DashboardMenuSectionId | null>(null);
  const [activeFilter, setActiveFilter] = useState<TimeFilterId>('today');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);
  const [catalogues, setCatalogues] = useState<CatalogueItem[]>(() =>
    authUser?.id ? [] : loadCatalogues()
  );
  const [labels, setLabels] = useState<CatalogueLabel[]>(() =>
    loadCatalogueLabels()
  );
  const [selectedLabelId, setSelectedLabelId] = useState<string>('all');
  const [isManageLabelsOpen, setIsManageLabelsOpen] = useState(false);
  const [isCreateLabelOpen, setIsCreateLabelOpen] = useState(false);
  const [labelDetailsId, setLabelDetailsId] = useState<string | null>(null);
  const [assigningCatalogueId, setAssigningCatalogueId] = useState<
    string | null
  >(null);
  const [isLabelMenuOpen, setIsLabelMenuOpen] = useState(false);
  const labelMenuRef = useRef<HTMLDivElement | null>(null);
  const [editorSession, setEditorSession] = useState<EditorSession | null>(
    null
  );
  const [singleShareCatalogueId, setSingleShareCatalogueId] = useState<
    string | null
  >(null);
  const [isBulkBusy, setIsBulkBusy] = useState(false);
  const [isCompanyProfileOpen, setIsCompanyProfileOpen] = useState(false);
  const [pendingInvites, setPendingInvites] = useState<PendingTeamInvite[]>([]);
  const [pendingInvitesError, setPendingInvitesError] = useState<string | null>(
    null
  );
  const [acceptingInviteId, setAcceptingInviteId] = useState<string | null>(null);
  const [workspaces, setWorkspaces] = useState<AccessibleCompanyWorkspace[]>([]);
  const [activeWorkspace, setActiveWorkspace] =
    useState<AccessibleCompanyWorkspace | null>(null);
  const [hasResolvedWorkspaceContext, setHasResolvedWorkspaceContext] =
    useState<boolean>(() => !authUser?.id);
  const [isRefreshingInvites, setIsRefreshingInvites] = useState(false);
  const [invitePassword, setInvitePassword] = useState('');
  const [inviteConfirmPassword, setInviteConfirmPassword] = useState('');
  const [invitePasswordSaving, setInvitePasswordSaving] = useState(false);
  const [invitePasswordNotice, setInvitePasswordNotice] = useState<string | null>(
    null
  );
  const [invitePasswordError, setInvitePasswordError] = useState<string | null>(
    null
  );
  const [companyDetails, setCompanyDetails] = useState<CompanyDetailsData>(() => {
    const resolvedCategory =
      onboardingData.productCategory === 'Other'
        ? onboardingData.otherProductCategory.trim()
        : onboardingData.productCategory ?? '';

    const validBusinessTypes = [
      'Manufacturer',
      'Wholesaler',
      'Distributor',
      'Retailer',
      'Other',
    ] as const;
    const mappedBusinessType =
      validBusinessTypes.find((t) => t === onboardingData.businessType) ?? '';

    return {
      name: '',
      companyName: companyName?.trim() || '',
      businessLogoUrl: '',
      currency: 'INR',
      domain: '',
      emailAddress: authUser?.email?.trim() || '',
      mobileNumber: phoneNumber?.trim() || '',
      businessAddress: '',
      aboutYou: '',
      businessCategory: resolvedCategory,
      businessType: mappedBusinessType,
      gstin: '',
      websiteUrl: '',
      contactPerson: '',
      facebookPage: '',
      instagram: '',
      youtubeChannel: '',
      twitterHandle: '',
      whatsappBusinessNumber: '',
    };
  });

  const refreshCompanyAndTeamContext = useCallback(async () => {
    if (!authUser?.id) return;
    const [accessCtx, pendingRes] = await Promise.all([
      resolveAccessibleCompanyWorkspaces(),
      listPendingTeamInvitesViaFunction(),
    ]);

    const resolvedEmail = (accessCtx.email || authUser.email || '').trim();
    if (accessCtx.ok) {
      setWorkspaces(accessCtx.workspaces);
      setActiveWorkspace(accessCtx.activeWorkspace);
      if (accessCtx.activeWorkspace?.companyRecord) {
        const activeRec = accessCtx.activeWorkspace.companyRecord;
        setCompanyDetails((prev) =>
          mapCompanyRecordToDetails(activeRec, resolvedEmail, prev)
        );
      } else if (resolvedEmail) {
        setCompanyDetails((prev) => ({
          ...prev,
          emailAddress: resolvedEmail,
        }));
      }
    }

    if (pendingRes.ok) {
      setPendingInvites(pendingRes.invites);
      setPendingInvitesError(null);
    } else if (pendingRes.error) {
      setPendingInvitesError(pendingRes.error);
    }
    setHasResolvedWorkspaceContext(true);
  }, [authUser?.id, authUser?.email]);

  useEffect(() => {
    if (!authUser?.id) {
      setPendingInvites([]);
      setPendingInvitesError(null);
      setWorkspaces([]);
      setActiveWorkspace(null);
      setHasResolvedWorkspaceContext(true);
      return;
    }
    setHasResolvedWorkspaceContext(false);
    void refreshCompanyAndTeamContext();
  }, [authUser?.id, refreshCompanyAndTeamContext]);

  const displayBusinessName =
    companyDetails.companyName.trim() || 'Your KivoSell Store';

  const merchantBusinessId = useMemo(
    () =>
      deriveMerchantBusinessId(
        companyDetails.mobileNumber || phoneNumber,
        companyDetails.companyName || companyName
      ),
    [
      companyDetails.mobileNumber,
      phoneNumber,
      companyDetails.companyName,
      companyName,
    ]
  );

  const [paymentInitialView, setPaymentInitialView] = useState<
    'overview' | 'links'
  >('overview');

  const selectedLabel = useMemo(
    () => labels.find((label) => label.id === selectedLabelId) ?? null,
    [labels, selectedLabelId]
  );

  const detailsLabel = useMemo(
    () => labels.find((label) => label.id === labelDetailsId) ?? null,
    [labels, labelDetailsId]
  );

  const assigningCatalogue = useMemo(
    () =>
      catalogues.find((cat) => cat.id === assigningCatalogueId) ?? null,
    [catalogues, assigningCatalogueId]
  );

  const filteredCatalogues = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return catalogues.filter((item) => {
      const matchesLabel =
        selectedLabelId === 'all' ||
        Boolean(item.labelIds?.includes(selectedLabelId));
      const matchesQuery =
        !query || item.name.toLowerCase().includes(query);
      return matchesLabel && matchesQuery;
    });
  }, [catalogues, searchQuery, selectedLabelId]);

  const reloadSupabaseCatalogues = useCallback(async () => {
    if (!authUser?.id) return;
    const res = await fetchMerchantCatalogues();
    if (res.ok) {
      setCatalogues(res.catalogues);
    } else if (res.error) {
      setNoticeMessage(res.error);
    }
  }, [authUser?.id]);

  const handleAcceptPendingInvite = useCallback(
    async (invite: PendingTeamInvite) => {
      if (!authUser?.id) return;
      setAcceptingInviteId(invite.id);
      const res = await acceptTeamInviteViaFunction({
        invitationId: invite.id,
        companyId: invite.companyId,
      });
      setAcceptingInviteId(null);

      if (!res.ok) {
        setNoticeMessage(res.error || 'Unable to accept team invitation.');
        return;
      }

      clearTeamInviteContext();
      onDismissInviteUrlError?.();
      setSelectedWorkspaceCompanyId(authUser.id, invite.companyId);
      setPendingInvites((prev) => prev.filter((item) => item.id !== invite.id));
      await refreshCompanyAndTeamContext();
      await reloadSupabaseCatalogues();
      setNoticeMessage(
        `Joined ${invite.companyName} (Company #${invite.companyId}) as ${invite.role}. Now viewing ${invite.companyName}.`
      );
    },
    [
      authUser?.id,
      onDismissInviteUrlError,
      refreshCompanyAndTeamContext,
      reloadSupabaseCatalogues,
    ]
  );

  const handleSaveInviteAccountPassword = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    if (invitePasswordSaving) return;
    setInvitePasswordError(null);
    setInvitePasswordNotice(null);

    if (invitePassword.length < 6) {
      setInvitePasswordError('Password must be at least 6 characters.');
      return;
    }
    if (invitePassword !== inviteConfirmPassword) {
      setInvitePasswordError('Passwords do not match.');
      return;
    }

    setInvitePasswordSaving(true);
    const res = await updateSupabasePassword(invitePassword);
    setInvitePasswordSaving(false);

    if (!res.ok) {
      setInvitePasswordError(res.error || 'Unable to set account password.');
      return;
    }

    setInvitePassword('');
    setInviteConfirmPassword('');
    setInvitePasswordNotice(
      'Password saved. You can also sign in directly with Email & Password next time.'
    );
  };

  const handleSwitchWorkspace = useCallback(
    async (companyId: number) => {
      if (!authUser?.id) return;
      setSelectedWorkspaceCompanyId(authUser.id, companyId);
      await refreshCompanyAndTeamContext();
      await reloadSupabaseCatalogues();
      const target = workspaces.find((w) => w.companyId === companyId);
      setNoticeMessage(
        target
          ? `Switched workspace to ${target.companyName} (Company #${target.companyId} · ${target.role}).`
          : `Switched workspace to Company #${companyId}.`
      );
    },
    [authUser?.id, refreshCompanyAndTeamContext, reloadSupabaseCatalogues, workspaces]
  );

  // Load catalogues from Supabase for authenticated merchants, or fallback to local/SQLite store
  useEffect(() => {
    let cancelled = false;

    if (authUser?.id) {
      if (!hasResolvedWorkspaceContext || !activeWorkspace) {
        return;
      }

      fetchMerchantCatalogues()
        .then((res) => {
          if (cancelled) return;
          if (res.ok) {
            setCatalogues(res.catalogues);
          } else if (res.error) {
            setNoticeMessage(res.error);
          }
        })
        .catch(() => {});

      return () => {
        cancelled = true;
      };
    }

    const localCats = loadCatalogues();
    const localLabels = loadCatalogueLabels();

    syncCataloguesAndLabels(
      merchantBusinessId,
      displayBusinessName,
      localCats,
      localLabels
    )
      .then((res) => {
        if (cancelled) return;
        setCatalogues(res.catalogues);
        setLabels(res.labels);
        saveCatalogues(res.catalogues);
        saveCatalogueLabels(res.labels);
      })
      .catch(() => {
        // Keep local cache intact if backend is temporarily unreachable
      });

    return () => {
      cancelled = true;
    };
  }, [
    authUser?.id,
    hasResolvedWorkspaceContext,
    activeWorkspace?.companyId,
    merchantBusinessId,
    displayBusinessName,
  ]);

  useEffect(() => {
    if (!noticeMessage) return;
    const timer = window.setTimeout(() => {
      setNoticeMessage(null);
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [noticeMessage]);

  useEffect(() => {
    if (!isLabelMenuOpen) return;
    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      if (
        labelMenuRef.current &&
        !labelMenuRef.current.contains(event.target as Node)
      ) {
        setIsLabelMenuOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsLabelMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [isLabelMenuOpen]);

  const handleCreateLabel = (rawName: string) => {
    const trimmed = rawName.trim();
    if (!trimmed) {
      return { ok: false, error: 'Please enter a label name.' };
    }
    const duplicate = labels.some(
      (label) => label.name.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (duplicate) {
      return { ok: false, error: 'A label with this name already exists.' };
    }

    const newLabel: CatalogueLabel = {
      id: createCatalogueLabelId(),
      name: trimmed,
      createdAt: new Date().toISOString(),
    };
    const nextLabels = [...labels, newLabel];
    setLabels(nextLabels);
    saveCatalogueLabels(nextLabels);
    setNoticeMessage(`Label "${newLabel.name}" created.`);

    createLabelRecord(merchantBusinessId, trimmed, newLabel.id)
      .then((savedLabel) => {
        setLabels((prev) => {
          const updated = prev.map((lbl) =>
            lbl.id === newLabel.id ? savedLabel : lbl
          );
          saveCatalogueLabels(updated);
          return updated;
        });
      })
      .catch((err) => {
        setNoticeMessage(
          err instanceof Error ? err.message : 'Unable to save label on server.'
        );
      });

    return { ok: true };
  };

  const handleRenameLabel = (labelId: string, rawNewName: string) => {
    const trimmed = rawNewName.trim();
    if (!trimmed) {
      return { ok: false, error: 'Please enter a label name.' };
    }
    const duplicate = labels.some(
      (label) =>
        label.id !== labelId &&
        label.name.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (duplicate) {
      return { ok: false, error: 'A label with this name already exists.' };
    }

    const nextLabels = labels.map((label) =>
      label.id === labelId ? { ...label, name: trimmed } : label
    );
    setLabels(nextLabels);
    saveCatalogueLabels(nextLabels);
    setNoticeMessage(`Label renamed to "${trimmed}".`);

    renameLabelRecord(merchantBusinessId, labelId, trimmed).catch(() => {});
    return { ok: true };
  };

  const handleDeleteLabel = (labelId: string) => {
    const target = labels.find((label) => label.id === labelId);
    const nextLabels = labels.filter((label) => label.id !== labelId);
    setLabels(nextLabels);
    saveCatalogueLabels(nextLabels);

    setCatalogues((prev) => {
      const nextCatalogues = prev.map((cat) =>
        cat.labelIds?.includes(labelId)
          ? {
              ...cat,
              labelIds: cat.labelIds.filter((id) => id !== labelId),
            }
          : cat
      );
      saveCatalogues(nextCatalogues);
      return nextCatalogues;
    });

    if (selectedLabelId === labelId) {
      setSelectedLabelId('all');
    }
    if (labelDetailsId === labelId) {
      setLabelDetailsId(null);
    }
    if (target) {
      setNoticeMessage(`Label "${target.name}" deleted.`);
    }

    deleteLabelRecord(merchantBusinessId, labelId).catch(() => {});
  };

  const handleToggleCatalogueInLabel = (
    catalogueId: string,
    labelId: string
  ) => {
    let nextLabelIdsForCat: string[] = [];
    setCatalogues((prev) => {
      const next = prev.map((cat) => {
        if (cat.id !== catalogueId) return cat;
        const currentIds = cat.labelIds ?? [];
        const exists = currentIds.includes(labelId);
        nextLabelIdsForCat = exists
          ? currentIds.filter((id) => id !== labelId)
          : [...currentIds, labelId];
        return {
          ...cat,
          labelIds: nextLabelIdsForCat,
        };
      });
      if (!authUser?.id) saveCatalogues(next);
      return next;
    });

    if (authUser?.id) {
      saveUiCatalogueLabelsForId(catalogueId, nextLabelIdsForCat);
      return;
    }

    setCatalogueLabelsRecord(
      merchantBusinessId,
      catalogueId,
      nextLabelIdsForCat
    ).catch(() => {});
  };

  const handleSaveCatalogueLabels = (
    catalogueId: string,
    labelIds: string[]
  ) => {
    setCatalogues((prev) => {
      const next = prev.map((cat) =>
        cat.id === catalogueId ? { ...cat, labelIds } : cat
      );
      if (!authUser?.id) saveCatalogues(next);
      return next;
    });
    setNoticeMessage('Catalogue labels updated.');

    if (authUser?.id) {
      saveUiCatalogueLabelsForId(catalogueId, labelIds);
      return;
    }

    setCatalogueLabelsRecord(merchantBusinessId, catalogueId, labelIds)
      .then((saved) => {
        setCatalogues((prev) => {
          const next = upsertCatalogueList(prev, saved);
          saveCatalogues(next);
          return next;
        });
      })
      .catch(() => {});
  };

  const handleBulkPublish = async (catalogueIds: string[]) => {
    setIsBulkBusy(true);
    try {
      const res = await bulkPublishCatalogues(
        merchantBusinessId,
        catalogueIds,
        true
      );
      setCatalogues(res.catalogues);
      saveCatalogues(res.catalogues);
      setNoticeMessage(
        `${res.updatedCount} ${
          res.updatedCount === 1 ? 'catalogue' : 'catalogues'
        } published to Homepage.`
      );
    } finally {
      setIsBulkBusy(false);
    }
  };

  const handleBulkAddLabels = async (
    catalogueIds: string[],
    labelIds: string[]
  ) => {
    setIsBulkBusy(true);
    try {
      const res = await bulkAddLabels(merchantBusinessId, catalogueIds, labelIds);
      setCatalogues(res.catalogues);
      saveCatalogues(res.catalogues);
      setNoticeMessage(
        `Applied labels to ${catalogueIds.length} ${
          catalogueIds.length === 1 ? 'catalogue' : 'catalogues'
        }.`
      );
    } finally {
      setIsBulkBusy(false);
    }
  };

  const handleBulkRemoveLabels = async (
    catalogueIds: string[],
    labelIds: string[]
  ) => {
    setIsBulkBusy(true);
    try {
      const res = await bulkRemoveLabels(
        merchantBusinessId,
        catalogueIds,
        labelIds
      );
      setCatalogues(res.catalogues);
      saveCatalogues(res.catalogues);
      setNoticeMessage(
        `Removed labels from ${catalogueIds.length} ${
          catalogueIds.length === 1 ? 'catalogue' : 'catalogues'
        }.`
      );
    } finally {
      setIsBulkBusy(false);
    }
  };

  const handleBulkDeleteCatalogues = async (catalogueIds: string[]) => {
    setIsBulkBusy(true);
    try {
      if (authUser?.id) {
        const res = await deleteMerchantCatalogues(catalogueIds);
        if (!res.ok) {
          setNoticeMessage(res.error || 'Failed to delete selected catalogues.');
          return;
        }
        const deletedSet = new Set(res.deletedIds);
        setCatalogues((prev) => prev.filter((c) => !deletedSet.has(c.id)));
        setNoticeMessage(
          `Deleted ${res.deletedIds.length} ${
            res.deletedIds.length === 1 ? 'catalogue' : 'catalogues'
          }.`
        );
        return;
      }

      const res = await bulkDeleteCatalogues(merchantBusinessId, catalogueIds);
      setCatalogues(res.catalogues);
      saveCatalogues(res.catalogues);
      setNoticeMessage(
        `Deleted ${res.deletedCount} ${
          res.deletedCount === 1 ? 'catalogue' : 'catalogues'
        }.`
      );
    } finally {
      setIsBulkBusy(false);
    }
  };

  const handleSyncPublishedFromStore = async (publishedIds: string[]) => {
    const publishedSet = new Set(publishedIds);

    // Update the local view immediately, then persist the same selection to
    // the active backend. Previously the Supabase-authenticated branch skipped
    // the catalogue-row updates entirely, so the UI reverted after refresh.
    setCatalogues((prev) => {
      const next = prev.map((cat) => ({
        ...cat,
        isPublishedToHomepage: publishedSet.has(cat.id),
      }));
      if (!authUser?.id) saveCatalogues(next);
      return next;
    });

    if (authUser?.id) {
      const results = await Promise.all(
        catalogues.map((catalogue) =>
          setMerchantCataloguePublished(
            catalogue.id,
            publishedSet.has(catalogue.id)
          )
        )
      );
      const failed = results.find((result) => !result.ok);
      if (failed) {
        setNoticeMessage(
          failed.error || 'Unable to save published catalogues to Supabase.'
        );
        await reloadSupabaseCatalogues();
        return;
      }

      await reloadSupabaseCatalogues();
      setNoticeMessage(
        `${publishedSet.size} catalogue${publishedSet.size === 1 ? '' : 's'} published to store.`
      );
      return;
    }

    const toPublish = catalogues
      .filter((c) => publishedSet.has(c.id))
      .map((c) => c.id);
    const toUnpublish = catalogues
      .filter((c) => !publishedSet.has(c.id) && c.isPublishedToHomepage)
      .map((c) => c.id);

    if (toPublish.length > 0) {
      bulkPublishCatalogues(merchantBusinessId, toPublish, true).catch(() => {});
    }
    if (toUnpublish.length > 0) {
      bulkPublishCatalogues(merchantBusinessId, toUnpublish, false).catch(() => {});
    }
  };

  const handleOpenNewCatalogue = () => {
    setEditorSession({
      catalogue: {
        id: createDraftCatalogueId(),
        name: '',
        lastOpenedDate: formatCatalogueDate(),
        productCount: 0,
        visitorCount: 0,
        enquiryCount: 0,
      },
      isNew: true,
    });
  };

  const handleOpenExistingCatalogue = (catalogue: CatalogueItem) => {
    setEditorSession({
      catalogue,
      isNew: false,
    });
  };

  const handleTitleUpdatedInEditor = (
    updatedCatalogue: CatalogueItem,
    isNew: boolean
  ) => {
    if (!isNew) {
      setCatalogues((prev) => {
        const next = upsertCatalogueList(prev, updatedCatalogue);
        if (!authUser?.id) saveCatalogues(next);
        return next;
      });
      if (authUser?.id) {
        return;
      }
      saveCatalogueRecord(
        merchantBusinessId,
        displayBusinessName,
        updatedCatalogue
      )
        .then((saved) => {
          setCatalogues((prev) => {
            const next = upsertCatalogueList(prev, saved);
            saveCatalogues(next);
            return next;
          });
        })
        .catch(() => {});
    }
  };

  const handleSaveCatalogueFromEditor = (savedCatalogue: CatalogueItem) => {
    setCatalogues((prev) => {
      const next = upsertCatalogueList(prev, savedCatalogue);
      if (!authUser?.id) saveCatalogues(next);
      return next;
    });
    setEditorSession(null);
    setNoticeMessage(`Catalogue "${savedCatalogue.name}" saved.`);

    if (authUser?.id) {
      void reloadSupabaseCatalogues();
      return;
    }

    saveCatalogueRecord(merchantBusinessId, displayBusinessName, savedCatalogue)
      .then((persisted) => {
        setCatalogues((prev) => {
          const next = upsertCatalogueList(prev, persisted);
          saveCatalogues(next);
          return next;
        });
      })
      .catch(() => {});
  };

  const handleDeleteCatalogueFromEditor = async (catalogueId: string) => {
    if (!authUser?.id) {
      const res = await bulkDeleteCatalogues(merchantBusinessId, [catalogueId]);
      setCatalogues(res.catalogues);
      saveCatalogues(res.catalogues);
      setNoticeMessage('Catalogue deleted.');
      return { ok: true };
    }

    const res = await deleteMerchantCatalogues([catalogueId]);
    if (!res.ok) {
      return { ok: false, error: res.error || 'Could not delete catalogue.' };
    }
    setCatalogues((prev) => prev.filter((c) => c.id !== catalogueId));
    setNoticeMessage('Catalogue deleted.');
    return { ok: true };
  };

  if (editorSession) {
    return (
      <CatalogueEditor
        initialCatalogue={editorSession.catalogue}
        isNew={editorSession.isNew}
        isSupabaseAuthenticated={Boolean(authUser?.id)}
        defaultCurrency={companyDetails.currency || 'INR'}
        businessId={merchantBusinessId}
        availableLabels={labels}
        onCreateLabel={handleCreateLabel}
        onBack={() => {
          setEditorSession(null);
          if (authUser?.id) void reloadSupabaseCatalogues();
        }}
        onTitleUpdated={handleTitleUpdatedInEditor}
        onSaveCatalogue={handleSaveCatalogueFromEditor}
        onDeleteCatalogue={handleDeleteCatalogueFromEditor}
        onCatalogueReloaded={(reloaded) =>
          setCatalogues((prev) => upsertCatalogueList(prev, reloaded))
        }
        onViewPaymentLinks={() => {
          setEditorSession(null);
          setPaymentInitialView('links');
          setActiveMenuSection('payment-dashboard');
        }}
      />
    );
  }

  if (isCompanyProfileOpen) {
    return (
      <CompanyProfilePage
        companyDetails={companyDetails}
        activeWorkspace={activeWorkspace}
        onUpdateCompanyDetails={setCompanyDetails}
        onBack={() => setIsCompanyProfileOpen(false)}
      />
    );
  }

  if (activeMenuSection === 'settings') {
    return (
      <SettingsPage
        companyDetails={companyDetails}
        activeWorkspace={activeWorkspace}
        onUpdateCompanyDetails={setCompanyDetails}
        onBackToDashboard={() => setActiveMenuSection(null)}
        onLogout={onSignOut}
      />
    );
  }

  if (activeMenuSection === 'payment-dashboard') {
    return (
      <PaymentDashboardPage
        businessId={merchantBusinessId}
        businessName={displayBusinessName}
        currency={companyDetails.currency || 'INR'}
        catalogues={catalogues}
        initialView={paymentInitialView}
        onBack={() => {
          setPaymentInitialView('overview');
          setActiveMenuSection(null);
        }}
      />
    );
  }

  if (activeMenuSection === 'select-catalogues') {
    return (
      <>
        <SelectCataloguesPage
          catalogues={catalogues}
          labels={labels}
          businessName={displayBusinessName}
          isBusy={isBulkBusy}
          onBack={() => setActiveMenuSection(null)}
          onPublishToHomepage={handleBulkPublish}
          onBulkAddLabels={handleBulkAddLabels}
          onBulkRemoveLabels={handleBulkRemoveLabels}
          onBulkDelete={handleBulkDeleteCatalogues}
          onOpenManageLabels={() => setIsManageLabelsOpen(true)}
          onOpenCreateLabel={() => setIsCreateLabelOpen(true)}
        />

        {noticeMessage && (
          <div
            role="status"
            className="fixed bottom-20 left-1/2 z-[75] flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center justify-between gap-3 rounded-2xl border border-[#00C6E8]/40 bg-[#0D1729]/95 px-4 py-3 text-xs sm:text-sm font-medium text-white shadow-2xl backdrop-blur-md"
          >
            <span className="min-w-0 flex-1">{noticeMessage}</span>
            <button
              type="button"
              onClick={() => setNoticeMessage(null)}
              aria-label="Dismiss notice"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#94A3B8] hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        <ManageLabelsModal
          isOpen={isManageLabelsOpen}
          labels={labels}
          catalogues={catalogues}
          onClose={() => setIsManageLabelsOpen(false)}
          onOpenCreateLabel={() => setIsCreateLabelOpen(true)}
          onOpenLabelDetails={(labelId) => {
            setIsManageLabelsOpen(false);
            setLabelDetailsId(labelId);
          }}
          onRenameLabel={handleRenameLabel}
          onDeleteLabel={handleDeleteLabel}
        />

        <LabelDetailsModal
          label={detailsLabel}
          catalogues={catalogues}
          onBackToManage={() => {
            setLabelDetailsId(null);
            setIsManageLabelsOpen(true);
          }}
          onClose={() => setLabelDetailsId(null)}
          onToggleCatalogueInLabel={handleToggleCatalogueInLabel}
        />

        <CreateLabelModal
          isOpen={isCreateLabelOpen}
          existingLabels={labels}
          onClose={() => setIsCreateLabelOpen(false)}
          onCreateLabel={handleCreateLabel}
        />
      </>
    );
  }

  if (activeMenuSection === 'kivosell-web') {
    return (
      <MerchantPortalPage
        authUser={authUser ?? null}
        merchantBusinessId={merchantBusinessId}
        businessName={displayBusinessName}
        merchantOwnerName={companyDetails.name}
        merchantPhone={companyDetails.mobileNumber || phoneNumber}
        companyDetails={companyDetails}
        catalogues={catalogues}
        onWorkspaceRefresh={refreshCompanyAndTeamContext}
        onBackToMobileDashboard={() => {
          setActiveMenuSection(null);
          if (authUser?.id) {
            void reloadSupabaseCatalogues();
            void refreshCompanyAndTeamContext();
          }
        }}
        onUpdateCompanyDetails={(patch) =>
          setCompanyDetails((prev) => ({ ...prev, ...patch }))
        }
        onSignOut={onSignOut}
      />
    );
  }

  if (!activeMenuSection && activeTab === 'orders') {
    return (
      <>
        <OrdersPage onBack={() => setActiveTab('catalogues')} />
        <DashboardBottomNav
          activeTab={activeTab}
          onSelectTab={(tab) => {
            setActiveMenuSection(null);
            setActiveTab(tab);
          }}
        />
      </>
    );
  }

  if (!activeMenuSection && activeTab === 'store') {
    return (
      <>
        <StorePage
          isSupabaseAuthenticated={Boolean(authUser?.id)}
          companyDetails={companyDetails}
          catalogues={catalogues}
          onUpdateCompanyDetails={setCompanyDetails}
          onSyncPublishedCatalogues={handleSyncPublishedFromStore}
          onBack={() => {
            setActiveTab('catalogues');
            if (authUser?.id) {
              void refreshCompanyAndTeamContext();
            }
          }}
        />
        <DashboardBottomNav
          activeTab={activeTab}
          onSelectTab={(tab) => {
            setActiveMenuSection(null);
            setActiveTab(tab);
          }}
        />
      </>
    );
  }

  if (
    authUser?.id &&
    !hasResolvedWorkspaceContext &&
    (inviteFlowActive || pendingInvites.length > 0)
  ) {
    return (
      <div className="relative flex min-h-dvh w-full flex-col items-center justify-center bg-[#050B18] px-4 text-white">
        <div className="w-full max-w-md rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-6 text-center shadow-[0_24px_80px_-20px_rgba(2,8,23,0.95)]">
          <div className="mb-5 flex justify-center">
            <KivoSellLogo size="md" showWordmark />
          </div>
          <Loader2
            className="mx-auto h-7 w-7 animate-spin text-[#00C6E8]"
            aria-hidden="true"
          />
          <p className="mt-3 font-display text-lg font-bold text-white">
            Checking Team Invitation
          </p>
          <p className="mt-1 text-xs sm:text-sm text-[#94A3B8]">
            Verifying pending invitations for{' '}
            <span className="font-semibold text-white">
              {authUser.email || 'your account'}
            </span>
            ...
          </p>
        </div>
      </div>
    );
  }

  if (
    authUser?.id &&
    hasResolvedWorkspaceContext &&
    !activeWorkspace &&
    (pendingInvites.length > 0 ||
      inviteFlowActive ||
      Boolean(inviteUrlError) ||
      Boolean(pendingInvitesError))
  ) {
    return (
      <div className="relative flex min-h-dvh w-full flex-col overflow-x-hidden bg-[#050B18] text-white">
        <div
          className="pointer-events-none fixed inset-0 overflow-hidden"
          aria-hidden="true"
        >
          <div className="absolute -top-44 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-gradient-to-b from-[#1261FF]/18 via-[#00C6E8]/8 to-transparent blur-3xl" />
        </div>

        <header className="pt-safe sticky top-0 z-20 border-b border-[#152544] bg-[#081020]/95 backdrop-blur-md">
          <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <KivoSellLogo size="md" showWordmark />
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#1B2E52] bg-[#0D1729] px-3 text-xs font-semibold text-[#CBD5E1] transition-colors hover:border-rose-500/45 hover:text-rose-200"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </header>

        <main className="relative z-10 mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-4 py-8 sm:px-6">
          <div className="space-y-5 rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5 shadow-[0_24px_80px_-20px_rgba(2,8,23,0.95)] sm:p-7">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#00C6E8]/35 bg-[#00C6E8]/15 text-[#00C6E8]">
                <UserPlus className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="font-display text-lg sm:text-xl font-bold text-white">
                  Team Invitation
                </h1>
                <p className="mt-1 text-xs sm:text-sm text-[#94A3B8]">
                  Signed in as{' '}
                  <span className="font-semibold text-white">
                    {authUser.email || 'Authenticated User'}
                  </span>
                  . Review and accept an invitation below to join that company
                  workspace.
                </p>
              </div>
            </div>

            {inviteUrlError && (
              <div
                role="alert"
                className="rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs sm:text-sm text-amber-200"
              >
                {inviteUrlError}
              </div>
            )}

            {pendingInvitesError && (
              <div
                role="alert"
                className="rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs sm:text-sm text-rose-200"
              >
                {pendingInvitesError}
              </div>
            )}

            {pendingInvites.length > 0 ? (
              <div className="space-y-3">
                {pendingInvites.map((invite) => {
                  const isAccepting = acceptingInviteId === invite.id;
                  return (
                    <div
                      key={invite.id}
                      className="rounded-2xl border border-[#00C6E8]/40 bg-[#081020] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-display text-base font-bold text-white truncate">
                            {invite.companyName}
                          </p>
                          <p className="mt-0.5 text-xs text-[#94A3B8]">
                            Company #{invite.companyId} · Assigned Role:{' '}
                            <span className="font-semibold text-[#00C6E8]">
                              {invite.role}
                            </span>
                            {invite.invitedAt
                              ? ` · Invited ${invite.invitedAt}`
                              : ''}
                          </p>
                        </div>

                        <button
                          type="button"
                          disabled={Boolean(acceptingInviteId)}
                          onClick={() => void handleAcceptPendingInvite(invite)}
                          className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-4 text-xs sm:text-sm font-semibold text-white shadow-[0_10px_24px_-8px_rgba(0,198,232,0.55)] hover:brightness-110 disabled:opacity-50"
                        >
                          {isAccepting ? (
                            <>
                              <Loader2
                                className="h-4 w-4 animate-spin"
                                aria-hidden="true"
                              />
                              <span>Accepting...</span>
                            </>
                          ) : (
                            <>
                              <Check className="h-4 w-4" aria-hidden="true" />
                              <span>Accept Invitation</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-3 rounded-2xl border border-[#1B2E52] bg-[#081020] p-4 text-center">
                <p className="text-xs sm:text-sm text-[#CBD5E1]">
                  No pending team invitation was found for{' '}
                  <span className="font-semibold text-white">
                    {authUser.email || 'this account'}
                  </span>
                  . The invitation may have expired, been revoked, or been sent
                  to a different email address.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    disabled={isRefreshingInvites}
                    onClick={async () => {
                      setIsRefreshingInvites(true);
                      await refreshCompanyAndTeamContext();
                      setIsRefreshingInvites(false);
                    }}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#1B2E52] bg-[#0D1729] px-3.5 text-xs font-semibold text-[#00C6E8] hover:border-[#00C6E8]/50 disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${isRefreshingInvites ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                    <span>Refresh Invitations</span>
                  </button>
                </div>
              </div>
            )}

            {inviteFlowActive && (
              <form
                onSubmit={handleSaveInviteAccountPassword}
                noValidate
                className="space-y-3 rounded-2xl border border-[#1B2E52] bg-[#081020]/85 p-4"
              >
                <div className="flex items-center gap-2">
                  <Lock className="h-4 w-4 text-[#00C6E8]" aria-hidden="true" />
                  <p className="text-xs font-bold text-white">
                    Set Account Password (Optional)
                  </p>
                </div>
                <p className="text-[11px] leading-relaxed text-[#94A3B8]">
                  If you arrived from an email invitation link, set a password
                  here so you can also sign in with Email &amp; Password later.
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <input
                    type="password"
                    autoComplete="new-password"
                    placeholder="New password (min 6 chars)"
                    value={invitePassword}
                    disabled={invitePasswordSaving}
                    onChange={(e) => {
                      setInvitePassword(e.target.value);
                      if (invitePasswordError) setInvitePasswordError(null);
                      if (invitePasswordNotice) setInvitePasswordNotice(null);
                    }}
                    className="h-10 rounded-xl border border-[#1B2E52] bg-[#0D1729] px-3 text-xs text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                  />
                  <input
                    type="password"
                    autoComplete="new-password"
                    placeholder="Confirm password"
                    value={inviteConfirmPassword}
                    disabled={invitePasswordSaving}
                    onChange={(e) => {
                      setInviteConfirmPassword(e.target.value);
                      if (invitePasswordError) setInvitePasswordError(null);
                      if (invitePasswordNotice) setInvitePasswordNotice(null);
                    }}
                    className="h-10 rounded-xl border border-[#1B2E52] bg-[#0D1729] px-3 text-xs text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                  />
                </div>
                {invitePasswordError && (
                  <p role="alert" className="text-xs font-medium text-rose-300">
                    {invitePasswordError}
                  </p>
                )}
                {invitePasswordNotice && (
                  <p
                    role="status"
                    className="text-xs font-medium text-emerald-300"
                  >
                    {invitePasswordNotice}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={invitePasswordSaving}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#1B2E52] bg-[#0D1729] px-3.5 text-xs font-semibold text-[#CBD5E1] hover:border-[#00C6E8]/50 hover:text-white disabled:opacity-50"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-[#00C6E8]" />
                  <span>
                    {invitePasswordSaving ? 'Saving Password...' : 'Save Password'}
                  </span>
                </button>
              </form>
            )}

            {noticeMessage && (
              <div
                role="status"
                className="rounded-xl border border-[#00C6E8]/40 bg-[#081020] px-3.5 py-2.5 text-xs font-medium text-white"
              >
                {noticeMessage}
              </div>
            )}
          </div>
        </main>
      </div>
    );
  }

  const activePlaceholder =
    activeTab === 'catalogues' ? null : PLACEHOLDER_SECTIONS[activeTab];
  const activeMenuPlaceholder = activeMenuSection
    ? MENU_PLACEHOLDER_SECTIONS[activeMenuSection]
    : null;

  return (
    <div className="relative flex min-h-dvh w-full flex-col overflow-x-hidden bg-[#050B18] text-white">
      {/* Subtle KivoSell dark navy & blue-cyan ambient glow */}
      <div
        className="pointer-events-none fixed inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <div className="absolute -top-44 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-gradient-to-b from-[#1261FF]/14 via-[#00C6E8]/8 to-transparent blur-3xl" />
      </div>

      {/* 1. Top Header */}
      <DashboardHeader
        businessName={displayBusinessName}
        totalCatalogues={catalogues.length}
        phoneNumber={phoneNumber}
        onboardingData={onboardingData}
        hasCompletedOnboarding={hasCompletedOnboarding}
        isSearchOpen={isSearchOpen}
        searchQuery={searchQuery}
        pendingInvites={pendingInvites}
        acceptingInviteId={acceptingInviteId}
        workspaces={workspaces}
        activeCompanyId={activeWorkspace?.companyId ?? null}
        activeRole={activeWorkspace?.role}
        onToggleSearch={() => {
          setIsSearchOpen((prev) => {
            if (prev) setSearchQuery('');
            return !prev;
          });
        }}
        onSearchChange={setSearchQuery}
        onNotificationClick={() =>
          setNoticeMessage('Notifications — You are all caught up.')
        }
        onAcceptInvite={(invite) => void handleAcceptPendingInvite(invite)}
        onSwitchWorkspace={(companyId) => void handleSwitchWorkspace(companyId)}
        onSelectMenuOption={(section) => {
          setIsSearchOpen(false);
          if (section === 'manage-labels') {
            setActiveMenuSection(null);
            setActiveTab('catalogues');
            setIsManageLabelsOpen(true);
            return;
          }
          if (section === 'payment-dashboard') {
            setPaymentInitialView('overview');
          }
          setActiveMenuSection(section);
        }}
        onCompanyNameClick={() => {
          setIsSearchOpen(false);
          setIsCompanyProfileOpen(true);
        }}
      />

      {/* Main Scrollable Content */}
      <main className="relative z-10 mx-auto w-full max-w-5xl flex-1 px-4 pt-4 pb-40 sm:px-6 sm:pt-6">
        {activeMenuPlaceholder ? (
          <section className="mx-auto mt-4 max-w-xl rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-6 text-center shadow-[0_18px_50px_-20px_rgba(2,8,23,0.95)] sm:p-8">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#00C6E8]/30 bg-gradient-to-br from-[#1261FF]/20 to-[#00C6E8]/15 text-[#00C6E8]">
              <activeMenuPlaceholder.icon
                className="h-6 w-6"
                aria-hidden="true"
              />
            </div>

            <h2 className="mt-4 font-display text-xl sm:text-2xl font-bold text-white">
              {activeMenuPlaceholder.title}
            </h2>
            <p className="mt-2 text-sm sm:text-[15px] leading-relaxed text-[#94A3B8]">
              {activeMenuPlaceholder.description}
            </p>

            <button
              type="button"
              onClick={() => setActiveMenuSection(null)}
              className="mt-6 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-5 text-sm font-semibold text-white transition-transform active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to Dashboard</span>
            </button>
          </section>
        ) : activeTab === 'catalogues' ? (
          <div className="space-y-4 sm:space-y-5">
            {pendingInvites.length > 0 && (
              <section
                aria-label="Pending team invitations"
                className="space-y-2.5 rounded-2xl border border-[#00C6E8]/45 bg-[#0D1729]/95 p-3.5 shadow-[0_14px_36px_-18px_rgba(2,8,23,0.9)] sm:p-4"
              >
                <div className="flex items-center gap-2">
                  <UserPlus className="h-4 w-4 text-[#00C6E8]" aria-hidden="true" />
                  <h2 className="font-display text-xs sm:text-sm font-bold text-white">
                    Pending Team Invitation{pendingInvites.length > 1 ? 's' : ''} ({pendingInvites.length})
                  </h2>
                </div>
                <div className="space-y-2">
                  {pendingInvites.map((invite) => {
                    const isAccepting = acceptingInviteId === invite.id;
                    return (
                      <div
                        key={invite.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#1B2E52] bg-[#081020] px-3.5 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs sm:text-sm font-semibold text-white">
                            {invite.companyName}
                          </p>
                          <p className="text-[11px] sm:text-xs text-[#94A3B8]">
                            Company #{invite.companyId} · Role: {invite.role}
                            {invite.invitedAt ? ` · Invited ${invite.invitedAt}` : ''}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={Boolean(acceptingInviteId)}
                          onClick={() => void handleAcceptPendingInvite(invite)}
                          className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-3.5 text-xs font-semibold text-white hover:brightness-110 disabled:opacity-50"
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

            {workspaces.length > 1 && (
              <section
                aria-label="Company workspace switcher"
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#1B2E52] bg-[#0D1729]/95 px-3.5 py-2.5"
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#94A3B8]">
                  <Building2 className="h-3.5 w-3.5 text-[#00C6E8]" aria-hidden="true" />
                  <span>Workspace:</span>
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {workspaces.map((ws) => {
                    const isSelected = ws.companyId === activeWorkspace?.companyId;
                    return (
                      <button
                        key={ws.companyId}
                        type="button"
                        onClick={() => void handleSwitchWorkspace(ws.companyId)}
                        className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-colors ${
                          isSelected
                            ? 'bg-gradient-to-r from-[#1261FF] to-[#00C6E8] text-white'
                            : 'border border-[#1B2E52] bg-[#081020] text-[#CBD5E1] hover:border-[#00C6E8]/45 hover:text-white'
                        }`}
                      >
                        <span>
                          {ws.companyName} (#{ws.companyId} · {ws.role})
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* 2. Time Filter Tabs */}
            <div
              role="tablist"
              aria-label="Dashboard statistics timeframe"
              className="grid grid-cols-4 gap-1.5 rounded-2xl border border-[#1B2E52] bg-[#0D1729]/95 p-1.5"
            >
              {TIME_FILTERS.map((filter) => {
                const isSelected = activeFilter === filter.id;
                return (
                  <button
                    key={filter.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setActiveFilter(filter.id)}
                    className={`min-h-[40px] rounded-xl px-2 text-xs sm:text-sm font-semibold transition-[background-color,color,box-shadow] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] whitespace-nowrap ${
                      isSelected
                        ? 'bg-gradient-to-r from-[#1261FF] to-[#00C6E8] text-white shadow-[0_6px_18px_-6px_rgba(0,198,232,0.55)]'
                        : 'text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    {filter.label}
                  </button>
                );
              })}
            </div>

            {/* 3. Statistics Card (Visitors & Orders) */}
            <section
              aria-label="Performance statistics"
              className="grid grid-cols-2 divide-x divide-[#1B2E52] rounded-2xl border border-[#1B2E52] bg-[#0D1729]/95 shadow-[0_14px_36px_-18px_rgba(2,8,23,0.9)]"
            >
              <div className="flex flex-col justify-between p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm font-medium text-[#94A3B8]">
                    Visitors
                  </span>
                  <Eye
                    className="h-4 w-4 shrink-0 text-[#00C6E8]"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-2 font-display text-2xl sm:text-3xl font-bold tabular-nums text-white">
                  0
                </p>
              </div>

              <div className="flex flex-col justify-between p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm font-medium text-[#94A3B8]">
                    Orders
                  </span>
                  <ShoppingBag
                    className="h-4 w-4 shrink-0 text-[#00C6E8]"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-2 font-display text-2xl sm:text-3xl font-bold tabular-nums text-white">
                  0
                </p>
              </div>
            </section>

            {/* 3b. Catalogue Label Filter Row */}
            <section
              aria-label="Catalogue label filters"
              className="flex items-center gap-2 rounded-2xl border border-[#1B2E52] bg-[#0D1729]/95 px-2.5 py-2 shadow-[0_10px_28px_-16px_rgba(2,8,23,0.9)]"
            >
              <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
                <button
                  type="button"
                  onClick={() => setSelectedLabelId('all')}
                  aria-pressed={selectedLabelId === 'all'}
                  className={`inline-flex min-h-[38px] shrink-0 items-center rounded-xl px-3.5 text-xs sm:text-sm font-semibold transition-[background-color,color,box-shadow] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] ${
                    selectedLabelId === 'all'
                      ? 'bg-gradient-to-r from-[#1261FF] to-[#00C6E8] text-white shadow-[0_6px_18px_-6px_rgba(0,198,232,0.55)]'
                      : 'border border-[#1B2E52] bg-[#081020] text-[#CBD5E1] hover:border-[#00C6E8]/45 hover:text-white'
                  }`}
                >
                  All
                </button>

                {labels.map((label) => {
                  const isActive = selectedLabelId === label.id;
                  return (
                    <button
                      key={label.id}
                      type="button"
                      onClick={() => setSelectedLabelId(label.id)}
                      aria-pressed={isActive}
                      className={`inline-flex min-h-[38px] shrink-0 items-center rounded-xl px-3.5 text-xs sm:text-sm font-semibold transition-[background-color,color,box-shadow] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] ${
                        isActive
                          ? 'bg-gradient-to-r from-[#1261FF] to-[#00C6E8] text-white shadow-[0_6px_18px_-6px_rgba(0,198,232,0.55)]'
                          : 'border border-[#1B2E52] bg-[#081020] text-[#CBD5E1] hover:border-[#00C6E8]/45 hover:text-white'
                      }`}
                    >
                      {label.name}
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setIsCreateLabelOpen(true)}
                  className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl border border-dashed border-[#00C6E8]/45 bg-[#1261FF]/10 px-3 text-xs sm:text-sm font-semibold text-[#00C6E8] transition-colors hover:border-[#00C6E8] hover:bg-[#1261FF]/20 hover:text-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Create New Label</span>
                </button>
              </div>

              {/* Three-Dot Label Menu */}
              <div ref={labelMenuRef} className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setIsLabelMenuOpen((prev) => !prev)}
                  aria-label="Label options"
                  aria-expanded={isLabelMenuOpen}
                  aria-haspopup="menu"
                  className={`inline-flex h-10 w-10 items-center justify-center rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] ${
                    isLabelMenuOpen
                      ? 'bg-[#1261FF]/20 text-[#00C6E8]'
                      : 'text-[#94A3B8] hover:bg-[#12203A] hover:text-white'
                  }`}
                >
                  <MoreVertical className="h-4 w-4" aria-hidden="true" />
                </button>

                {isLabelMenuOpen && (
                  <div
                    role="menu"
                    aria-label="Catalogue label options"
                    className="absolute right-0 top-full z-40 mt-2 w-56 max-w-[calc(100vw-2rem)] rounded-2xl border border-[#1B2E52] bg-[#0D1729] p-1.5 shadow-[0_22px_50px_-12px_rgba(2,8,23,0.95)]"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setIsLabelMenuOpen(false);
                        setIsManageLabelsOpen(true);
                      }}
                      className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3.5 py-2 text-left text-sm font-medium text-white transition-colors hover:bg-[#142340] hover:text-[#00C6E8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8]"
                    >
                      <Tags
                        className="h-4 w-4 shrink-0 text-[#00C6E8]"
                        aria-hidden="true"
                      />
                      <span>Manage Catalogue Labels</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setIsLabelMenuOpen(false);
                        setIsCreateLabelOpen(true);
                      }}
                      className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3.5 py-2 text-left text-sm font-medium text-white transition-colors hover:bg-[#142340] hover:text-[#00C6E8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8]"
                    >
                      <Plus
                        className="h-4 w-4 shrink-0 text-[#00C6E8]"
                        aria-hidden="true"
                      />
                      <span>Create New Label</span>
                    </button>
                  </div>
                )}
              </div>
            </section>

            {/* 4. Premium Plan Banner */}
            <button
              type="button"
              onClick={() =>
                setNoticeMessage(
                  'KivoSell Premium Plan Trial — 14 days remaining. Plan upgrades coming soon.'
                )
              }
              className="group flex w-full items-center justify-between gap-3 rounded-2xl border border-[#1261FF]/40 bg-gradient-to-r from-[#0D1729] via-[#10203F] to-[#0B1933] px-4 py-3.5 text-left shadow-[0_12px_30px_-16px_rgba(18,97,255,0.45)] transition-[border-color,filter] duration-150 hover:border-[#00C6E8]/60 hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] sm:px-5 sm:py-4"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#1261FF]/25 to-[#00C6E8]/20 text-[#00C6E8]">
                  <Crown className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="font-display text-sm sm:text-[15px] font-bold text-white truncate">
                    KivoSell Premium Plan Trial
                  </p>
                  <p className="mt-0.5 text-xs sm:text-[13px] font-medium text-[#94A3B8] truncate">
                    14 days remaining in your free trial
                  </p>
                </div>
              </div>

              <ChevronRight
                className="h-5 w-5 shrink-0 text-[#00C6E8] transition-transform duration-150 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </button>

            {/* 5. Catalogue List */}
            <section aria-label="Catalogue list" className="pt-1">
              <div className="mb-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <h2 className="font-display text-base sm:text-lg font-bold tracking-tight text-white">
                    Catalogues
                  </h2>
                  <span className="text-xs font-medium tabular-nums text-[#94A3B8]">
                    {filteredCatalogues.length}{' '}
                    {filteredCatalogues.length === 1 ? 'item' : 'items'}
                  </span>
                </div>

                {catalogues.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveMenuSection('select-catalogues')}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#1B2E52] bg-[#0D1729] px-3 text-xs font-semibold text-[#00C6E8] transition-colors hover:border-[#00C6E8]/60 hover:text-cyan-200"
                  >
                    <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Select &amp; Share</span>
                  </button>
                )}
              </div>

              {filteredCatalogues.length > 0 ? (
                <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
                  {filteredCatalogues.map((catalogue) => (
                    <CatalogueCard
                      key={catalogue.id}
                      catalogue={catalogue}
                      labels={labels}
                      onOpenCatalogue={handleOpenExistingCatalogue}
                      onAssignLabels={(item) =>
                        setAssigningCatalogueId(item.id)
                      }
                      onShare={(item) => setSingleShareCatalogueId(item.id)}
                      onWhatsAppShare={(item) => setSingleShareCatalogueId(item.id)}
                    />
                  ))}
                </div>
              ) : catalogues.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#1E355E] bg-[#0D1729]/80 px-5 py-10 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#1B2E52] bg-[#081020] text-[#00C6E8]">
                    <BookOpen className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <p className="mt-3.5 font-display text-base sm:text-lg font-semibold text-white">
                    No catalogues yet
                  </p>
                  <p className="mx-auto mt-1 max-w-xs text-xs sm:text-sm leading-relaxed text-[#94A3B8]">
                    Tap the + button below to create your first digital product
                    catalogue.
                  </p>
                </div>
              ) : selectedLabel && !searchQuery.trim() ? (
                <div className="rounded-2xl border border-dashed border-[#1E355E] bg-[#0D1729]/85 px-5 py-9 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#1B2E52] bg-[#081020] text-[#00C6E8]">
                    <Tags className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <p className="mt-3.5 font-display text-base sm:text-lg font-semibold text-white">
                    No catalogues in &ldquo;{selectedLabel.name}&rdquo;
                  </p>
                  <p className="mx-auto mt-1 max-w-xs text-xs sm:text-sm leading-relaxed text-[#94A3B8]">
                    Assign existing catalogues to this label to see them here.
                  </p>
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setLabelDetailsId(selectedLabel.id)}
                      className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-4 text-xs sm:text-sm font-semibold text-white shadow-[0_8px_20px_-6px_rgba(0,198,232,0.55)] hover:brightness-110"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      <span>Assign Catalogues</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedLabelId('all')}
                      className="inline-flex min-h-[42px] items-center justify-center rounded-xl border border-[#1B2E52] bg-[#081020] px-4 text-xs sm:text-sm font-semibold text-[#CBD5E1] hover:text-white"
                    >
                      View All
                    </button>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-[#1B2E52] bg-[#0D1729]/95 px-5 py-8 text-center">
                  <p className="font-display text-base font-semibold text-white">
                    No matching catalogues
                  </p>
                  <p className="mt-1 text-sm text-[#94A3B8]">
                    Try a different search term or clear your filter.
                  </p>
                </div>
              )}
            </section>
          </div>
        ) : (
          activePlaceholder && (
            <section className="mx-auto mt-4 max-w-xl rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-6 text-center shadow-[0_18px_50px_-20px_rgba(2,8,23,0.95)] sm:p-8">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#00C6E8]/30 bg-gradient-to-br from-[#1261FF]/20 to-[#00C6E8]/15 text-[#00C6E8]">
                <activePlaceholder.icon
                  className="h-6 w-6"
                  aria-hidden="true"
                />
              </div>

              <h2 className="mt-4 font-display text-xl sm:text-2xl font-bold text-white">
                {activePlaceholder.title}
              </h2>
              <p className="mt-2 text-sm sm:text-[15px] leading-relaxed text-[#94A3B8]">
                {activePlaceholder.description}
              </p>

              <button
                type="button"
                onClick={() => setActiveTab('catalogues')}
                className="mt-6 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-5 text-sm font-semibold text-white transition-transform active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Back to Dashboard</span>
              </button>
            </section>
          )
        )}
      </main>

      {/* Lightweight Toast / Action Feedback */}
      {noticeMessage && (
        <div
          role="status"
          className="fixed bottom-[calc(9.25rem+env(safe-area-inset-bottom,0px))] left-1/2 z-40 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center justify-between gap-3 rounded-2xl border border-[#00C6E8]/40 bg-[#0D1729]/95 px-4 py-3 text-xs sm:text-sm font-medium text-white shadow-2xl backdrop-blur-md"
        >
          <span className="min-w-0 flex-1">{noticeMessage}</span>
          <button
            type="button"
            onClick={() => setNoticeMessage(null)}
            aria-label="Dismiss notice"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#94A3B8] hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* 6. Floating Support Button (Bottom-Left) */}
      <button
        type="button"
        onClick={() =>
          setNoticeMessage(
            'KivoSell Merchant Support — Help center and live support chat coming soon.'
          )
        }
        aria-label="Support"
        className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] left-4 z-30 inline-flex h-11 items-center gap-2 rounded-full border border-[#1E355E] bg-[#0D1729]/95 px-4 text-xs sm:text-sm font-semibold text-white shadow-[0_10px_28px_-8px_rgba(2,8,23,0.9)] backdrop-blur-md transition-[border-color,transform] duration-150 hover:border-[#00C6E8]/60 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] sm:left-8"
      >
        <Headset className="h-4 w-4 text-[#00C6E8]" aria-hidden="true" />
        <span>Support</span>
      </button>

      {/* 5b. Floating Circular + Create Catalogue Button (Bottom-Right) */}
      {activeTab === 'catalogues' && !activeMenuSection && (
        <button
          type="button"
          onClick={handleOpenNewCatalogue}
          aria-label="Create new catalogue"
          className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] right-4 z-30 inline-flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-r from-[#1261FF] to-[#00C6E8] text-white shadow-[0_12px_32px_-6px_rgba(0,198,232,0.65)] transition-[transform,filter] duration-150 hover:brightness-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#050B18] sm:right-8"
        >
          <Plus className="h-6 w-6" aria-hidden="true" />
        </button>
      )}

      {/* 7. Fixed Bottom Navigation Bar (Learn, Catalogues, Orders, Store, Referral) */}
      <DashboardBottomNav
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveMenuSection(null);
          setActiveTab(tab);
        }}
      />

      {/* Catalogue Labels Management Modal */}
      <ManageLabelsModal
        isOpen={isManageLabelsOpen}
        labels={labels}
        catalogues={catalogues}
        onClose={() => setIsManageLabelsOpen(false)}
        onOpenCreateLabel={() => setIsCreateLabelOpen(true)}
        onOpenLabelDetails={(labelId) => {
          setIsManageLabelsOpen(false);
          setLabelDetailsId(labelId);
        }}
        onRenameLabel={handleRenameLabel}
        onDeleteLabel={handleDeleteLabel}
      />

      {/* Label Details Modal (Search + Assigned + Add Catalogues) */}
      <LabelDetailsModal
        label={detailsLabel}
        catalogues={catalogues}
        onBackToManage={() => {
          setLabelDetailsId(null);
          setIsManageLabelsOpen(true);
        }}
        onClose={() => setLabelDetailsId(null)}
        onToggleCatalogueInLabel={handleToggleCatalogueInLabel}
      />

      {/* Assign Labels to Single Catalogue Modal */}
      <AssignCatalogueLabelsModal
        catalogue={assigningCatalogue}
        labels={labels}
        onClose={() => setAssigningCatalogueId(null)}
        onSaveLabels={handleSaveCatalogueLabels}
        onOpenCreateLabel={() => setIsCreateLabelOpen(true)}
      />

      {/* Create New Label Modal */}
      <CreateLabelModal
        isOpen={isCreateLabelOpen}
        existingLabels={labels}
        onClose={() => setIsCreateLabelOpen(false)}
        onCreateLabel={handleCreateLabel}
      />

      {/* Single Catalogue Real Public Share Sheet */}
      <BulkShareSheet
        isOpen={Boolean(singleShareCatalogueId)}
        selectedCatalogues={
          singleShareCatalogueId
            ? catalogues.filter((cat) => cat.id === singleShareCatalogueId)
            : []
        }
        businessName={displayBusinessName}
        onRemoveCatalogue={() => setSingleShareCatalogueId(null)}
        onClose={() => setSingleShareCatalogueId(null)}
      />
    </div>
  );
}

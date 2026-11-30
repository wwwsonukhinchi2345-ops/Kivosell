import {
  ArrowLeft,
  ArrowUpDown,
  BookOpen,
  Calendar,
  Check,
  CheckSquare,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  FolderOpen,
  Globe,
  Image as ImageIcon,
  MoreVertical,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Share2,
  Square,
  Tag,
  Tags,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type {
  Catalogue,
  CatalogueLabel,
  CatalogueVisibility,
} from '../../../types/portal';
import { formatCatalogueDate } from '../../../utils/catalogueStorage';
import { BulkLabelModal } from '../../catalogues/BulkLabelModal';
import { EditCatalogueTitleDialog } from '../../dashboard/EditCatalogueTitleDialog';
import {
  CatalogueFormModal,
  type CatalogueFormValues,
} from './CatalogueFormModal';
import {
  ChangeCoverImageModal,
  DeleteCatalogueConfirmModal,
  PortalShareCatalogueModal,
} from './PortalCatalogueModals';

export type CatalogueSortOption = 'recent' | 'name' | 'products';
export type VisibilityFilterOption = 'all' | CatalogueVisibility;

interface PortalCataloguesWorkspaceProps {
  businessName: string;
  catalogues: Catalogue[];
  labels: CatalogueLabel[];
  selectedLabelId: string;
  onSelectLabelFilter: (labelId: string) => void;
  onCreateCatalogue: (values: CatalogueFormValues) => Catalogue | Promise<Catalogue>;
  onUpdateCatalogue: (
    catalogueId: string,
    updater: (cat: Catalogue) => Catalogue
  ) => void;
  onDuplicateCatalogue: (catalogueId: string) => Catalogue | Promise<Catalogue>;
  onDeleteCatalogues: (catalogueIds: string[]) => void;
  onBulkPublish: (catalogueIds: string[], publish: boolean) => void;
  onBulkAddLabels: (catalogueIds: string[], labelIds: string[]) => void;
  onBulkRemoveLabels: (catalogueIds: string[], labelIds: string[]) => void;
  onOpenCreateLabel: () => void;
  onOpenManageLabels: () => void;
  onRefreshFromStorage: () => void;
  onNotify: (message: string) => void;
  onOpenProductsForCatalogue?: (catalogueId: string, openAddForm?: boolean) => void;
}

export function PortalCataloguesWorkspace({
  businessName,
  catalogues,
  labels,
  selectedLabelId,
  onSelectLabelFilter,
  onCreateCatalogue,
  onUpdateCatalogue,
  onDuplicateCatalogue,
  onDeleteCatalogues,
  onBulkPublish,
  onBulkAddLabels,
  onBulkRemoveLabels,
  onOpenCreateLabel,
  onOpenManageLabels,
  onRefreshFromStorage,
  onNotify,
  onOpenProductsForCatalogue,
}: PortalCataloguesWorkspaceProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [visibilityFilter, setVisibilityFilter] =
    useState<VisibilityFilterOption>('all');
  const [sortBy, setSortBy] = useState<CatalogueSortOption>('recent');

  const [activeCatalogueId, setActiveCatalogueId] = useState<string | null>(
    null
  );
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Row & Details dropdown menus
  const [openRowMenuId, setOpenRowMenuId] = useState<string | null>(null);
  const [isDetailsMenuOpen, setIsDetailsMenuOpen] = useState(false);
  const rowMenuContainerRef = useRef<HTMLDivElement | null>(null);
  const detailsMenuRef = useRef<HTMLDivElement | null>(null);

  // Modals
  const [formModalState, setFormModalState] = useState<{
    isOpen: boolean;
    mode: 'create' | 'edit';
    targetCatalogue: Catalogue | null;
  }>({ isOpen: false, mode: 'create', targetCatalogue: null });
  const [titleEditTarget, setTitleEditTarget] = useState<Catalogue | null>(null);
  const [coverEditTarget, setCoverEditTarget] = useState<Catalogue | null>(null);
  const [deleteTargets, setDeleteTargets] = useState<Catalogue[]>([]);
  const [shareTargets, setShareTargets] = useState<Catalogue[]>([]);
  const [bulkLabelMode, setBulkLabelMode] = useState<'add' | 'remove' | null>(
    null
  );

  // Clean stale active/selected IDs if catalogues change
  useEffect(() => {
    const idSet = new Set(catalogues.map((cat) => cat.id));
    setSelectedIds((prev) => prev.filter((id) => idSet.has(id)));
    setActiveCatalogueId((prev) => (prev && idSet.has(prev) ? prev : null));
  }, [catalogues]);

  useEffect(() => {
    if (!openRowMenuId && !isDetailsMenuOpen) return;
    const handleOutside = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node;
      if (
        rowMenuContainerRef.current &&
        !rowMenuContainerRef.current.contains(target)
      ) {
        setOpenRowMenuId(null);
      }
      if (detailsMenuRef.current && !detailsMenuRef.current.contains(target)) {
        setIsDetailsMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenRowMenuId(null);
        setIsDetailsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [openRowMenuId, isDetailsMenuOpen]);

  const labelMap = useMemo(
    () => new Map(labels.map((lbl) => [lbl.id, lbl])),
    [labels]
  );

  const activeLabelObj =
    selectedLabelId !== 'all' ? labelMap.get(selectedLabelId) ?? null : null;

  const filteredCatalogues = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = catalogues.filter((cat) => {
      const vis: CatalogueVisibility =
        cat.visibility === 'draft' ? 'draft' : 'published';
      const matchesVisibility =
        visibilityFilter === 'all' || vis === visibilityFilter;
      const matchesLabel =
        selectedLabelId === 'all' ||
        Boolean(cat.labelIds?.includes(selectedLabelId));
      const matchesSearch =
        !q ||
        cat.name.toLowerCase().includes(q) ||
        (cat.description ?? '').toLowerCase().includes(q);
      return matchesVisibility && matchesLabel && matchesSearch;
    });

    if (sortBy === 'name') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    if (sortBy === 'products') {
      return [...list].sort((a, b) => b.productCount - a.productCount);
    }
    return list;
  }, [catalogues, searchQuery, visibilityFilter, selectedLabelId, sortBy]);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const selectedCatalogues = useMemo(
    () => catalogues.filter((cat) => selectedSet.has(cat.id)),
    [catalogues, selectedSet]
  );

  const activeCatalogue = useMemo(
    () => catalogues.find((cat) => cat.id === activeCatalogueId) ?? null,
    [catalogues, activeCatalogueId]
  );

  const areAllFilteredSelected =
    filteredCatalogues.length > 0 &&
    filteredCatalogues.every((cat) => selectedSet.has(cat.id));

  const toggleCatalogueSelection = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectAllFiltered = () => {
    setIsSelectionMode(true);
    if (areAllFilteredSelected) {
      const visibleIds = new Set(filteredCatalogues.map((c) => c.id));
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.has(id)));
      return;
    }
    setSelectedIds((prev) => {
      const merged = new Set(prev);
      for (const cat of filteredCatalogues) merged.add(cat.id);
      return Array.from(merged);
    });
  };

  const handleDeselectAll = () => {
    setSelectedIds([]);
    setIsSelectionMode(false);
  };

  const handleTogglePublish = (cat: Catalogue) => {
    const nextVisibility: CatalogueVisibility =
      cat.visibility === 'draft' ? 'published' : 'draft';
    onUpdateCatalogue(cat.id, (prev) => ({
      ...prev,
      visibility: nextVisibility,
      isPublishedToHomepage: nextVisibility === 'published',
      lastOpenedDate: formatCatalogueDate(),
    }));
    onNotify(
      nextVisibility === 'published'
        ? `"${cat.name}" published to your KivoSell Store.`
        : `"${cat.name}" moved to Draft.`
    );
  };

  const renderActionMenu = (cat: Catalogue, alignRight = true) => (
    <div
      role="menu"
      aria-label={`Actions for ${cat.name}`}
      className={`absolute ${
        alignRight ? 'right-0' : 'left-0'
      } top-full z-40 mt-1.5 w-56 rounded-2xl border border-[#1E2D47] bg-[#0D1729] p-1.5 shadow-[0_24px_60px_-14px_rgba(2,6,23,0.95)]`}
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        role="menuitem"
        onClick={() => {
          setOpenRowMenuId(null);
          setIsDetailsMenuOpen(false);
          setActiveCatalogueId(cat.id);
        }}
        className="flex min-h-[38px] w-full items-center gap-2.5 rounded-xl px-3 py-1.5 text-left text-xs font-medium text-white hover:bg-[#101C32] hover:text-[#00C6E8]"
      >
        <FolderOpen className="h-3.5 w-3.5 text-[#00C6E8]" aria-hidden="true" />
        <span>Open Catalogue</span>
      </button>

      <button
        type="button"
        role="menuitem"
        onClick={() => {
          setOpenRowMenuId(null);
          setIsDetailsMenuOpen(false);
          setTitleEditTarget(cat);
        }}
        className="flex min-h-[38px] w-full items-center gap-2.5 rounded-xl px-3 py-1.5 text-left text-xs font-medium text-white hover:bg-[#101C32] hover:text-[#00C6E8]"
      >
        <Pencil className="h-3.5 w-3.5 text-[#00C6E8]" aria-hidden="true" />
        <span>Edit Catalogue Title</span>
      </button>

      <button
        type="button"
        role="menuitem"
        onClick={() => {
          setOpenRowMenuId(null);
          setIsDetailsMenuOpen(false);
          setFormModalState({
            isOpen: true,
            mode: 'edit',
            targetCatalogue: cat,
          });
        }}
        className="flex min-h-[38px] w-full items-center gap-2.5 rounded-xl px-3 py-1.5 text-left text-xs font-medium text-white hover:bg-[#101C32] hover:text-[#00C6E8]"
      >
        <Edit3 className="h-3.5 w-3.5 text-[#00C6E8]" aria-hidden="true" />
        <span>Edit Catalogue Details</span>
      </button>

      <button
        type="button"
        role="menuitem"
        onClick={() => {
          setOpenRowMenuId(null);
          setIsDetailsMenuOpen(false);
          setCoverEditTarget(cat);
        }}
        className="flex min-h-[38px] w-full items-center gap-2.5 rounded-xl px-3 py-1.5 text-left text-xs font-medium text-white hover:bg-[#101C32] hover:text-[#00C6E8]"
      >
        <ImageIcon className="h-3.5 w-3.5 text-[#00C6E8]" aria-hidden="true" />
        <span>Change Cover Image</span>
      </button>

      <button
        type="button"
        role="menuitem"
        onClick={() => {
          setOpenRowMenuId(null);
          setIsDetailsMenuOpen(false);
          handleTogglePublish(cat);
        }}
        className="flex min-h-[38px] w-full items-center gap-2.5 rounded-xl px-3 py-1.5 text-left text-xs font-medium text-white hover:bg-[#101C32] hover:text-[#00C6E8]"
      >
        {cat.visibility === 'draft' ? (
          <>
            <Eye className="h-3.5 w-3.5 text-[#00C6E8]" aria-hidden="true" />
            <span>Publish</span>
          </>
        ) : (
          <>
            <EyeOff className="h-3.5 w-3.5 text-[#00C6E8]" aria-hidden="true" />
            <span>Unpublish</span>
          </>
        )}
      </button>

      <button
        type="button"
        role="menuitem"
        onClick={async () => {
          setOpenRowMenuId(null);
          setIsDetailsMenuOpen(false);
          const copy = await Promise.resolve(onDuplicateCatalogue(cat.id));
          if (copy?.id) {
            setActiveCatalogueId(copy.id);
          }
        }}
        className="flex min-h-[38px] w-full items-center gap-2.5 rounded-xl px-3 py-1.5 text-left text-xs font-medium text-white hover:bg-[#101C32] hover:text-[#00C6E8]"
      >
        <Copy className="h-3.5 w-3.5 text-[#00C6E8]" aria-hidden="true" />
        <span>Duplicate Catalogue</span>
      </button>

      <button
        type="button"
        role="menuitem"
        onClick={() => {
          setOpenRowMenuId(null);
          setIsDetailsMenuOpen(false);
          setShareTargets([cat]);
        }}
        className="flex min-h-[38px] w-full items-center gap-2.5 rounded-xl px-3 py-1.5 text-left text-xs font-medium text-white hover:bg-[#101C32] hover:text-[#00C6E8]"
      >
        <Share2 className="h-3.5 w-3.5 text-[#00C6E8]" aria-hidden="true" />
        <span>Share Catalogue</span>
      </button>

      <div className="my-1 border-t border-[#1E2D47]" />

      <button
        type="button"
        role="menuitem"
        onClick={() => {
          setOpenRowMenuId(null);
          setIsDetailsMenuOpen(false);
          setDeleteTargets([cat]);
        }}
        className="flex min-h-[38px] w-full items-center gap-2.5 rounded-xl px-3 py-1.5 text-left text-xs font-medium text-rose-300 hover:bg-rose-950/50 hover:text-rose-200"
      >
        <Trash2 className="h-3.5 w-3.5 text-rose-400" aria-hidden="true" />
        <span>Delete Catalogue</span>
      </button>
    </div>
  );

  const showCheckboxes = isSelectionMode || selectedIds.length > 0;
  const activeCatalogueLabels = (activeCatalogue?.labelIds ?? [])
    .map((id) => labelMap.get(id))
    .filter((lbl): lbl is CatalogueLabel => Boolean(lbl));

  return (
    <div className="space-y-5">
      {/* Top Toolbar */}
      <section
        aria-label="Catalogue workspace toolbar"
        className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-4 sm:p-5"
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#94A3B8]">
              <span>Merchant Web Portal</span>
              <span className="mx-1.5" aria-hidden="true">
                /
              </span>
              <span className="text-[#00C6E8]">
                {activeLabelObj ? activeLabelObj.name : 'All Catalogues'}
              </span>
            </p>
            <div className="mt-1 flex flex-wrap items-baseline gap-2.5">
              <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white">
                {activeLabelObj ? activeLabelObj.name : 'All Catalogues'}
              </h1>
              <span className="text-xs sm:text-sm font-medium tabular-nums text-[#94A3B8]">
                {filteredCatalogues.length}{' '}
                {filteredCatalogues.length === 1 ? 'catalogue' : 'catalogues'}
                {filteredCatalogues.length !== catalogues.length &&
                  ` of ${catalogues.length} total`}
              </span>
            </div>
          </div>

          {/* Primary Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onRefreshFromStorage();
                onNotify('Catalogue list refreshed.');
              }}
              aria-label="Refresh catalogues"
              title="Refresh list"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#1E2D47] bg-[#0D1729] text-[#CBD5E1] transition-colors hover:border-[#00C6E8]/50 hover:text-[#00C6E8]"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
            </button>

            {catalogues.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    if (isSelectionMode || selectedIds.length > 0) {
                      handleDeselectAll();
                    } else {
                      setIsSelectionMode(true);
                    }
                  }}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    showCheckboxes
                      ? 'border-[#00C6E8] bg-[#1261FF]/20 text-[#00C6E8]'
                      : 'border-[#1E2D47] bg-[#0D1729] text-[#CBD5E1] hover:border-[#00C6E8]/50 hover:text-white'
                  }`}
                >
                  <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{showCheckboxes ? 'Exit Select' : 'Select'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleSelectAllFiltered}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 text-xs font-semibold text-[#CBD5E1] transition-colors hover:border-[#00C6E8]/50 hover:text-white whitespace-nowrap"
                >
                  <span>
                    {areAllFilteredSelected ? 'Deselect All' : 'Select All'}
                  </span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() =>
                setFormModalState({
                  isOpen: true,
                  mode: 'create',
                  targetCatalogue: null,
                })
              }
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-4 text-xs sm:text-sm font-semibold text-white shadow-[0_8px_22px_-8px_rgba(0,198,232,0.55)] transition-all hover:brightness-110 active:scale-[0.985] whitespace-nowrap"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Create New Catalogue</span>
            </button>
          </div>
        </div>

        {/* Search, Visibility Filter, & Sort Row */}
        <div className="mt-4 flex flex-col gap-3 border-t border-[#1E2D47] pt-3.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search catalogues by title..."
              aria-label="Search catalogues"
              className="h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] pl-10 pr-8 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[#94A3B8] hover:text-white"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Visibility Segmented Filter */}
            <div
              role="group"
              aria-label="Filter by visibility"
              className="inline-flex items-center gap-1 rounded-xl border border-[#1E2D47] bg-[#050B18] p-1"
            >
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'published', label: 'Published' },
                  { id: 'draft', label: 'Draft' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setVisibilityFilter(tab.id)}
                  className={`min-h-[30px] rounded-lg px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    visibilityFilter === tab.id
                      ? 'bg-[#1261FF] text-white'
                      : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Sort Selector */}
            <div className="relative flex items-center">
              <ArrowUpDown
                className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[#00C6E8]"
                aria-hidden="true"
              />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as CatalogueSortOption)}
                aria-label="Sort catalogues"
                className="h-10 rounded-xl border border-[#1E2D47] bg-[#050B18] pl-8 pr-3 text-xs font-semibold text-white focus:border-[#00C6E8] focus:outline-none"
              >
                <option value="recent">Sort: Recently Updated</option>
                <option value="name">Sort: Name (A–Z)</option>
                <option value="products">Sort: Product Count</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* Bulk Action Toolbar (Shown whenever >= 1 catalogue is selected) */}
      {selectedIds.length > 0 && (
        <section
          aria-label="Bulk actions toolbar"
          className="flex flex-col gap-3 rounded-2xl border border-[#00C6E8]/45 bg-[#0D1729] p-4 shadow-lg xl:flex-row xl:items-center xl:justify-between"
        >
          <div className="flex items-center gap-3">
            <span className="font-display text-sm sm:text-base font-bold tabular-nums text-[#00C6E8]">
              {selectedIds.length}{' '}
              {selectedIds.length === 1
                ? 'Catalogue Selected'
                : 'Catalogues Selected'}
            </span>
            <button
              type="button"
              onClick={handleDeselectAll}
              className="text-xs font-semibold text-[#94A3B8] hover:text-white"
            >
              Deselect All
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShareTargets(selectedCatalogues)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-3.5 text-xs font-semibold text-white whitespace-nowrap"
            >
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Share Selected Catalogues</span>
            </button>

            <button
              type="button"
              onClick={() => onBulkPublish(selectedIds, true)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#1E2D47] bg-[#101C32] px-3 text-xs font-semibold text-white hover:border-[#00C6E8]/50 whitespace-nowrap"
            >
              <Globe className="h-3.5 w-3.5 text-[#00C6E8]" aria-hidden="true" />
              <span>Publish to Store</span>
            </button>

            <button
              type="button"
              onClick={() => onBulkPublish(selectedIds, false)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#1E2D47] bg-[#101C32] px-3 text-xs font-semibold text-[#CBD5E1] hover:border-[#00C6E8]/50 hover:text-white whitespace-nowrap"
            >
              <EyeOff className="h-3.5 w-3.5 text-[#94A3B8]" aria-hidden="true" />
              <span>Mark Draft</span>
            </button>

            <button
              type="button"
              onClick={() => setBulkLabelMode('add')}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#1E2D47] bg-[#101C32] px-3 text-xs font-semibold text-white hover:border-[#00C6E8]/50 whitespace-nowrap"
            >
              <Tag className="h-3.5 w-3.5 text-[#00C6E8]" aria-hidden="true" />
              <span>Add Label</span>
            </button>

            <button
              type="button"
              onClick={() => setBulkLabelMode('remove')}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#1E2D47] bg-[#101C32] px-3 text-xs font-semibold text-white hover:border-[#00C6E8]/50 whitespace-nowrap"
            >
              <Tags className="h-3.5 w-3.5 text-[#00C6E8]" aria-hidden="true" />
              <span>Remove Label</span>
            </button>

            <button
              type="button"
              onClick={() => setDeleteTargets(selectedCatalogues)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-950/35 px-3 text-xs font-semibold text-rose-200 hover:bg-rose-950/60 whitespace-nowrap"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Delete Selected</span>
            </button>
          </div>
        </section>
      )}

      {/* Workspace Body: Middle Catalogue List + Main Details Content Area */}
      {catalogues.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-[#1E2D47] bg-[#101C32] px-6 py-16 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#1E2D47] bg-[#0D1729] text-[#00C6E8]">
            <BookOpen className="h-7 w-7" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-display text-lg sm:text-xl font-bold text-white">
            No catalogues yet
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-[#94A3B8]">
            Create your first catalogue to organize your products — such as
            Bucket, Mug, Plastic Products, or Steel Products.
          </p>
          <button
            type="button"
            onClick={() =>
              setFormModalState({
                isOpen: true,
                mode: 'create',
                targetCatalogue: null,
              })
            }
            className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-5 text-sm font-semibold text-white shadow-[0_8px_22px_-8px_rgba(0,198,232,0.55)] hover:brightness-110"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Create Catalogue</span>
          </button>
        </section>
      ) : (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12 items-start">
          {/* Middle Catalogue List */}
          <section
            aria-label="Catalogue list"
            className={`xl:col-span-5 rounded-2xl border border-[#1E2D47] bg-[#101C32] ${
              activeCatalogue ? 'hidden xl:block' : 'block'
            }`}
          >
            {filteredCatalogues.length === 0 ? (
              <div className="px-5 py-12 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#1E2D47] bg-[#0D1729] text-[#00C6E8]">
                  <Tag className="h-5 w-5" aria-hidden="true" />
                </div>
                <p className="mt-3 font-display text-base font-bold text-white">
                  {activeLabelObj
                    ? `No catalogues under "${activeLabelObj.name}"`
                    : 'No matching catalogues'}
                </p>
                <p className="mt-1 text-xs text-[#94A3B8]">
                  {activeLabelObj
                    ? 'Assign an existing catalogue or create a new catalogue with this label.'
                    : 'Try clearing your search query or switching visibility filters.'}
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setVisibilityFilter('all');
                      onSelectLabelFilter('all');
                    }}
                    className="inline-flex min-h-[38px] items-center rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 text-xs font-semibold text-[#CBD5E1] hover:text-white"
                  >
                    Show All Catalogues
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setFormModalState({
                        isOpen: true,
                        mode: 'create',
                        targetCatalogue: null,
                      })
                    }
                    className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-3.5 text-xs font-semibold text-white"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Create Catalogue</span>
                  </button>
                </div>
              </div>
            ) : (
              <div
                ref={rowMenuContainerRef}
                className="divide-y divide-[#1E2D47]"
              >
                {filteredCatalogues.map((cat) => {
                  const isActive = cat.id === activeCatalogueId;
                  const isChecked = selectedSet.has(cat.id);
                  const isDraft = cat.visibility === 'draft';
                  const isRowMenuOpen = openRowMenuId === cat.id;

                  return (
                    <div
                      key={cat.id}
                      onClick={() => setActiveCatalogueId(cat.id)}
                      className={`group relative flex cursor-pointer items-center gap-3 p-3.5 transition-colors first:rounded-t-2xl last:rounded-b-2xl ${
                        isActive
                          ? 'bg-[#0D1729] ring-1 ring-inset ring-[#00C6E8]/45'
                          : 'hover:bg-[#0D1729]/70'
                      }`}
                    >
                      {/* Selection Checkbox */}
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={isChecked}
                        aria-label={`Select ${cat.name}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setIsSelectionMode(true);
                          toggleCatalogueSelection(cat.id);
                        }}
                        className={`shrink-0 items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] ${
                          showCheckboxes
                            ? 'inline-flex h-9 w-9'
                            : 'hidden group-hover:inline-flex h-9 w-9'
                        }`}
                      >
                        {isChecked ? (
                          <span className="flex h-5 w-5 items-center justify-center rounded-md bg-gradient-to-r from-[#1261FF] to-[#00C6E8] text-white">
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          </span>
                        ) : (
                          <Square
                            className="h-5 w-5 text-[#64748B] hover:text-[#00C6E8]"
                            aria-hidden="true"
                          />
                        )}
                      </button>

                      {/* Cover Image */}
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#1E2D47] bg-[#050B18]">
                        {cat.coverImage ? (
                          <img
                            src={cat.coverImage}
                            alt={cat.name}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <BookOpen
                            className="h-5 w-5 text-[#00C6E8]"
                            aria-hidden="true"
                          />
                        )}
                      </div>

                      {/* Title & Metadata (Unboxed typography) */}
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-display text-sm font-bold text-white">
                          {cat.name}
                        </p>
                        <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs tabular-nums text-[#94A3B8]">
                          <span>
                            {cat.productCount}{' '}
                            {cat.productCount === 1 ? 'product' : 'products'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{cat.lastOpenedDate}</span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              isDraft
                                ? 'font-semibold text-amber-300'
                                : 'font-semibold text-emerald-400'
                            }
                          >
                            {isDraft ? 'Draft' : 'Published'}
                          </span>
                        </p>
                      </div>

                      {/* Three-Dot Row Menu */}
                      <div className="relative shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setIsDetailsMenuOpen(false);
                            setOpenRowMenuId((prev) =>
                              prev === cat.id ? null : cat.id
                            );
                          }}
                          aria-label={`More actions for ${cat.name}`}
                          aria-expanded={isRowMenuOpen}
                          aria-haspopup="menu"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#94A3B8] hover:bg-[#101C32] hover:text-white"
                        >
                          <MoreVertical className="h-4 w-4" aria-hidden="true" />
                        </button>

                        {isRowMenuOpen && renderActionMenu(cat, true)}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Main Content Area: Catalogue Details Page */}
          <section
            aria-label="Catalogue details"
            className={`xl:col-span-7 ${
              activeCatalogue ? 'block' : 'hidden xl:block'
            }`}
          >
            {!activeCatalogue ? (
              <div className="rounded-2xl border border-[#1E2D47] bg-[#101C32] px-6 py-16 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#1E2D47] bg-[#0D1729] text-[#00C6E8]">
                  <FolderOpen className="h-6 w-6" aria-hidden="true" />
                </div>
                <h2 className="mt-4 font-display text-lg font-bold text-white">
                  Select a catalogue to view its products.
                </h2>
                <p className="mx-auto mt-1.5 max-w-md text-xs sm:text-sm text-[#94A3B8]">
                  Choose any catalogue from the list on the left to inspect its
                  cover image, visibility settings, labels, and product area.
                </p>
              </div>
            ) : (
              <div className="space-y-5 rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6">
                {/* Mobile Return to List */}
                <button
                  type="button"
                  onClick={() => setActiveCatalogueId(null)}
                  className="xl:hidden inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-xs font-semibold text-[#CBD5E1] hover:text-white"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Back to Catalogue List</span>
                </button>

                {/* Details Header */}
                <div className="flex flex-col gap-4 border-b border-[#1E2D47] pb-5 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex min-w-0 items-start gap-4">
                    <button
                      type="button"
                      onClick={() => setCoverEditTarget(activeCatalogue)}
                      title="Change Cover Image"
                      className="group relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#1E2D47] bg-[#050B18]"
                    >
                      {activeCatalogue.coverImage ? (
                        <img
                          src={activeCatalogue.coverImage}
                          alt={activeCatalogue.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <BookOpen
                          className="h-8 w-8 text-[#00C6E8]"
                          aria-hidden="true"
                        />
                      )}
                      <span className="absolute inset-0 flex items-center justify-center bg-[#020612]/65 opacity-0 transition-opacity group-hover:opacity-100">
                        <ImageIcon
                          className="h-5 w-5 text-white"
                          aria-hidden="true"
                        />
                      </span>
                    </button>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-xl sm:text-2xl font-bold text-white truncate">
                          {activeCatalogue.name}
                        </h2>
                        <span
                          className={`text-xs font-semibold ${
                            activeCatalogue.visibility === 'draft'
                              ? 'text-amber-300'
                              : 'text-emerald-400'
                          }`}
                        >
                          ·{' '}
                          {activeCatalogue.visibility === 'draft'
                            ? 'Draft'
                            : 'Published'}
                        </span>
                      </div>

                      {activeCatalogue.description && (
                        <p className="mt-1.5 text-sm leading-relaxed text-[#CBD5E1]">
                          {activeCatalogue.description}
                        </p>
                      )}

                      <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs tabular-nums text-[#94A3B8]">
                        <span className="font-semibold text-white">
                          {activeCatalogue.productCount}{' '}
                          {activeCatalogue.productCount === 1
                            ? 'Product'
                            : 'Products'}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                          Created{' '}
                          {activeCatalogue.createdAt ||
                            activeCatalogue.lastOpenedDate}
                        </span>
                        <span>Updated {activeCatalogue.lastOpenedDate}</span>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                        <span className="text-[#94A3B8]">Labels:</span>
                        {activeCatalogueLabels.length === 0 ? (
                          <span className="text-[#64748B]">None assigned</span>
                        ) : (
                          activeCatalogueLabels.map((lbl, idx) => (
                            <button
                              key={lbl.id}
                              type="button"
                              onClick={() => onSelectLabelFilter(lbl.id)}
                              className="font-semibold text-[#00C6E8] hover:underline"
                            >
                              {lbl.name}
                              {idx < activeCatalogueLabels.length - 1 ? ',' : ''}
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Edit & More Actions */}
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setFormModalState({
                          isOpen: true,
                          mode: 'edit',
                          targetCatalogue: activeCatalogue,
                        })
                      }
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-4 text-xs font-semibold text-white shadow-sm hover:brightness-110 whitespace-nowrap"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit Catalogue</span>
                    </button>

                    <div ref={detailsMenuRef} className="relative">
                      <button
                        type="button"
                        onClick={() => {
                          setOpenRowMenuId(null);
                          setIsDetailsMenuOpen((prev) => !prev);
                        }}
                        aria-label="More catalogue actions"
                        aria-expanded={isDetailsMenuOpen}
                        aria-haspopup="menu"
                        className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#1E2D47] bg-[#0D1729] text-[#CBD5E1] hover:border-[#00C6E8]/50 hover:text-white"
                      >
                        <MoreVertical className="h-4 w-4" aria-hidden="true" />
                      </button>

                      {isDetailsMenuOpen &&
                        renderActionMenu(activeCatalogue, true)}
                    </div>
                  </div>
                </div>

                {/* Quick Action Strip for Selected Catalogue */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleTogglePublish(activeCatalogue)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 text-xs font-semibold text-white hover:border-[#00C6E8]/50"
                  >
                    {activeCatalogue.visibility === 'draft' ? (
                      <>
                        <Eye
                          className="h-3.5 w-3.5 text-[#00C6E8]"
                          aria-hidden="true"
                        />
                        <span>Publish to Store</span>
                      </>
                    ) : (
                      <>
                        <EyeOff
                          className="h-3.5 w-3.5 text-amber-300"
                          aria-hidden="true"
                        />
                        <span>Move to Draft</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setShareTargets([activeCatalogue])}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 text-xs font-semibold text-white hover:border-[#00C6E8]/50"
                  >
                    <Share2
                      className="h-3.5 w-3.5 text-[#00C6E8]"
                      aria-hidden="true"
                    />
                    <span>Share Catalogue</span>
                  </button>

                  <button
                    type="button"
                    onClick={onOpenManageLabels}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 text-xs font-semibold text-white hover:border-[#00C6E8]/50"
                  >
                    <Tags
                      className="h-3.5 w-3.5 text-[#00C6E8]"
                      aria-hidden="true"
                    />
                    <span>Manage Labels</span>
                  </button>
                </div>

                {/* Product Area (Linked Phase 3 Products or Empty Catalogue State) */}
                {activeCatalogue.productCount > 0 ? (
                  <div className="rounded-2xl border border-[#1E2D47] bg-[#0D1729] p-4 sm:p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#1E2D47] pb-3">
                      <div>
                        <h3 className="font-display text-base font-bold text-white tabular-nums">
                          {activeCatalogue.productCount}{' '}
                          {activeCatalogue.productCount === 1
                            ? 'Product'
                            : 'Products'}{' '}
                          in this Catalogue
                        </h3>
                        <p className="text-xs text-[#94A3B8]">
                          Synced from your Product Management workspace.
                        </p>
                      </div>

                      {onOpenProductsForCatalogue && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              onOpenProductsForCatalogue(activeCatalogue.id, false)
                            }
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#1E2D47] bg-[#101C32] px-3 text-xs font-semibold text-[#00C6E8] hover:border-[#00C6E8]/50"
                          >
                            <span>Manage in Products</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onOpenProductsForCatalogue(activeCatalogue.id, true)
                            }
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-3 text-xs font-semibold text-white"
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Add Product</span>
                          </button>
                        </div>
                      )}
                    </div>

                    {Array.isArray(activeCatalogue.products) &&
                      activeCatalogue.products.length > 0 && (
                        <ul className="divide-y divide-[#1E2D47]">
                          {activeCatalogue.products.map((prod) => (
                            <li
                              key={prod.id}
                              className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#1E2D47] bg-[#050B18]">
                                  {prod.image ? (
                                    <img
                                      src={prod.image}
                                      alt={prod.name}
                                      referrerPolicy="no-referrer"
                                      className="h-full w-full object-cover"
                                    />
                                  ) : (
                                    <Package
                                      className="h-4 w-4 text-[#00C6E8]"
                                      aria-hidden="true"
                                    />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <p className="truncate text-xs sm:text-sm font-semibold text-white">
                                    {prod.name}
                                  </p>
                                  {prod.sku && (
                                    <p className="font-mono text-[11px] text-[#94A3B8]">
                                      SKU: {prod.sku}
                                    </p>
                                  )}
                                </div>
                              </div>

                              <div className="shrink-0 text-right tabular-nums">
                                <p className="text-xs sm:text-sm font-bold text-[#00C6E8]">
                                  ₹{prod.price.toLocaleString('en-IN')}
                                </p>
                                <p
                                  className={`text-[11px] font-semibold ${
                                    prod.inStock === false
                                      ? 'text-rose-400'
                                      : 'text-emerald-400'
                                  }`}
                                >
                                  {prod.inStock === false ? 'Out of Stock' : 'In Stock'}
                                </p>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-dashed border-[#1E2D47] bg-[#0D1729] px-5 py-12 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#1E2D47] bg-[#101C32] text-[#00C6E8]">
                      <Package className="h-6 w-6" aria-hidden="true" />
                    </div>
                    <h3 className="mt-3.5 font-display text-base font-bold text-white">
                      This catalogue is empty.
                    </h3>
                    <p className="mx-auto mt-1 max-w-md text-xs sm:text-sm text-[#94A3B8]">
                      Products can be added to this catalogue from the Product
                      Management module.
                    </p>
                    {onOpenProductsForCatalogue && (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenProductsForCatalogue(activeCatalogue.id, true)
                        }
                        className="mt-4 inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-4 text-xs font-semibold text-white"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Add Product to Catalogue</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Create / Edit Catalogue Details Modal */}
      <CatalogueFormModal
        isOpen={formModalState.isOpen}
        mode={formModalState.mode}
        initialCatalogue={formModalState.targetCatalogue}
        availableLabels={labels}
        defaultLabelId={selectedLabelId}
        onClose={() =>
          setFormModalState({
            isOpen: false,
            mode: 'create',
            targetCatalogue: null,
          })
        }
        onOpenCreateLabel={onOpenCreateLabel}
        onSubmit={async (values) => {
          if (formModalState.mode === 'create') {
            const created = await Promise.resolve(onCreateCatalogue(values));
            if (created?.id) {
              setActiveCatalogueId(created.id);
            }
          } else if (formModalState.targetCatalogue) {
            const targetId = formModalState.targetCatalogue.id;
            onUpdateCatalogue(targetId, (prev) => ({
              ...prev,
              name: values.title,
              description: values.description,
              coverImage: values.coverImage || undefined,
              visibility: values.visibility,
              isPublishedToHomepage: values.visibility === 'published',
              labelIds: values.labelIds,
              lastOpenedDate: formatCatalogueDate(),
            }));
            onNotify(`Catalogue "${values.title}" updated.`);
          }
          setFormModalState({
            isOpen: false,
            mode: 'create',
            targetCatalogue: null,
          });
        }}
      />

      {/* Quick Title Edit Dialog (Reused from existing components) */}
      <EditCatalogueTitleDialog
        isOpen={Boolean(titleEditTarget)}
        initialTitle={titleEditTarget?.name ?? ''}
        initialCategory={titleEditTarget?.category ?? ''}
        onClose={() => setTitleEditTarget(null)}
        onSave={(newTitle, category) => {
          if (!titleEditTarget) return;
          onUpdateCatalogue(titleEditTarget.id, (prev) => ({
            ...prev,
            name: newTitle,
            category: category ?? prev.category,
            lastOpenedDate: formatCatalogueDate(),
          }));
          onNotify(`Catalogue renamed to "${newTitle}".`);
          setTitleEditTarget(null);
        }}
      />

      {/* Change Cover Image Modal */}
      <ChangeCoverImageModal
        catalogue={coverEditTarget}
        onClose={() => setCoverEditTarget(null)}
        onSaveCover={(catId, nextCover) => {
          onUpdateCatalogue(catId, (prev) => ({
            ...prev,
            coverImage: nextCover || undefined,
            lastOpenedDate: formatCatalogueDate(),
          }));
          onNotify(
            nextCover ? 'Catalogue cover image updated.' : 'Cover image removed.'
          );
          setCoverEditTarget(null);
        }}
      />

      {/* Delete Single / Bulk Confirmation Modal */}
      <DeleteCatalogueConfirmModal
        cataloguesToDelete={deleteTargets}
        onClose={() => setDeleteTargets([])}
        onConfirmDelete={() => {
          const ids = deleteTargets.map((c) => c.id);
          onDeleteCatalogues(ids);
          setDeleteTargets([]);
          setSelectedIds((prev) => prev.filter((id) => !ids.includes(id)));
          if (ids.length > 0 && selectedIds.length <= ids.length) {
            setIsSelectionMode(false);
          }
        }}
      />

      {/* Share Single / Selected Catalogues Modal */}
      <PortalShareCatalogueModal
        cataloguesToShare={shareTargets}
        businessName={businessName}
        onClose={() => setShareTargets([])}
        onShareFeedback={onNotify}
      />

      {/* Bulk Add / Remove Label Modal (Reused from existing components) */}
      <BulkLabelModal
        mode={bulkLabelMode}
        selectedCatalogues={selectedCatalogues}
        labels={labels}
        onClose={() => setBulkLabelMode(null)}
        onOpenCreateLabel={onOpenCreateLabel}
        onConfirm={(labelIds) => {
          if (bulkLabelMode === 'add') {
            onBulkAddLabels(selectedIds, labelIds);
          } else if (bulkLabelMode === 'remove') {
            onBulkRemoveLabels(selectedIds, labelIds);
          }
          setBulkLabelMode(null);
        }}
      />
    </div>
  );
}

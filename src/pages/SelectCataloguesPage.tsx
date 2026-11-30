import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Check,
  Globe,
  MoreVertical,
  Search,
  Share2,
  Tag,
  Tags,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BulkLabelModal } from '../components/catalogues/BulkLabelModal';
import { BulkShareSheet } from '../components/catalogues/BulkShareSheet';
import type { CatalogueItem, CatalogueLabel } from '../types/dashboard';

interface SelectCataloguesPageProps {
  catalogues: CatalogueItem[];
  labels: CatalogueLabel[];
  businessName: string;
  isBusy?: boolean;
  onBack: () => void;
  onPublishToHomepage: (catalogueIds: string[]) => Promise<void> | void;
  onBulkAddLabels: (
    catalogueIds: string[],
    labelIds: string[]
  ) => Promise<void> | void;
  onBulkRemoveLabels: (
    catalogueIds: string[],
    labelIds: string[]
  ) => Promise<void> | void;
  onBulkDelete: (catalogueIds: string[]) => Promise<void> | void;
  onOpenManageLabels: () => void;
  onOpenCreateLabel: () => void;
}

export function SelectCataloguesPage({
  catalogues,
  labels,
  businessName,
  isBusy = false,
  onBack,
  onPublishToHomepage,
  onBulkAddLabels,
  onBulkRemoveLabels,
  onBulkDelete,
  onOpenManageLabels,
  onOpenCreateLabel,
}: SelectCataloguesPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedLabelId, setSelectedLabelId] = useState<string>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isBulkMenuOpen, setIsBulkMenuOpen] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [bulkLabelMode, setBulkLabelMode] = useState<'add' | 'remove' | null>(
    null
  );
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  // Keep selectedIds valid whenever catalogues update (e.g. after delete)
  useEffect(() => {
    const existingSet = new Set(catalogues.map((cat) => cat.id));
    setSelectedIds((prev) => prev.filter((id) => existingSet.has(id)));
  }, [catalogues]);

  useEffect(() => {
    if (!isBulkMenuOpen) return;
    const handleOutside = (event: MouseEvent | TouchEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsBulkMenuOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsBulkMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isBulkMenuOpen]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const cat of catalogues) {
      const catName = (cat.category || cat.categoryHint || '').trim();
      if (catName) set.add(catName);
    }
    return ['All', ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, [catalogues]);

  const labelMap = useMemo(
    () => new Map(labels.map((lbl) => [lbl.id, lbl])),
    [labels]
  );

  const filteredCatalogues = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return catalogues.filter((cat) => {
      const catCategory = (cat.category || cat.categoryHint || '').trim();
      const matchesCategory =
        selectedCategory === 'All' || catCategory === selectedCategory;
      const matchesLabel =
        selectedLabelId === 'all' ||
        Boolean(cat.labelIds?.includes(selectedLabelId));
      const matchesSearch =
        !q ||
        cat.name.toLowerCase().includes(q) ||
        catCategory.toLowerCase().includes(q);
      return matchesCategory && matchesLabel && matchesSearch;
    });
  }, [catalogues, searchQuery, selectedCategory, selectedLabelId]);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const selectedCatalogues = useMemo(() => {
    const catById = new Map(catalogues.map((cat) => [cat.id, cat]));
    return selectedIds
      .map((id) => catById.get(id))
      .filter((item): item is CatalogueItem => Boolean(item));
  }, [catalogues, selectedIds]);

  const areAllFilteredSelected =
    filteredCatalogues.length > 0 &&
    filteredCatalogues.every((cat) => selectedSet.has(cat.id));

  const toggleCatalogue = (id: string) => {
    setActionError(null);
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectAllFiltered = () => {
    setActionError(null);
    if (areAllFilteredSelected) {
      const filteredSet = new Set(filteredCatalogues.map((cat) => cat.id));
      setSelectedIds((prev) => prev.filter((id) => !filteredSet.has(id)));
      return;
    }
    setSelectedIds((prev) => {
      const next = new Set(prev);
      for (const cat of filteredCatalogues) {
        next.add(cat.id);
      }
      return Array.from(next);
    });
  };

  const handleDeselectAll = () => {
    setActionError(null);
    setSelectedIds([]);
  };

  const requireSelection = (): boolean => {
    if (selectedIds.length === 0) {
      setActionError('Select at least one catalogue first.');
      return false;
    }
    return true;
  };

  const handleBulkAction = async (
    action: 'share' | 'publish' | 'add-label' | 'remove-label' | 'delete'
  ) => {
    setIsBulkMenuOpen(false);
    if (!requireSelection()) return;

    if (action === 'share') {
      setIsShareOpen(true);
      return;
    }
    if (action === 'add-label') {
      setBulkLabelMode('add');
      return;
    }
    if (action === 'remove-label') {
      setBulkLabelMode('remove');
      return;
    }
    if (action === 'delete') {
      setIsDeleteConfirmOpen(true);
      return;
    }
    if (action === 'publish') {
      try {
        await onPublishToHomepage(selectedIds);
      } catch (err) {
        setActionError(
          err instanceof Error ? err.message : 'Failed to publish catalogues.'
        );
      }
    }
  };

  return (
    <div className="relative flex min-h-dvh w-full flex-col overflow-x-hidden bg-[#050B18] text-white">
      {/* Top Bar */}
      <header className="pt-safe sticky top-0 z-30 border-b border-[#152544] bg-[#081020]/95 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6 sm:py-3">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to Dashboard"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[#CBD5E1] transition-colors hover:bg-[#12203A] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8]"
            >
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </button>

            <div className="min-w-0">
              <h1 className="font-display text-base sm:text-xl font-bold tracking-tight text-white truncate">
                Select Catalogues
              </h1>
              <p className="text-xs font-medium tabular-nums text-[#94A3B8]">
                {selectedIds.length} of {catalogues.length} selected
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {filteredCatalogues.length > 0 && (
              <button
                type="button"
                onClick={handleSelectAllFiltered}
                className="inline-flex min-h-[40px] items-center rounded-xl border border-[#1B2E52] bg-[#0D1729] px-3 text-xs font-semibold text-[#00C6E8] transition-colors hover:border-[#00C6E8]/60 whitespace-nowrap"
              >
                {areAllFilteredSelected ? 'Unselect Visible' : 'Select All'}
              </button>
            )}

            {selectedIds.length > 0 && (
              <button
                type="button"
                onClick={handleDeselectAll}
                className="hidden sm:inline-flex min-h-[40px] items-center rounded-xl border border-[#1B2E52] bg-[#0D1729] px-3 text-xs font-semibold text-[#CBD5E1] transition-colors hover:text-white whitespace-nowrap"
              >
                Deselect All
              </button>
            )}

            {/* Three-Dot Bulk Actions Menu */}
            <div ref={menuRef} className="relative">
              <button
                type="button"
                onClick={() => setIsBulkMenuOpen((prev) => !prev)}
                aria-label="Bulk actions menu"
                aria-expanded={isBulkMenuOpen}
                aria-haspopup="menu"
                className={`inline-flex h-11 w-11 items-center justify-center rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] ${
                  isBulkMenuOpen
                    ? 'bg-[#1261FF]/20 text-[#00C6E8]'
                    : 'text-[#94A3B8] hover:bg-[#12203A] hover:text-white'
                }`}
              >
                <MoreVertical className="h-5 w-5" aria-hidden="true" />
              </button>

              {isBulkMenuOpen && (
                <div
                  role="menu"
                  aria-label="Bulk catalogue actions"
                  className="absolute right-0 top-full z-40 mt-2 w-64 max-w-[calc(100vw-2rem)] rounded-2xl border border-[#1B2E52] bg-[#0D1729] p-1.5 shadow-[0_22px_50px_-12px_rgba(2,8,23,0.95)]"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleBulkAction('share')}
                    className="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 py-2 text-left text-sm font-medium text-white transition-colors hover:bg-[#142340] hover:text-[#00C6E8]"
                  >
                    <Share2 className="h-4 w-4 shrink-0 text-[#00C6E8]" aria-hidden="true" />
                    <span>Share Selected Catalogues</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleBulkAction('publish')}
                    className="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 py-2 text-left text-sm font-medium text-white transition-colors hover:bg-[#142340] hover:text-[#00C6E8]"
                  >
                    <Globe className="h-4 w-4 shrink-0 text-[#00C6E8]" aria-hidden="true" />
                    <span>Publish to Homepage</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleBulkAction('add-label')}
                    className="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 py-2 text-left text-sm font-medium text-white transition-colors hover:bg-[#142340] hover:text-[#00C6E8]"
                  >
                    <Tag className="h-4 w-4 shrink-0 text-[#00C6E8]" aria-hidden="true" />
                    <span>Add Catalogue Label</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleBulkAction('remove-label')}
                    className="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 py-2 text-left text-sm font-medium text-white transition-colors hover:bg-[#142340] hover:text-[#00C6E8]"
                  >
                    <Tags className="h-4 w-4 shrink-0 text-[#00C6E8]" aria-hidden="true" />
                    <span>Remove Catalogue Label</span>
                  </button>

                  <div className="my-1 border-t border-[#152544]" />

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleBulkAction('delete')}
                    className="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 py-2 text-left text-sm font-medium text-rose-300 transition-colors hover:bg-rose-950/50 hover:text-rose-200"
                  >
                    <Trash2 className="h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
                    <span>Delete Selected Catalogues</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-5xl flex-1 space-y-4 px-4 pt-4 pb-32 sm:px-6">
        {/* Search & Filters */}
        <section
          aria-label="Search and filter catalogues"
          className="space-y-3 rounded-2xl border border-[#1B2E52] bg-[#0D1729]/95 p-3.5 sm:p-4"
        >
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search catalogues (e.g. Bucket, Mug)..."
                className="h-11 w-full rounded-xl border border-[#1B2E52] bg-[#081020] pl-10 pr-9 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[#94A3B8] hover:text-white"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            {selectedIds.length > 0 && (
              <button
                type="button"
                onClick={handleDeselectAll}
                className="sm:hidden inline-flex min-h-[40px] items-center justify-center rounded-xl border border-[#1B2E52] bg-[#081020] px-3.5 text-xs font-semibold text-[#CBD5E1]"
              >
                Deselect All ({selectedIds.length})
              </button>
            )}
          </div>

          {/* Category Filter Row */}
          {categories.length > 1 && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
              <span className="shrink-0 pr-1 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                Category
              </span>
              {categories.map((category) => {
                const active = selectedCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setSelectedCategory(category)}
                    className={`inline-flex min-h-[34px] shrink-0 items-center rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-gradient-to-r from-[#1261FF] to-[#00C6E8] text-white'
                        : 'border border-[#1B2E52] bg-[#081020] text-[#CBD5E1] hover:border-[#00C6E8]/45 hover:text-white'
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>
          )}

          {/* Label Filter Row */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
            <span className="shrink-0 pr-1 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
              Labels
            </span>
            <button
              type="button"
              onClick={() => setSelectedLabelId('all')}
              className={`inline-flex min-h-[34px] shrink-0 items-center rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                selectedLabelId === 'all'
                  ? 'bg-gradient-to-r from-[#1261FF] to-[#00C6E8] text-white'
                  : 'border border-[#1B2E52] bg-[#081020] text-[#CBD5E1] hover:border-[#00C6E8]/45 hover:text-white'
              }`}
            >
              All Labels
            </button>
            {labels.map((label) => {
              const active = selectedLabelId === label.id;
              return (
                <button
                  key={label.id}
                  type="button"
                  onClick={() => setSelectedLabelId(label.id)}
                  className={`inline-flex min-h-[34px] shrink-0 items-center rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-gradient-to-r from-[#1261FF] to-[#00C6E8] text-white'
                      : 'border border-[#1B2E52] bg-[#081020] text-[#CBD5E1] hover:border-[#00C6E8]/45 hover:text-white'
                  }`}
                >
                  {label.name}
                </button>
              );
            })}
            <button
              type="button"
              onClick={onOpenManageLabels}
              className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg border border-dashed border-[#00C6E8]/45 bg-[#1261FF]/10 px-3 text-xs font-semibold text-[#00C6E8] hover:bg-[#1261FF]/20 whitespace-nowrap"
            >
              <Tags className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Manage Labels</span>
            </button>
          </div>
        </section>

        {/* Accumulated Multi-Search Selected Preview Strip */}
        {selectedCatalogues.length > 0 && (
          <section
            aria-label="Currently selected catalogues across searches"
            className="rounded-2xl border border-[#00C6E8]/35 bg-[#0D1729]/95 px-4 py-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-white">
                Selected for sharing &amp; bulk actions (
                <span className="tabular-nums text-[#00C6E8]">
                  {selectedCatalogues.length}
                </span>
                )
              </p>
              <button
                type="button"
                onClick={handleDeselectAll}
                className="text-xs font-semibold text-[#94A3B8] hover:text-white"
              >
                Clear All
              </button>
            </div>

            <div className="mt-2 flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
              {selectedCatalogues.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => toggleCatalogue(cat.id)}
                  title={`Remove ${cat.name} from selection`}
                  className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-lg border border-[#1E355E] bg-[#081020] px-2.5 text-xs font-medium text-[#E2E8F0] hover:border-rose-400/50 hover:text-rose-200 whitespace-nowrap"
                >
                  <span className="max-w-[150px] truncate">{cat.name}</span>
                  <X className="h-3.5 w-3.5 shrink-0 text-[#94A3B8]" aria-hidden="true" />
                </button>
              ))}
            </div>
          </section>
        )}

        {actionError && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-2xl border border-rose-500/40 bg-rose-950/35 px-4 py-3 text-xs sm:text-sm text-rose-200"
          >
            <span>{actionError}</span>
            <button
              type="button"
              onClick={() => setActionError(null)}
              aria-label="Dismiss error"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-rose-300 hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Catalogue Checklist Grid */}
        {catalogues.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#1E355E] bg-[#0D1729]/80 px-5 py-12 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#1B2E52] bg-[#081020] text-[#00C6E8]">
              <BookOpen className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="mt-3.5 font-display text-base font-semibold text-white">
              No catalogues available yet
            </p>
            <p className="mt-1 text-xs sm:text-sm text-[#94A3B8]">
              Create catalogues from the Dashboard first, then select and share
              them here.
            </p>
          </div>
        ) : filteredCatalogues.length === 0 ? (
          <div className="rounded-2xl border border-[#1B2E52] bg-[#0D1729]/95 px-5 py-10 text-center">
            <p className="font-display text-base font-semibold text-white">
              No matching catalogues
            </p>
            <p className="mt-1 text-xs sm:text-sm text-[#94A3B8]">
              Your previously selected catalogues stay saved above. Adjust search
              or filters to select more.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All');
                setSelectedLabelId('all');
              }}
              className="mt-4 inline-flex min-h-[40px] items-center rounded-xl border border-[#1E355E] bg-[#081020] px-4 text-xs font-semibold text-[#00C6E8]"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {filteredCatalogues.map((cat) => {
              const isChecked = selectedSet.has(cat.id);
              const categoryText = (cat.category || cat.categoryHint || '').trim();
              const assignedLabels = (cat.labelIds ?? [])
                .map((id) => labelMap.get(id)?.name)
                .filter((name): name is string => Boolean(name));

              return (
                <button
                  key={cat.id}
                  type="button"
                  role="checkbox"
                  aria-checked={isChecked}
                  onClick={() => toggleCatalogue(cat.id)}
                  className={`flex w-full items-center gap-3.5 rounded-2xl border p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] ${
                    isChecked
                      ? 'border-[#00C6E8]/70 bg-[#10213F]'
                      : 'border-[#1B2E52] bg-[#0D1729]/95 hover:border-[#00C6E8]/40'
                  }`}
                >
                  {/* Checkbox (44x44 touch zone centered) */}
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center">
                    <span
                      className={`flex h-6 w-6 items-center justify-center rounded-lg border transition-colors ${
                        isChecked
                          ? 'border-[#00C6E8] bg-gradient-to-r from-[#1261FF] to-[#00C6E8] text-white'
                          : 'border-[#334155] bg-[#081020]'
                      }`}
                    >
                      {isChecked && (
                        <Check className="h-4 w-4" aria-hidden="true" />
                      )}
                    </span>
                  </span>

                  {/* Thumbnail */}
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#1E355E] bg-[#081020]">
                    {cat.coverImage ? (
                      <img
                        src={cat.coverImage}
                        alt={cat.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <BookOpen
                        className="h-6 w-6 text-[#00C6E8]"
                        aria-hidden="true"
                      />
                    )}
                  </div>

                  {/* Metadata (Unboxed typography per design constitution) */}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-sm sm:text-base font-bold text-white">
                      {cat.name}
                    </p>
                    <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs tabular-nums text-[#94A3B8]">
                      <span className="font-medium text-[#CBD5E1]">
                        {cat.productCount}{' '}
                        {cat.productCount === 1 ? 'Product' : 'Products'}
                      </span>
                      {categoryText && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{categoryText}</span>
                        </>
                      )}
                      {cat.isPublishedToHomepage && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-emerald-400">
                            Published
                          </span>
                        </>
                      )}
                    </p>
                    {assignedLabels.length > 0 && (
                      <p className="mt-1 truncate text-[11px] font-medium text-[#7DD3FC]">
                        Labels: {assignedLabels.join(', ')}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </main>

      {/* Bottom Sticky Action Bar */}
      <footer className="pb-safe fixed bottom-0 left-0 right-0 z-30 border-t border-[#152544] bg-[#081020]/95 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-2.5 px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <p className="text-sm font-bold tabular-nums text-white">
              {selectedIds.length} Selected
            </p>
            <p className="hidden text-xs text-[#94A3B8] sm:block">
              Select catalogues across searches, then share or apply bulk actions
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={selectedIds.length === 0 || isBusy}
              onClick={() => handleBulkAction('add-label')}
              className="hidden sm:inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#1E355E] bg-[#0D1729] px-3.5 text-xs font-semibold text-[#CBD5E1] hover:border-[#00C6E8]/50 hover:text-white disabled:opacity-45"
            >
              <Tag className="h-4 w-4 text-[#00C6E8]" aria-hidden="true" />
              <span>Label</span>
            </button>

            <button
              type="button"
              disabled={selectedIds.length === 0 || isBusy}
              onClick={() => handleBulkAction('publish')}
              className="hidden sm:inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#1E355E] bg-[#0D1729] px-3.5 text-xs font-semibold text-[#CBD5E1] hover:border-[#00C6E8]/50 hover:text-white disabled:opacity-45"
            >
              <Globe className="h-4 w-4 text-[#00C6E8]" aria-hidden="true" />
              <span>Publish</span>
            </button>

            <button
              type="button"
              disabled={selectedIds.length === 0 || isBusy}
              onClick={() => handleBulkAction('share')}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-4 sm:px-5 text-xs sm:text-sm font-semibold text-white shadow-[0_10px_24px_-8px_rgba(0,198,232,0.55)] transition-all hover:brightness-110 disabled:opacity-45 whitespace-nowrap"
            >
              <Share2 className="h-4 w-4" aria-hidden="true" />
              <span>Share Selected Catalogues</span>
            </button>
          </div>
        </div>
      </footer>

      {/* Bulk Share Sheet */}
      <BulkShareSheet
        isOpen={isShareOpen}
        selectedCatalogues={selectedCatalogues}
        businessName={businessName}
        onRemoveCatalogue={(id) =>
          setSelectedIds((prev) => prev.filter((item) => item !== id))
        }
        onClose={() => setIsShareOpen(false)}
      />

      {/* Bulk Add / Remove Label Modal */}
      <BulkLabelModal
        mode={bulkLabelMode}
        selectedCatalogues={selectedCatalogues}
        labels={labels}
        isSubmitting={isBusy}
        onClose={() => setBulkLabelMode(null)}
        onOpenCreateLabel={onOpenCreateLabel}
        onConfirm={async (labelIds) => {
          if (bulkLabelMode === 'add') {
            await onBulkAddLabels(selectedIds, labelIds);
          } else if (bulkLabelMode === 'remove') {
            await onBulkRemoveLabels(selectedIds, labelIds);
          }
          setBulkLabelMode(null);
        }}
      />

      {/* Bulk Delete Confirmation Dialog */}
      {isDeleteConfirmOpen && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="bulk-delete-title"
          aria-describedby="bulk-delete-desc"
          className="fixed inset-0 z-[80] flex items-center justify-center bg-[#020612]/80 p-4 backdrop-blur-sm"
          onClick={() => setIsDeleteConfirmOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl border border-[#1B2E52] bg-[#0D1729] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-500/35 bg-rose-950/50 text-rose-400">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2
                id="bulk-delete-title"
                className="font-display text-base sm:text-lg font-bold text-white"
              >
                Delete {selectedIds.length}{' '}
                {selectedIds.length === 1 ? 'catalogue' : 'catalogues'}?
              </h2>
            </div>

            <p
              id="bulk-delete-desc"
              className="mt-3 text-sm leading-relaxed text-[#94A3B8]"
            >
              This permanently removes the selected catalogues, their products,
              and label assignments. Shared links for deleted catalogues will stop
              working.
            </p>

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setIsDeleteConfirmOpen(false)}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#1B2E52] bg-[#081020] px-4 text-sm font-semibold text-[#CBD5E1] hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={async () => {
                  await onBulkDelete(selectedIds);
                  setIsDeleteConfirmOpen(false);
                }}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-rose-600 px-5 text-sm font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
              >
                {isBusy ? 'Deleting...' : 'Delete Catalogues'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

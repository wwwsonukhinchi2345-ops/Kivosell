import { BookOpen, Package, Pencil, Plus, Search, Tag, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type {
  Catalogue,
  CatalogueLabel,
  PortalMainNavConfig,
  PortalSubNavItem,
  Product,
} from '../../types/portal';

export interface CatalogueContextualSidebarProps {
  catalogues: Catalogue[];
  labels: CatalogueLabel[];
  selectedLabelId: string;
  onSelectLabel: (labelId: string) => void;
  onOpenCreateLabel: () => void;
  onOpenEditLabels: () => void;
}

export interface ProductContextualSidebarProps {
  products: Product[];
  catalogues: Catalogue[];
  selectedCatalogueFilterId: string;
  onSelectCatalogueFilter: (catalogueId: string) => void;
  onOpenAddProduct: () => void;
}

interface PortalContextualSidebarProps {
  section: PortalMainNavConfig;
  activeSubNavId: string;
  onSelectSubNav: (subId: string) => void;
  catalogueSidebar?: CatalogueContextualSidebarProps;
  productSidebar?: ProductContextualSidebarProps;
  subNavCounts?: Record<string, number>;
}

export function PortalContextualSidebar({
  section,
  activeSubNavId,
  onSelectSubNav,
  catalogueSidebar,
  productSidebar,
  subNavCounts,
}: PortalContextualSidebarProps) {
  const [filterQuery, setFilterQuery] = useState('');

  useEffect(() => {
    setFilterQuery('');
  }, [section.id]);

  const showSearch = section.subItems.length > 8;

  const filteredSubItems = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    if (!q) return section.subItems;
    return section.subItems.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        (item.group ?? '').toLowerCase().includes(q)
    );
  }, [section.subItems, filterQuery]);

  const groupedItems = useMemo(() => {
    const groups: Array<{ groupName: string | null; items: PortalSubNavItem[] }> =
      [];
    for (const item of filteredSubItems) {
      const groupName = item.group ?? null;
      const existing = groups.find((g) => g.groupName === groupName);
      if (existing) {
        existing.items.push(item);
      } else {
        groups.push({ groupName, items: [item] });
      }
    }
    return groups;
  }, [filteredSubItems]);

  const labelCounts = useMemo(() => {
    const map: Record<string, number> = {};
    if (!catalogueSidebar) return map;
    for (const lbl of catalogueSidebar.labels) {
      map[lbl.id] = 0;
    }
    for (const cat of catalogueSidebar.catalogues) {
      for (const lid of cat.labelIds ?? []) {
        if (lid in map) map[lid] += 1;
      }
    }
    return map;
  }, [catalogueSidebar]);

  const productCatalogueCounts = useMemo(() => {
    const map: Record<string, number> = {};
    if (!productSidebar) return map;
    for (const cat of productSidebar.catalogues) {
      map[cat.id] = 0;
    }
    for (const prod of productSidebar.products) {
      for (const cid of prod.catalogueIds) {
        if (cid in map) map[cid] += 1;
      }
    }
    return map;
  }, [productSidebar]);

  // Dedicated Phase 3 Left Products Contextual Sidebar
  if (section.id === 'products' && productSidebar) {
    const {
      products,
      catalogues,
      selectedCatalogueFilterId,
      onSelectCatalogueFilter,
      onOpenAddProduct,
    } = productSidebar;

    const statusCounts: Record<string, number> = {
      'prod-all': products.length,
      'prod-active': products.filter((p) => p.status === 'active').length,
      'prod-draft': products.filter((p) => p.status === 'draft').length,
      'prod-out-of-stock': products.filter((p) => p.stockQuantity <= 0).length,
      'prod-in-stock': products.filter((p) => p.stockQuantity > 0).length,
    };

    return (
      <>
        {/* Desktop Left Products Sidebar */}
        <aside
          aria-label="Product status and catalogue filters"
          className="hidden lg:flex w-[248px] shrink-0 flex-col border-r border-[#1E2D47] bg-[#091224]"
        >
          <div className="border-b border-[#1E2D47] px-4 py-4">
            <h2 className="font-display text-sm font-bold text-white">
              Products
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
              Filter inventory by status, stock, or catalogue.
            </p>
            <button
              type="button"
              onClick={onOpenAddProduct}
              className="mt-3 flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-3 text-xs font-semibold text-white hover:brightness-110"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add New Product</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-3 py-3 space-y-5">
            {/* Status & Stock Sub-Navigation */}
            <div className="space-y-1">
              <p className="px-2.5 pb-1 text-[11px] font-semibold tracking-wide text-[#64748B]">
                Product Views
              </p>
              {section.subItems.map((item) => {
                const isActive = item.id === activeSubNavId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectSubNav(item.id)}
                    aria-current={isActive ? 'location' : undefined}
                    className={`flex min-h-[38px] w-full items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-left text-xs sm:text-[13px] font-medium transition-colors ${
                      isActive
                        ? 'border border-[#00C6E8]/45 bg-[#101C32] text-[#00C6E8]'
                        : 'border border-transparent text-[#CBD5E1] hover:bg-[#101C32]/65 hover:text-white'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <Package className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <span className="tabular-nums text-[11px] text-[#94A3B8]">
                      {statusCounts[item.id] ?? 0}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Browse by Catalogue */}
            <div className="space-y-1.5 border-t border-[#1E2D47] pt-4">
              <div className="flex items-center justify-between gap-2 px-2 pb-1">
                <span className="text-xs font-semibold text-[#94A3B8]">
                  By Catalogue
                </span>
                {selectedCatalogueFilterId !== 'all' && (
                  <button
                    type="button"
                    onClick={() => onSelectCatalogueFilter('all')}
                    className="text-[11px] font-semibold text-[#00C6E8] hover:underline"
                  >
                    Reset
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => onSelectCatalogueFilter('all')}
                className={`flex min-h-[36px] w-full items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-left text-xs font-medium ${
                  selectedCatalogueFilterId === 'all'
                    ? 'border border-[#00C6E8]/45 bg-[#101C32] text-[#00C6E8]'
                    : 'border border-transparent text-[#CBD5E1] hover:bg-[#101C32]/65 hover:text-white'
                }`}
              >
                <span className="truncate">All Catalogues</span>
                <span className="tabular-nums text-[11px] text-[#94A3B8]">
                  {products.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onSelectCatalogueFilter('__prompt__')}
                className={`flex min-h-[36px] w-full items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-left text-xs font-medium ${
                  selectedCatalogueFilterId === '__prompt__'
                    ? 'border border-[#00C6E8]/45 bg-[#101C32] text-[#00C6E8]'
                    : 'border border-transparent text-[#CBD5E1] hover:bg-[#101C32]/65 hover:text-white'
                }`}
              >
                <span className="truncate">Select Catalogue...</span>
              </button>

              {catalogues.length === 0 ? (
                <p className="px-2.5 py-2 text-xs text-[#64748B]">
                  No catalogues created yet.
                </p>
              ) : (
                <div className="space-y-1">
                  {catalogues.map((cat) => {
                    const active = selectedCatalogueFilterId === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => onSelectCatalogueFilter(cat.id)}
                        aria-current={active ? 'location' : undefined}
                        className={`flex min-h-[36px] w-full items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-left text-xs font-medium transition-colors ${
                          active
                            ? 'border border-[#00C6E8]/45 bg-[#101C32] text-[#00C6E8]'
                            : 'border border-transparent text-[#CBD5E1] hover:bg-[#101C32]/65 hover:text-white'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <BookOpen
                            className="h-3.5 w-3.5 shrink-0 text-[#00C6E8]"
                            aria-hidden="true"
                          />
                          <span className="truncate">{cat.name}</span>
                        </span>
                        <span className="tabular-nums text-[11px] text-[#94A3B8]">
                          {productCatalogueCounts[cat.id] ?? 0}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* Mobile & Tablet Horizontal Products Filter Strip */}
        <div className="lg:hidden border-b border-[#1E2D47] bg-[#091224] px-3 py-2.5 sm:px-5">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={onOpenAddProduct}
              className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-3 text-xs font-semibold text-white whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Product</span>
            </button>
            {section.subItems.map((item) => {
              const isActive = item.id === activeSubNavId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectSubNav(item.id)}
                  className={`inline-flex min-h-[36px] shrink-0 items-center rounded-xl px-3 text-xs font-semibold whitespace-nowrap ${
                    isActive
                      ? 'bg-[#1261FF] text-white'
                      : 'border border-[#1E2D47] bg-[#101C32] text-[#CBD5E1]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </>
    );
  }

  // Dedicated Phase 2 Left Catalogue Sidebar
  if (section.id === 'catalogues' && catalogueSidebar) {
    const {
      catalogues,
      labels,
      selectedLabelId,
      onSelectLabel,
      onOpenCreateLabel,
      onOpenEditLabels,
    } = catalogueSidebar;

    return (
      <>
        {/* Desktop Left Catalogue Sidebar */}
        <aside
          aria-label="Catalogue navigation and labels"
          className="hidden lg:flex w-[248px] shrink-0 flex-col border-r border-[#1E2D47] bg-[#091224]"
        >
          <div className="border-b border-[#1E2D47] px-4 py-4">
            <h2 className="font-display text-sm font-bold text-white">
              Catalogues
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
              Organize catalogues and filter by merchant labels.
            </p>
          </div>

          <div className="flex-1 overflow-y-auto px-3 py-3 space-y-5">
            {/* All Catalogues */}
            <div>
              <button
                type="button"
                onClick={() => onSelectLabel('all')}
                aria-current={selectedLabelId === 'all' ? 'location' : undefined}
                className={`flex min-h-[40px] w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs sm:text-[13px] font-semibold transition-colors ${
                  selectedLabelId === 'all'
                    ? 'border border-[#00C6E8]/45 bg-[#101C32] text-[#00C6E8]'
                    : 'border border-transparent text-[#CBD5E1] hover:bg-[#101C32]/65 hover:text-white'
                }`}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">All Catalogues</span>
                </span>
                <span className="tabular-nums text-xs text-[#94A3B8]">
                  {catalogues.length}
                </span>
              </button>
            </div>

            {/* Catalogue Labels Section */}
            <div className="space-y-1.5 border-t border-[#1E2D47] pt-4">
              <div className="flex items-center justify-between gap-2 px-2 pb-1">
                <span className="text-xs font-semibold text-[#94A3B8]">
                  Catalogue Labels
                </span>
                <button
                  type="button"
                  onClick={onOpenEditLabels}
                  title="Edit Labels"
                  aria-label="Edit Labels"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#94A3B8] transition-colors hover:bg-[#101C32] hover:text-[#00C6E8]"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              {labels.length === 0 ? (
                <p className="px-2.5 py-2 text-xs text-[#64748B]">
                  No labels yet. Create your first label below.
                </p>
              ) : (
                <div className="space-y-1">
                  {labels.map((lbl) => {
                    const active = selectedLabelId === lbl.id;
                    return (
                      <button
                        key={lbl.id}
                        type="button"
                        onClick={() => onSelectLabel(lbl.id)}
                        aria-current={active ? 'location' : undefined}
                        className={`flex min-h-[38px] w-full items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-left text-xs sm:text-[13px] font-medium transition-colors ${
                          active
                            ? 'border border-[#00C6E8]/45 bg-[#101C32] text-[#00C6E8]'
                            : 'border border-transparent text-[#CBD5E1] hover:bg-[#101C32]/65 hover:text-white'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <Tag
                            className="h-3.5 w-3.5 shrink-0 text-[#00C6E8]"
                            aria-hidden="true"
                          />
                          <span className="truncate">{lbl.name}</span>
                        </span>
                        <span className="tabular-nums text-[11px] text-[#94A3B8]">
                          {labelCounts[lbl.id] ?? 0}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              <button
                type="button"
                onClick={onOpenCreateLabel}
                className="mt-2 flex min-h-[38px] w-full items-center gap-2 rounded-xl border border-dashed border-[#00C6E8]/45 bg-[#1261FF]/10 px-3 text-xs font-semibold text-[#00C6E8] transition-colors hover:border-[#00C6E8] hover:bg-[#1261FF]/20"
              >
                <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Create Label</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Mobile & Tablet Horizontal Catalogue Label Strip */}
        <div className="lg:hidden border-b border-[#1E2D47] bg-[#091224] px-3 py-2.5 sm:px-5">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => onSelectLabel('all')}
              className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold whitespace-nowrap ${
                selectedLabelId === 'all'
                  ? 'bg-gradient-to-r from-[#1261FF] to-[#00C6E8] text-white'
                  : 'border border-[#1E2D47] bg-[#101C32] text-[#CBD5E1]'
              }`}
            >
              <span>All Catalogues</span>
            </button>

            {labels.map((lbl) => {
              const active = selectedLabelId === lbl.id;
              return (
                <button
                  key={lbl.id}
                  type="button"
                  onClick={() => onSelectLabel(lbl.id)}
                  className={`inline-flex min-h-[36px] shrink-0 items-center rounded-xl px-3 text-xs font-semibold whitespace-nowrap ${
                    active
                      ? 'bg-gradient-to-r from-[#1261FF] to-[#00C6E8] text-white'
                      : 'border border-[#1E2D47] bg-[#101C32] text-[#CBD5E1]'
                  }`}
                >
                  {lbl.name}
                </button>
              );
            })}

            <button
              type="button"
              onClick={onOpenCreateLabel}
              className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-xl border border-dashed border-[#00C6E8]/50 bg-[#1261FF]/10 px-3 text-xs font-semibold text-[#00C6E8] whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Create Label</span>
            </button>

            <button
              type="button"
              onClick={onOpenEditLabels}
              aria-label="Edit Labels"
              className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-xl border border-[#1E2D47] bg-[#101C32] px-3 text-xs font-semibold text-[#CBD5E1] whitespace-nowrap"
            >
              <Pencil className="h-3.5 w-3.5 text-[#00C6E8]" aria-hidden="true" />
              <span>Edit Labels</span>
            </button>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      {/* Desktop Contextual Second Sidebar */}
      <aside
        aria-label={`${section.label} sub-navigation`}
        className="hidden lg:flex w-[248px] shrink-0 flex-col border-r border-[#1E2D47] bg-[#091224]"
      >
        <div className="border-b border-[#1E2D47] px-4 py-4">
          <h2 className="font-display text-sm font-bold text-white truncate">
            {section.label}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#94A3B8] line-clamp-2">
            {section.sectionSubtitle}
          </p>

          {showSearch && (
            <div className="relative mt-3">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#94A3B8]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={filterQuery}
                onChange={(e) => setFilterQuery(e.target.value)}
                placeholder="Filter settings..."
                aria-label="Filter sub-navigation"
                className="h-9 w-full rounded-lg border border-[#1E2D47] bg-[#050B18] pl-8 pr-7 text-xs text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
              />
              {filterQuery && (
                <button
                  type="button"
                  onClick={() => setFilterQuery('')}
                  aria-label="Clear filter"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#94A3B8] hover:text-white"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
          {groupedItems.length === 0 ? (
            <p className="px-2 py-4 text-xs text-[#94A3B8]">
              No matching options found.
            </p>
          ) : (
            groupedItems.map((group) => (
              <div key={group.groupName ?? 'default'} className="space-y-1">
                {group.groupName && (
                  <p className="px-2.5 pb-1 text-[11px] font-semibold tracking-wide text-[#64748B]">
                    {group.groupName}
                  </p>
                )}

                {group.items.map((item) => {
                  const isActive = item.id === activeSubNavId;
                  const countVal = subNavCounts?.[item.id];
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectSubNav(item.id)}
                      aria-current={isActive ? 'location' : undefined}
                      className={`flex min-h-[38px] w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs sm:text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] ${
                        isActive
                          ? 'border border-[#00C6E8]/45 bg-[#101C32] text-[#00C6E8]'
                          : 'border border-transparent text-[#CBD5E1] hover:bg-[#101C32]/65 hover:text-white'
                      }`}
                    >
                      <span className="truncate">{item.label}</span>
                      {typeof countVal === 'number' && (
                        <span className="tabular-nums text-[11px] text-[#94A3B8]">
                          {countVal}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </nav>
      </aside>

      {/* Tablet & Mobile Horizontal Contextual Strip */}
      <div className="lg:hidden border-b border-[#1E2D47] bg-[#091224] px-3 py-2.5 sm:px-5">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {section.subItems.map((item) => {
            const isActive = item.id === activeSubNavId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSubNav(item.id)}
                className={`inline-flex min-h-[38px] shrink-0 items-center rounded-xl px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-gradient-to-r from-[#1261FF] to-[#00C6E8] text-white'
                    : 'border border-[#1E2D47] bg-[#101C32] text-[#CBD5E1] hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}

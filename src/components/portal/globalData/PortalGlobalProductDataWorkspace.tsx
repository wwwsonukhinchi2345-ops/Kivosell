import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FolderInput,
  Info,
  Layers,
  Package,
  Search,
  ShieldCheck,
  Square,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  GLOBAL_DEMO_PRODUCTS,
  GLOBAL_PRODUCT_CATEGORIES,
} from '../../../data/globalProductCatalog';
import type {
  GlobalImportFieldSelection,
  GlobalProductCategory,
  GlobalProductImportRecord,
  GlobalProductImportStoreState,
  GlobalProductItem,
} from '../../../types/globalProduct';
import type {
  Catalogue,
  Product,
  ProductStatus,
} from '../../../types/portal';
import {
  buildImportedProductPayload,
  createImportRecordEntry,
  DEFAULT_GLOBAL_IMPORT_FIELDS,
  findExistingGlobalImport,
  getActiveImportedRecords,
  loadGlobalProductImportState,
  saveGlobalProductImportState,
} from '../../../utils/globalProductStorage';
import { formatMoney } from '../../payments/paymentUtils';
import type { ProductFormPayload } from '../products/ProductFormView';
import { resolveGlobalProductGallery, resolveGlobalProductPrimaryImage } from './globalProductAssets';
import { GlobalBulkImportModal } from './GlobalBulkImportModal';
import { GlobalProductDetailsModal } from './GlobalProductDetailsModal';
import { GlobalProductImportModal } from './GlobalProductImportModal';

type GlobalSortOption = 'featured' | 'price-asc' | 'price-desc' | 'name-asc';

interface PortalGlobalProductDataWorkspaceProps {
  merchantBusinessId: string;
  businessName: string;
  activeSubNavId: string;
  catalogues: Catalogue[];
  products: Product[];
  onSelectSubNav: (subId: string) => void;
  onCreateProduct: (
    payload: ProductFormPayload
  ) => (Product | null) | Promise<Product | null>;
  onViewInMyProducts: (catalogueId?: string) => void;
  onOpenCataloguesToCreate: () => void;
  onNotify: (message: string) => void;
}

const PAGE_SIZE = 6;

const CATEGORY_PREVIEW_KEY_MAP: Record<
  GlobalProductCategory,
  GlobalProductItem['imageKey']
> = {
  Buckets: 'buckets',
  Mugs: 'mugs',
  Bottles: 'bottles',
  'Kitchen Products': 'kitchen',
  'Storage Products': 'storage',
  'Household Products': 'storage',
  'Plastic Products': 'buckets',
  Crockery: 'crockery',
};

export function PortalGlobalProductDataWorkspace({
  merchantBusinessId,
  businessName,
  activeSubNavId,
  catalogues,
  products,
  onSelectSubNav,
  onCreateProduct,
  onViewInMyProducts,
  onOpenCataloguesToCreate,
  onNotify,
}: PortalGlobalProductDataWorkspaceProps) {
  const [importState, setImportState] = useState<GlobalProductImportStoreState>(
    () => loadGlobalProductImportState(merchantBusinessId)
  );

  useEffect(() => {
    setImportState(loadGlobalProductImportState(merchantBusinessId));
  }, [merchantBusinessId]);

  const activeImportedRecords = useMemo(
    () => getActiveImportedRecords(importState.importedRecords, products),
    [importState.importedRecords, products]
  );

  // Sync reconciled import records if merchant deleted an imported product
  useEffect(() => {
    if (activeImportedRecords.length !== importState.importedRecords.length) {
      const next: GlobalProductImportStoreState = {
        ...importState,
        importedRecords: activeImportedRecords,
        updatedAt: new Date().toISOString(),
      };
      setImportState(next);
      saveGlobalProductImportState(merchantBusinessId, next);
    }
  }, [activeImportedRecords, importState, merchantBusinessId]);

  // Browsing filters & state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<
    GlobalProductCategory | 'All'
  >('All');
  const [sortBy, setSortBy] = useState<GlobalSortOption>('featured');
  const [currentPage, setCurrentPage] = useState(1);

  // Selection for bulk import
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Active modals
  const [detailsTarget, setDetailsTarget] = useState<GlobalProductItem | null>(
    null
  );
  const [importTarget, setImportTarget] = useState<{
    template: GlobalProductItem;
    fieldSelection: GlobalImportFieldSelection;
  } | null>(null);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);

  const normalizedViewId = useMemo(() => {
    if (
      activeSubNavId === 'sync-browse' ||
      activeSubNavId === 'sync-categories' ||
      activeSubNavId === 'sync-imported' ||
      activeSubNavId === 'sync-dashboard'
    ) {
      return activeSubNavId;
    }
    return 'sync-dashboard';
  }, [activeSubNavId]);

  const recentlyAddedProducts = useMemo(
    () => GLOBAL_DEMO_PRODUCTS.filter((p) => p.recentlyAdded),
    []
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = GLOBAL_DEMO_PRODUCTS.filter((item) => {
      if (selectedCategory !== 'All' && item.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.shortDescription.toLowerCase().includes(q) ||
        item.skuCode.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });

    const copy = [...list];
    if (sortBy === 'price-asc') {
      copy.sort((a, b) => a.suggestedSellingPrice - b.suggestedSellingPrice);
    } else if (sortBy === 'price-desc') {
      copy.sort((a, b) => b.suggestedSellingPrice - a.suggestedSellingPrice);
    } else if (sortBy === 'name-asc') {
      copy.sort((a, b) => a.name.localeCompare(b.name));
    } else {
      copy.sort((a, b) => Number(b.recentlyAdded) - Number(a.recentlyAdded));
    }
    return copy;
  }, [searchQuery, selectedCategory, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedProducts = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredProducts.slice(start, start + PAGE_SIZE);
  }, [filteredProducts, safePage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedCategory, sortBy]);

  const commitNewImportRecords = (newRecords: GlobalProductImportRecord[]) => {
    setImportState((prev) => {
      const nextState: GlobalProductImportStoreState = {
        merchantBusinessId,
        importedRecords: [...newRecords, ...prev.importedRecords],
        updatedAt: new Date().toISOString(),
      };
      saveGlobalProductImportState(merchantBusinessId, nextState);
      return nextState;
    });
  };

  const handleToggleSelectId = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectAllOnPage = () => {
    const pageIds = paginatedProducts.map((p) => p.id);
    const allSelected =
      pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const handleSingleImportConfirm = async (payload: ProductFormPayload) => {
    if (!importTarget) return;
    const { template } = importTarget;

    const duplicate = findExistingGlobalImport(
      template.id,
      activeImportedRecords,
      products
    );
    if (duplicate) {
      onNotify(
        `Already imported "${template.name}" into ${duplicate.destinationCatalogueName}.`
      );
      setImportTarget(null);
      return;
    }

    const createdProduct = await Promise.resolve(onCreateProduct(payload));
    if (!createdProduct) {
      setImportTarget(null);
      return;
    }
    const destCat = catalogues.find((c) => c.id === payload.catalogueIds[0]);
    const record = createImportRecordEntry({
      template,
      createdProduct,
      destinationCatalogue: destCat,
    });
    commitNewImportRecords([record]);
    setImportTarget(null);
    onNotify(
      `Imported "${createdProduct.name}" into ${destCat?.name || 'My Products'}.`
    );
  };

  const handleBulkImportConfirm = (params: {
    itemsToImport: GlobalProductItem[];
    destinationCatalogueId: string;
    status: ProductStatus;
  }): { importedCount: number; skippedDuplicates: number } => {
    const destCat = catalogues.find(
      (c) => c.id === params.destinationCatalogueId
    );
    const stagedToImport: Array<{
      template: GlobalProductItem;
      payload: ProductFormPayload;
    }> = [];
    let skipped = 0;

    params.itemsToImport.forEach((template) => {
      const existing = findExistingGlobalImport(
        template.id,
        activeImportedRecords,
        products
      );
      if (
        existing ||
        stagedToImport.some((item) => item.template.id === template.id)
      ) {
        skipped += 1;
        return;
      }

      const payload = buildImportedProductPayload({
        template,
        productName: template.name,
        description: template.description,
        sellingPrice: template.suggestedSellingPrice,
        sku: template.skuCode,
        destinationCatalogueId: params.destinationCatalogueId,
        selectedImages: resolveGlobalProductGallery(template),
        fieldSelection: DEFAULT_GLOBAL_IMPORT_FIELDS,
        status: params.status,
      });

      stagedToImport.push({ template, payload });
    });

    setSelectedIds([]);

    if (stagedToImport.length > 0) {
      void (async () => {
        const newRecords: GlobalProductImportRecord[] = [];
        for (const item of stagedToImport) {
          const created = await Promise.resolve(onCreateProduct(item.payload));
          if (created) {
            newRecords.push(
              createImportRecordEntry({
                template: item.template,
                createdProduct: created,
                destinationCatalogue: destCat,
              })
            );
          }
        }
        if (newRecords.length > 0) {
          commitNewImportRecords(newRecords);
          onNotify(
            `Imported ${newRecords.length} global ${newRecords.length === 1 ? 'product' : 'products'} into ${destCat?.name || 'selected catalogue'}.`
          );
        }
      })();
    }

    return { importedCount: stagedToImport.length, skippedDuplicates: skipped };
  };

  const selectedBulkProducts = useMemo(
    () => GLOBAL_DEMO_PRODUCTS.filter((p) => selectedIds.includes(p.id)),
    [selectedIds]
  );

  const openCategoryBrowse = (cat: GlobalProductCategory | 'All') => {
    setSelectedCategory(cat);
    onSelectSubNav('sync-browse');
  };

  const formatDate = (iso: string) => {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return 'Recently';
    return dt.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <div className="flex flex-col gap-4 rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-medium text-[#94A3B8]">
              {businessName} · Merchant Catalog Import Workspace
            </p>
            <h1 className="mt-1 font-display text-xl font-bold text-white sm:text-2xl">
              Global Product Data
            </h1>
          </div>

          {/* Section Switcher Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#1E2D47] bg-[#0D1729] p-1">
            {(
              [
                { id: 'sync-dashboard', label: 'Dashboard' },
                {
                  id: 'sync-browse',
                  label: `Browse Products (${GLOBAL_DEMO_PRODUCTS.length})`,
                },
                {
                  id: 'sync-categories',
                  label: `Categories (${GLOBAL_PRODUCT_CATEGORIES.length})`,
                },
                {
                  id: 'sync-imported',
                  label: `Imported (${activeImportedRecords.length})`,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectSubNav(tab.id)}
                className={`min-h-[36px] whitespace-nowrap shrink-0 rounded-lg px-3.5 text-xs font-semibold transition ${
                  normalizedViewId === tab.id
                    ? 'bg-[#1261FF] text-white'
                    : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Clear Demo Data & Privacy Rule Disclosure */}
        <div className="grid grid-cols-1 gap-3 border-t border-[#1E2D47] pt-4 text-xs text-[#94A3B8] lg:grid-cols-2">
          <div className="flex items-start gap-2.5">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#00C6E8]" />
            <p>
              <strong className="text-white">Demo Product Library:</strong>{' '}
              Templates shown below are sample wholesale product listings stored locally in your browser without connecting any external supplier database.
            </p>
          </div>
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#00C6E8]" />
            <p>
              <strong className="text-white">Public Store Privacy:</strong>{' '}
              Manufacturer names, supplier contacts, and internal purchase costs are never displayed on your customer-facing Public Store.
            </p>
          </div>
        </div>
      </div>

      {/* VIEW 1: DASHBOARD */}
      {normalizedViewId === 'sync-dashboard' && (
        <div className="space-y-6">
          {/* 4 KPI Summary Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5">
              <p className="text-xs text-[#94A3B8]">Total Global Products</p>
              <p className="mt-2 font-display text-3xl font-bold tabular-nums text-white">
                {GLOBAL_DEMO_PRODUCTS.length}
              </p>
              <p className="mt-1 text-xs text-[#64748B]">
                Ready-to-import demo templates
              </p>
            </div>

            <div className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5">
              <p className="text-xs text-[#94A3B8]">Product Categories</p>
              <p className="mt-2 font-display text-3xl font-bold tabular-nums text-white">
                {GLOBAL_PRODUCT_CATEGORIES.length}
              </p>
              <p className="mt-1 text-xs text-[#64748B]">
                Buckets, Mugs, Bottles, Kitchen & more
              </p>
            </div>

            <div className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5">
              <p className="text-xs text-[#94A3B8]">Recently Added Products</p>
              <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#00C6E8]">
                {recentlyAddedProducts.length}
              </p>
              <p className="mt-1 text-xs text-[#64748B]">
                Updated demo additions this week
              </p>
            </div>

            <div className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5">
              <p className="text-xs text-[#94A3B8]">Imported Products</p>
              <p className="mt-2 font-display text-3xl font-bold tabular-nums text-emerald-400">
                {activeImportedRecords.length}
              </p>
              <p className="mt-1 text-xs text-[#64748B]">
                Synced to your merchant catalogues
              </p>
            </div>
          </div>

          {/* 8 Categories Overview Grid */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-bold text-white sm:text-lg">
                  Browse by Product Category
                </h2>
                <p className="text-xs text-[#94A3B8]">
                  Select any category to inspect templates and import into your catalogues.
                </p>
              </div>
              <button
                type="button"
                onClick={() => openCategoryBrowse('All')}
                className="inline-flex min-h-[38px] items-center gap-1.5 text-xs font-semibold text-[#00C6E8] hover:underline whitespace-nowrap shrink-0"
              >
                <span>Browse All</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              {GLOBAL_PRODUCT_CATEGORIES.map((category) => {
                const count = GLOBAL_DEMO_PRODUCTS.filter(
                  (p) => p.category === category
                ).length;
                const importedInCat = activeImportedRecords.filter(
                  (r) => r.category === category
                ).length;
                const thumbUrl = resolveGlobalProductPrimaryImage(
                  CATEGORY_PREVIEW_KEY_MAP[category]
                );

                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => openCategoryBrowse(category)}
                    className="group flex items-center gap-3.5 rounded-2xl border border-[#1E2D47] bg-[#101C32] p-3.5 text-left transition hover:border-[#00C6E8]/60"
                  >
                    <div className="h-14 w-16 shrink-0 overflow-hidden rounded-xl bg-[#0D1729]">
                      <img
                        src={thumbUrl}
                        alt={category}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-white">
                        {category}
                      </p>
                      <p className="mt-1 text-xs tabular-nums text-[#94A3B8]">
                        {count} {count === 1 ? 'product' : 'products'}
                        {importedInCat > 0
                          ? ` · ${importedInCat} imported`
                          : ''}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Recently Added Products Section */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-bold text-white sm:text-lg">
                  Recently Added Global Products
                </h2>
                <p className="text-xs text-[#94A3B8]">
                  Latest demo product cards ready for one-click import.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectSubNav('sync-browse')}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#1261FF] px-4 text-xs font-semibold text-white hover:bg-[#1D6BFF] whitespace-nowrap shrink-0"
              >
                <span>Open Full Catalog</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {recentlyAddedProducts.slice(0, 6).map((item) => {
                const existing = findExistingGlobalImport(
                  item.id,
                  activeImportedRecords,
                  products
                );
                const imgUrl = resolveGlobalProductPrimaryImage(item.imageKey);

                return (
                  <article
                    key={item.id}
                    className="flex flex-col overflow-hidden rounded-2xl border border-[#1E2D47] bg-[#101C32]"
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden bg-[#0D1729]">
                      <img
                        src={imgUrl}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="flex flex-1 flex-col justify-between gap-4 p-4">
                      <div className="space-y-1.5">
                        <p className="text-xs text-[#94A3B8]">
                          {item.category} · {item.skuCode}
                        </p>
                        <h3 className="font-display text-base font-bold text-white line-clamp-2">
                          {item.name}
                        </h3>
                        <p className="text-xs text-[#94A3B8] line-clamp-2">
                          {item.shortDescription}
                        </p>
                      </div>

                      <div className="space-y-3 border-t border-[#1E2D47] pt-3">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-display text-lg font-bold tabular-nums text-white">
                            {formatMoney(item.suggestedSellingPrice)}
                          </span>
                          <span className="text-xs text-[#94A3B8]">
                            Demo · MOQ {item.minimumOrderQuantity}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setDetailsTarget(item)}
                            className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-xs font-semibold text-white hover:border-[#00C6E8]/60 whitespace-nowrap"
                          >
                            <Eye className="h-3.5 w-3.5 text-[#00C6E8]" />
                            <span>Product Details</span>
                          </button>
                          {existing ? (
                            <button
                              type="button"
                              onClick={() =>
                                onViewInMyProducts(
                                  existing.destinationCatalogueId
                                )
                              }
                              className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600/20 px-3 text-xs font-semibold text-emerald-300 hover:bg-emerald-600/30 whitespace-nowrap"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>Imported</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                setImportTarget({
                                  template: item,
                                  fieldSelection: DEFAULT_GLOBAL_IMPORT_FIELDS,
                                })
                              }
                              className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#1261FF] px-3 text-xs font-semibold text-white hover:bg-[#1D6BFF] whitespace-nowrap"
                            >
                              <Download className="h-3.5 w-3.5" />
                              <span>Import Product</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* VIEW 2: BROWSE PRODUCTS */}
      {normalizedViewId === 'sync-browse' && (
        <div className="space-y-5">
          {/* Search, Category Filter, Sort Controls */}
          <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[#1E2D47] bg-[#101C32] p-4 sm:grid-cols-12">
            <div className="relative sm:col-span-5">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by product name, SKU code, or description..."
                className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] py-2.5 pl-10 pr-4 text-sm text-white placeholder-[#64748B] focus:border-[#00C6E8] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-4">
              <select
                aria-label="Filter by category"
                value={selectedCategory}
                onChange={(e) =>
                  setSelectedCategory(
                    e.target.value as GlobalProductCategory | 'All'
                  )
                }
                className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
              >
                <option value="All">
                  All Categories ({GLOBAL_DEMO_PRODUCTS.length})
                </option>
                {GLOBAL_PRODUCT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-3">
              <select
                aria-label="Sort global products"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as GlobalSortOption)}
                className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
              >
                <option value="featured">Recently Added First</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="name-asc">Name: A to Z</option>
              </select>
            </div>
          </div>

          {/* Bulk Selection Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#1E2D47] bg-[#101C32] px-4 py-3">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleSelectAllOnPage}
                className="inline-flex min-h-[38px] items-center gap-2 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 text-xs font-semibold text-white hover:border-[#00C6E8]/55"
              >
                {paginatedProducts.length > 0 &&
                paginatedProducts.every((p) => selectedIds.includes(p.id)) ? (
                  <CheckSquare className="h-4 w-4 text-[#00C6E8]" />
                ) : (
                  <Square className="h-4 w-4 text-[#94A3B8]" />
                )}
                <span>Select Page</span>
              </button>

              <span className="text-xs tabular-nums text-[#94A3B8]">
                Showing {paginatedProducts.length} of {filteredProducts.length}{' '}
                products
                {selectedIds.length > 0
                  ? ` · ${selectedIds.length} selected`
                  : ''}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {selectedIds.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => setSelectedIds([])}
                    className="inline-flex min-h-[38px] items-center rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-xs font-semibold text-[#94A3B8] hover:text-white"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (catalogues.length === 0) {
                        onOpenCataloguesToCreate();
                        onNotify('Create a catalogue first to bulk import.');
                        return;
                      }
                      setIsBulkModalOpen(true);
                    }}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#1261FF] px-4 text-xs font-semibold text-white hover:bg-[#1D6BFF] whitespace-nowrap"
                  >
                    <FolderInput className="h-3.5 w-3.5" />
                    <span>Bulk Import ({selectedIds.length})</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Products Grid */}
          {paginatedProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-[#1E2D47] bg-[#101C32] p-12 text-center">
              <Package className="h-10 w-10 text-[#64748B]" />
              <p className="mt-3 font-display text-base font-bold text-white">
                No Global Products Match Your Filter
              </p>
              <p className="mt-1 text-xs text-[#94A3B8]">
                Try clearing your search text or selecting another category.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('All');
                }}
                className="mt-4 inline-flex min-h-[40px] items-center rounded-xl bg-[#1261FF] px-4 text-xs font-semibold text-white"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {paginatedProducts.map((item) => {
                const isSelected = selectedIds.includes(item.id);
                const existing = findExistingGlobalImport(
                  item.id,
                  activeImportedRecords,
                  products
                );
                const imgUrl = resolveGlobalProductPrimaryImage(item.imageKey);

                return (
                  <article
                    key={item.id}
                    className={`flex flex-col overflow-hidden rounded-2xl border bg-[#101C32] transition ${
                      isSelected ? 'border-[#00C6E8]' : 'border-[#1E2D47]'
                    }`}
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0D1729]">
                      <img
                        src={imgUrl}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => handleToggleSelectId(item.id)}
                        aria-label={`Select ${item.name} for bulk import`}
                        className={`absolute left-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-xl border shadow-md backdrop-blur-sm transition ${
                          isSelected
                            ? 'border-[#00C6E8] bg-[#1261FF] text-white'
                            : 'border-white/25 bg-[#050B18]/75 text-white hover:border-[#00C6E8]'
                        }`}
                      >
                        {isSelected ? (
                          <Check className="h-4 w-4" />
                        ) : (
                          <Square className="h-4 w-4" />
                        )}
                      </button>
                    </div>

                    <div className="flex flex-1 flex-col justify-between gap-4 p-4">
                      <div className="space-y-1.5">
                        <p className="text-xs text-[#94A3B8]">
                          {item.category} ·{' '}
                          <span className="font-mono">{item.skuCode}</span>
                          {existing ? ' · Imported' : ''}
                        </p>
                        <h3 className="font-display text-base font-bold text-white line-clamp-2">
                          {item.name}
                        </h3>
                        <p className="text-xs text-[#94A3B8] line-clamp-2">
                          {item.shortDescription}
                        </p>
                      </div>

                      <div className="space-y-3 border-t border-[#1E2D47] pt-3">
                        <div className="flex items-baseline justify-between gap-2">
                          <div>
                            <span className="font-display text-lg font-bold tabular-nums text-white">
                              {formatMoney(item.suggestedSellingPrice)}
                            </span>
                            <span className="ml-1.5 text-xs text-[#94A3B8]">
                              / {item.unit}
                            </span>
                          </div>
                          <span className="text-xs text-[#64748B]">
                            Demo Price
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setDetailsTarget(item)}
                            className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-xs font-semibold text-white hover:border-[#00C6E8]/60 whitespace-nowrap"
                          >
                            <Eye className="h-3.5 w-3.5 text-[#00C6E8]" />
                            <span>Product Details</span>
                          </button>

                          {existing ? (
                            <button
                              type="button"
                              onClick={() =>
                                onViewInMyProducts(
                                  existing.destinationCatalogueId
                                )
                              }
                              className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600/20 px-3 text-xs font-semibold text-emerald-300 hover:bg-emerald-600/30 whitespace-nowrap"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>Imported</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                setImportTarget({
                                  template: item,
                                  fieldSelection: DEFAULT_GLOBAL_IMPORT_FIELDS,
                                })
                              }
                              className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#1261FF] px-3 text-xs font-semibold text-white hover:bg-[#1D6BFF] whitespace-nowrap"
                            >
                              <Download className="h-3.5 w-3.5" />
                              <span>Import Product</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#1E2D47] bg-[#101C32] px-4 py-3">
              <p className="text-xs tabular-nums text-[#94A3B8]">
                Page {safePage} of {totalPages}
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="inline-flex h-9 items-center gap-1 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-xs font-semibold text-white disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>Prev</span>
                </button>
                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(
                  (pageNum) => (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => setCurrentPage(pageNum)}
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-xl text-xs font-semibold tabular-nums ${
                        pageNum === safePage
                          ? 'bg-[#1261FF] text-white'
                          : 'border border-[#1E2D47] bg-[#0D1729] text-[#94A3B8] hover:text-white'
                      }`}
                    >
                      {pageNum}
                    </button>
                  )
                )}
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() =>
                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                  }
                  className="inline-flex h-9 items-center gap-1 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-xs font-semibold text-white disabled:opacity-40"
                >
                  <span>Next</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* VIEW 3: CATEGORIES DIRECTORY */}
      {normalizedViewId === 'sync-categories' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {GLOBAL_PRODUCT_CATEGORIES.map((category) => {
            const categoryProducts = GLOBAL_DEMO_PRODUCTS.filter(
              (p) => p.category === category
            );
            const importedCount = activeImportedRecords.filter(
              (r) => r.category === category
            ).length;
            const thumbUrl = resolveGlobalProductPrimaryImage(
              CATEGORY_PREVIEW_KEY_MAP[category]
            );

            return (
              <div
                key={category}
                className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#1E2D47] bg-[#101C32]"
              >
                <div>
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#0D1729]">
                    <img
                      src={thumbUrl}
                      alt={category}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="p-4 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-base font-bold text-white">
                        {category}
                      </h3>
                      <Layers className="h-4 w-4 text-[#00C6E8]" />
                    </div>
                    <p className="text-xs tabular-nums text-[#94A3B8]">
                      {categoryProducts.length} demo{' '}
                      {categoryProducts.length === 1 ? 'item' : 'items'} ·{' '}
                      {importedCount} imported
                    </p>
                    <p className="text-xs text-[#64748B] line-clamp-2">
                      {categoryProducts.map((p) => p.name).join(', ')}
                    </p>
                  </div>
                </div>
                <div className="border-t border-[#1E2D47] p-3.5">
                  <button
                    type="button"
                    onClick={() => openCategoryBrowse(category)}
                    className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#1261FF] text-xs font-semibold text-white hover:bg-[#1D6BFF]"
                  >
                    <span>Browse {category}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* VIEW 4: IMPORTED PRODUCTS */}
      {normalizedViewId === 'sync-imported' && (
        <div className="space-y-4">
          {activeImportedRecords.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-[#1E2D47] bg-[#101C32] p-12 text-center">
              <BookOpen className="h-10 w-10 text-[#64748B]" />
              <h2 className="mt-3 font-display text-lg font-bold text-white">
                No Global Products Imported Yet
              </h2>
              <p className="mt-1 max-w-md text-xs text-[#94A3B8]">
                Browse the Global Product Data catalog and import single or bulk products directly into your KivoSell catalogues.
              </p>
              <button
                type="button"
                onClick={() => onSelectSubNav('sync-browse')}
                className="mt-5 inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#1261FF] px-5 text-xs font-semibold text-white hover:bg-[#1D6BFF]"
              >
                <span>Browse Global Products</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-[#1E2D47] bg-[#101C32]">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#1E2D47] bg-[#0D1729] text-[11px] uppercase tracking-wider text-[#94A3B8]">
                    <tr>
                      <th className="px-4 py-3.5">Product</th>
                      <th className="px-4 py-3.5">Destination Catalogue</th>
                      <th className="px-4 py-3.5">Import Date</th>
                      <th className="px-4 py-3.5">Current Status</th>
                      <th className="px-4 py-3.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1E2D47]">
                    {activeImportedRecords.map((rec) => {
                      const liveProduct = products.find(
                        (p) => p.id === rec.merchantProductId
                      );
                      const statusLabel =
                        liveProduct?.status === 'draft' ? 'Draft' : 'Active';

                      return (
                        <tr key={rec.id} className="hover:bg-[#0D1729]/60">
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-3">
                              <div className="h-11 w-12 shrink-0 overflow-hidden rounded-lg border border-[#1E2D47] bg-[#0D1729]">
                                {rec.imageUrl ? (
                                  <img
                                    src={rec.imageUrl}
                                    alt={rec.productName}
                                    referrerPolicy="no-referrer"
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <Package className="m-auto h-5 w-5 text-[#64748B]" />
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="font-semibold text-white">
                                  {liveProduct?.name || rec.productName}
                                </p>
                                <p className="text-[11px] font-mono text-[#94A3B8]">
                                  {liveProduct?.sku || rec.sku} · {rec.category}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-white">
                            {rec.destinationCatalogueName}
                          </td>
                          <td className="px-4 py-3.5 tabular-nums text-[#94A3B8]">
                            {formatDate(rec.importedAt)}
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`text-xs font-semibold ${
                                statusLabel === 'Active'
                                  ? 'text-emerald-400'
                                  : 'text-amber-300'
                              }`}
                            >
                              {statusLabel}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                onViewInMyProducts(rec.destinationCatalogueId)
                              }
                              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#00C6E8]/45 bg-[#0D1729] px-3.5 text-xs font-semibold text-[#00C6E8] hover:bg-[#1261FF]/20 whitespace-nowrap"
                            >
                              <span>View in My Products</span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      {detailsTarget && (
        <GlobalProductDetailsModal
          product={detailsTarget}
          existingImport={findExistingGlobalImport(
            detailsTarget.id,
            activeImportedRecords,
            products
          )}
          onClose={() => setDetailsTarget(null)}
          onProceedToImport={(selection) => {
            const target = detailsTarget;
            setDetailsTarget(null);
            setImportTarget({
              template: target,
              fieldSelection: selection,
            });
          }}
          onViewInMyProducts={(merchantProdId) => {
            const matched = activeImportedRecords.find(
              (r) => r.merchantProductId === merchantProdId
            );
            setDetailsTarget(null);
            onViewInMyProducts(matched?.destinationCatalogueId);
          }}
        />
      )}

      {importTarget && (
        <GlobalProductImportModal
          template={importTarget.template}
          catalogues={catalogues}
          existingImport={findExistingGlobalImport(
            importTarget.template.id,
            activeImportedRecords,
            products
          )}
          initialFieldSelection={importTarget.fieldSelection}
          onClose={() => setImportTarget(null)}
          onConfirmImport={handleSingleImportConfirm}
          onViewInMyProducts={(merchantProdId) => {
            const matched = activeImportedRecords.find(
              (r) => r.merchantProductId === merchantProdId
            );
            setImportTarget(null);
            onViewInMyProducts(matched?.destinationCatalogueId);
          }}
          onOpenCataloguesToCreate={() => {
            setImportTarget(null);
            onOpenCataloguesToCreate();
          }}
        />
      )}

      {isBulkModalOpen && (
        <GlobalBulkImportModal
          selectedProducts={selectedBulkProducts}
          catalogues={catalogues}
          importRecords={activeImportedRecords}
          merchantProducts={products}
          onClose={() => setIsBulkModalOpen(false)}
          onConfirmBulkImport={handleBulkImportConfirm}
          onOpenImportedTab={() => {
            setIsBulkModalOpen(false);
            onSelectSubNav('sync-imported');
          }}
        />
      )}
    </div>
  );
}

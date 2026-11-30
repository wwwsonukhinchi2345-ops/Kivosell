import {
  ArrowUpDown,
  BookOpen,
  Check,
  CheckCircle2,
  CheckSquare,
  Copy,
  Edit3,
  Eye,
  FolderInput,
  LayoutGrid,
  List,
  MoreVertical,
  Package,
  Plus,
  RefreshCw,
  Search,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type {
  Catalogue,
  Product,
  ProductStatus,
  ProductSubcategory,
} from '../../../types/portal';
import { formatDiscountBadgeLabel } from '../../../utils/productAdvancedEdit';
import {
  getPrimaryProductImage,
  toPublicProductPreview,
} from '../../../utils/productStorage';
import { formatMoney } from '../../payments/paymentUtils';
import { AdvancedProductEditorModal } from './AdvancedProductEditorModal';
import {
  DeleteProductConfirmModal,
  MoveToCatalogueModal,
} from './ProductBulkModals';
import { ProductDetailsView } from './ProductDetailsView';
import {
  ProductFormView,
  type ProductFormPayload,
} from './ProductFormView';
import { ProductPreviewModal } from './ProductPreviewModal';

export type ProductStatusStockFilter =
  | 'all'
  | 'active'
  | 'draft'
  | 'in-stock'
  | 'out-of-stock';

export type ProductSortOption =
  | 'recent-added'
  | 'recent-updated'
  | 'name-asc'
  | 'price-asc'
  | 'price-desc';

export type ProductViewMode = 'grid' | 'table';

interface PortalProductsWorkspaceProps {
  businessName: string;
  products: Product[];
  catalogues: Catalogue[];
  subcategories: ProductSubcategory[];
  activeSubNavId: string;
  selectedCatalogueFilterId: string;
  pendingCreateTrigger?: number;
  onSelectCatalogueFilter: (catalogueId: string) => void;
  onSelectStatusFilterSubNav: (subId: string) => void;
  onCreateProduct: (payload: ProductFormPayload) => Product | Promise<Product | null>;
  onUpdateProduct: (
    productId: string,
    payload: ProductFormPayload
  ) => Product | Promise<Product | null>;
  onSaveEditedProducts: (updatedItems: Product[], customToast?: string) => void;
  onAddSubcategory: (name: string) => { ok: boolean; error?: string };
  onRenameSubcategory: (
    subcategoryId: string,
    nextName: string
  ) => { ok: boolean; error?: string };
  onDeleteSubcategory: (subcategoryId: string) => void;
  onDuplicateProduct: (
    productId: string
  ) => (Product | null) | Promise<Product | null>;
  onDeleteProducts: (productIds: string[]) => void;
  onChangeProductsStatus: (productIds: string[], status: ProductStatus) => void;
  onMoveProductsToCatalogue: (
    productIds: string[],
    targetCatalogueId: string,
    mode: 'replace' | 'add'
  ) => void;
  onRefreshProducts: () => void;
}

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Recently';
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
  });
}

export function PortalProductsWorkspace({
  businessName,
  products,
  catalogues,
  subcategories,
  activeSubNavId,
  selectedCatalogueFilterId,
  pendingCreateTrigger = 0,
  onSelectCatalogueFilter,
  onSelectStatusFilterSubNav,
  onCreateProduct,
  onUpdateProduct,
  onSaveEditedProducts,
  onAddSubcategory,
  onRenameSubcategory,
  onDeleteSubcategory,
  onDuplicateProduct,
  onDeleteProducts,
  onChangeProductsStatus,
  onMoveProductsToCatalogue,
  onRefreshProducts,
}: PortalProductsWorkspaceProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [minPriceInput, setMinPriceInput] = useState('');
  const [maxPriceInput, setMaxPriceInput] = useState('');
  const [sortBy, setSortBy] = useState<ProductSortOption>('recent-added');
  const [viewMode, setViewMode] = useState<ProductViewMode>('grid');

  // Navigation inside Products workspace: list | details | create | edit
  const [workspaceScreen, setWorkspaceScreen] = useState<
    | { type: 'list' }
    | { type: 'details'; productId: string }
    | { type: 'create' }
    | { type: 'edit'; productId: string }
  >({ type: 'list' });

  // Selection / Bulk Actions
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Menus & Modals
  const [openMenuProductId, setOpenMenuProductId] = useState<string | null>(null);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);
  const [moveTargets, setMoveTargets] = useState<Product[]>([]);
  const [deleteTargets, setDeleteTargets] = useState<Product[]>([]);
  const [previewTarget, setPreviewTarget] = useState<Product | null>(null);
  const [editorTargets, setEditorTargets] = useState<Product[]>([]);

  // Trigger create screen when Overview -> Add Product or sidebar quick button is clicked
  const lastTriggerRef = useRef(0);
  useEffect(() => {
    if (
      pendingCreateTrigger > 0 &&
      pendingCreateTrigger !== lastTriggerRef.current
    ) {
      lastTriggerRef.current = pendingCreateTrigger;
      setWorkspaceScreen({ type: 'create' });
    }
  }, [pendingCreateTrigger]);

  // Keep selectedIds / details screen consistent if products list shrinks
  useEffect(() => {
    const idSet = new Set(products.map((p) => p.id));
    setSelectedIds((prev) => prev.filter((id) => idSet.has(id)));
    setWorkspaceScreen((prev) => {
      if (
        (prev.type === 'details' || prev.type === 'edit') &&
        !idSet.has(prev.productId)
      ) {
        return { type: 'list' };
      }
      return prev;
    });
  }, [products]);

  useEffect(() => {
    if (!openMenuProductId) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target as Node)
      ) {
        setOpenMenuProductId(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenuProductId(null);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [openMenuProductId]);

  const statusStockFilter: ProductStatusStockFilter = useMemo(() => {
    switch (activeSubNavId) {
      case 'prod-active':
        return 'active';
      case 'prod-draft':
        return 'draft';
      case 'prod-out-of-stock':
        return 'out-of-stock';
      case 'prod-in-stock':
        return 'in-stock';
      default:
        return 'all';
    }
  }, [activeSubNavId]);

  const catalogueMap = useMemo(
    () => new Map(catalogues.map((c) => [c.id, c])),
    [catalogues]
  );

  // KPI Metrics
  const kpiStats = useMemo(() => {
    let activeCount = 0;
    let draftCount = 0;
    let outOfStockCount = 0;
    for (const p of products) {
      if (p.status === 'active') activeCount += 1;
      else draftCount += 1;
      if (p.stockQuantity <= 0) outOfStockCount += 1;
    }
    return {
      total: products.length,
      active: activeCount,
      draft: draftCount,
      outOfStock: outOfStockCount,
    };
  }, [products]);

  const filteredProducts = useMemo(() => {
    if (selectedCatalogueFilterId === '__prompt__') return [];
    const q = searchQuery.trim().toLowerCase();
    const minP =
      minPriceInput.trim() !== '' ? Number.parseFloat(minPriceInput) : null;
    const maxP =
      maxPriceInput.trim() !== '' ? Number.parseFloat(maxPriceInput) : null;

    const list = products.filter((p) => {
      // Status / Stock Filter
      if (statusStockFilter === 'active' && p.status !== 'active') return false;
      if (statusStockFilter === 'draft' && p.status !== 'draft') return false;
      if (statusStockFilter === 'in-stock' && p.stockQuantity <= 0) return false;
      if (statusStockFilter === 'out-of-stock' && p.stockQuantity > 0)
        return false;

      // Catalogue Filter
      if (
        selectedCatalogueFilterId !== 'all' &&
        !p.catalogueIds.includes(selectedCatalogueFilterId)
      ) {
        return false;
      }

      // Price Range Filter
      if (minP !== null && Number.isFinite(minP) && p.sellingPrice < minP) {
        return false;
      }
      if (maxP !== null && Number.isFinite(maxP) && p.sellingPrice > maxP) {
        return false;
      }

      // Search Filter (Name, SKU, or Assigned Catalogue Name)
      if (q) {
        const assignedCatNames = p.catalogueIds
          .map((id) => catalogueMap.get(id)?.name ?? '')
          .join(' ')
          .toLowerCase();
        const subcategoryText = (p.subcategories ?? []).join(' ').toLowerCase();
        const matchesQuery =
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          assignedCatNames.includes(q) ||
          subcategoryText.includes(q);
        if (!matchesQuery) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'recent-updated':
          return b.updatedAt.localeCompare(a.updatedAt);
        case 'name-asc':
          return a.name.localeCompare(b.name);
        case 'price-asc':
          return a.sellingPrice - b.sellingPrice;
        case 'price-desc':
          return b.sellingPrice - a.sellingPrice;
        case 'recent-added':
        default:
          return b.createdAt.localeCompare(a.createdAt);
      }
    });
  }, [
    products,
    searchQuery,
    statusStockFilter,
    selectedCatalogueFilterId,
    minPriceInput,
    maxPriceInput,
    sortBy,
    catalogueMap,
  ]);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const selectedProducts = useMemo(
    () => products.filter((p) => selectedSet.has(p.id)),
    [products, selectedSet]
  );

  const areAllFilteredSelected =
    filteredProducts.length > 0 &&
    filteredProducts.every((p) => selectedSet.has(p.id));

  const toggleProductSelect = (productId: string) => {
    setSelectedIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  };

  const handleSelectAllFiltered = () => {
    setIsSelectionMode(true);
    if (areAllFilteredSelected) {
      const visibleIds = new Set(filteredProducts.map((p) => p.id));
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.has(id)));
      return;
    }
    setSelectedIds((prev) => {
      const merged = new Set(prev);
      for (const p of filteredProducts) merged.add(p.id);
      return Array.from(merged);
    });
  };

  const handleDeselectAll = () => {
    setSelectedIds([]);
    setIsSelectionMode(false);
  };

  const getAssignedCatalogueLabels = (p: Product): string[] =>
    p.catalogueIds
      .map((id) => catalogueMap.get(id)?.name)
      .filter((name): name is string => Boolean(name));

  // Sub-screens: Create / Edit / Details
  if (workspaceScreen.type === 'create') {
    return (
      <ProductFormView
        mode="create"
        defaultCatalogueId={
          selectedCatalogueFilterId !== 'all' &&
          selectedCatalogueFilterId !== '__prompt__'
            ? selectedCatalogueFilterId
            : undefined
        }
        catalogues={catalogues}
        onCancel={() => setWorkspaceScreen({ type: 'list' })}
        onSubmit={async (payload) => {
          const created = await Promise.resolve(onCreateProduct(payload));
          if (created?.id) {
            setWorkspaceScreen({ type: 'details', productId: created.id });
          } else {
            setWorkspaceScreen({ type: 'list' });
          }
        }}
      />
    );
  }

  if (workspaceScreen.type === 'edit') {
    const target = products.find((p) => p.id === workspaceScreen.productId);
    if (target) {
      return (
        <ProductFormView
          mode="edit"
          initialProduct={target}
          catalogues={catalogues}
          onCancel={() =>
            setWorkspaceScreen({ type: 'details', productId: target.id })
          }
          onSubmit={async (payload) => {
            await Promise.resolve(onUpdateProduct(target.id, payload));
            setWorkspaceScreen({ type: 'details', productId: target.id });
          }}
        />
      );
    }
  }

  if (workspaceScreen.type === 'details') {
    const target = products.find((p) => p.id === workspaceScreen.productId);
    if (target) {
      return (
        <>
          <ProductDetailsView
            product={target}
            catalogues={catalogues}
            onBack={() => setWorkspaceScreen({ type: 'list' })}
            onEdit={(prod) => setEditorTargets([prod])}
            onDuplicate={async (prod) => {
              const copy = await Promise.resolve(onDuplicateProduct(prod.id));
              if (copy?.id) {
                setWorkspaceScreen({ type: 'details', productId: copy.id });
              }
            }}
            onDelete={(prod) => setDeleteTargets([prod])}
            onToggleStatus={(prod) =>
              onChangeProductsStatus(
                [prod.id],
                prod.status === 'active' ? 'draft' : 'active'
              )
            }
            onPreviewPublic={(prod) => setPreviewTarget(prod)}
          />

          <AdvancedProductEditorModal
            isOpen={editorTargets.length > 0}
            items={editorTargets}
            catalogues={catalogues}
            subcategories={subcategories}
            onClose={() => setEditorTargets([])}
            onSaveProducts={onSaveEditedProducts}
            onAddSubcategory={onAddSubcategory}
            onRenameSubcategory={onRenameSubcategory}
            onDeleteSubcategory={onDeleteSubcategory}
          />

          <ProductPreviewModal
            previewProduct={
              previewTarget ? toPublicProductPreview(previewTarget) : null
            }
            storeName={businessName}
            catalogueNames={
              previewTarget ? getAssignedCatalogueLabels(previewTarget) : []
            }
            onClose={() => setPreviewTarget(null)}
          />

          <DeleteProductConfirmModal
            productsToDelete={deleteTargets}
            onClose={() => setDeleteTargets([])}
            onConfirmDelete={() => {
              onDeleteProducts(deleteTargets.map((p) => p.id));
              setDeleteTargets([]);
              setWorkspaceScreen({ type: 'list' });
            }}
          />
        </>
      );
    }
  }

  const renderThreeDotMenu = (product: Product) => (
    <div
      role="menu"
      aria-label={`Actions for ${product.name}`}
      className="absolute right-0 top-full z-40 mt-1.5 w-56 rounded-2xl border border-[#1E2D47] bg-[#0D1729] p-1.5 shadow-[0_24px_60px_-14px_rgba(2,6,23,0.95)]"
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        role="menuitem"
        onClick={() => {
          setOpenMenuProductId(null);
          setWorkspaceScreen({ type: 'details', productId: product.id });
        }}
        className="flex min-h-[36px] w-full items-center gap-2.5 rounded-xl px-3 py-1.5 text-left text-xs font-medium text-white hover:bg-[#101C32] hover:text-[#00C6E8]"
      >
        <Eye className="h-3.5 w-3.5 text-[#00C6E8]" aria-hidden="true" />
        <span>View Product</span>
      </button>

      <button
        type="button"
        role="menuitem"
        onClick={() => {
          setOpenMenuProductId(null);
          setEditorTargets([product]);
        }}
        className="flex min-h-[36px] w-full items-center gap-2.5 rounded-xl px-3 py-1.5 text-left text-xs font-medium text-white hover:bg-[#101C32] hover:text-[#00C6E8]"
      >
        <Edit3 className="h-3.5 w-3.5 text-[#00C6E8]" aria-hidden="true" />
        <span>Edit Product</span>
      </button>

      <button
        type="button"
        role="menuitem"
        onClick={() => {
          setOpenMenuProductId(null);
          onDuplicateProduct(product.id);
        }}
        className="flex min-h-[36px] w-full items-center gap-2.5 rounded-xl px-3 py-1.5 text-left text-xs font-medium text-white hover:bg-[#101C32] hover:text-[#00C6E8]"
      >
        <Copy className="h-3.5 w-3.5 text-[#00C6E8]" aria-hidden="true" />
        <span>Duplicate Product</span>
      </button>

      <button
        type="button"
        role="menuitem"
        onClick={() => {
          setOpenMenuProductId(null);
          setMoveTargets([product]);
        }}
        className="flex min-h-[36px] w-full items-center gap-2.5 rounded-xl px-3 py-1.5 text-left text-xs font-medium text-white hover:bg-[#101C32] hover:text-[#00C6E8]"
      >
        <FolderInput className="h-3.5 w-3.5 text-[#00C6E8]" aria-hidden="true" />
        <span>Move to Another Catalogue</span>
      </button>

      <button
        type="button"
        role="menuitem"
        onClick={() => {
          setOpenMenuProductId(null);
          onChangeProductsStatus(
            [product.id],
            product.status === 'active' ? 'draft' : 'active'
          );
        }}
        className="flex min-h-[36px] w-full items-center gap-2.5 rounded-xl px-3 py-1.5 text-left text-xs font-medium text-white hover:bg-[#101C32] hover:text-[#00C6E8]"
      >
        <CheckCircle2 className="h-3.5 w-3.5 text-[#00C6E8]" aria-hidden="true" />
        <span>
          {product.status === 'active' ? 'Change Status: Move to Draft' : 'Change Status: Activate'}
        </span>
      </button>

      <button
        type="button"
        role="menuitem"
        onClick={() => {
          setOpenMenuProductId(null);
          setPreviewTarget(product);
        }}
        className="flex min-h-[36px] w-full items-center gap-2.5 rounded-xl px-3 py-1.5 text-left text-xs font-medium text-white hover:bg-[#101C32] hover:text-[#00C6E8]"
      >
        <Eye className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
        <span>Public Preview</span>
      </button>

      <div className="my-1 border-t border-[#1E2D47]" />

      <button
        type="button"
        role="menuitem"
        onClick={() => {
          setOpenMenuProductId(null);
          setDeleteTargets([product]);
        }}
        className="flex min-h-[36px] w-full items-center gap-2.5 rounded-xl px-3 py-1.5 text-left text-xs font-medium text-rose-300 hover:bg-rose-950/50 hover:text-rose-200"
      >
        <Trash2 className="h-3.5 w-3.5 text-rose-400" aria-hidden="true" />
        <span>Delete Product</span>
      </button>
    </div>
  );

  const showCheckboxes = isSelectionMode || selectedIds.length > 0;
  const activeCatalogueObj =
    selectedCatalogueFilterId !== 'all' &&
    selectedCatalogueFilterId !== '__prompt__'
      ? catalogueMap.get(selectedCatalogueFilterId) ?? null
      : null;

  return (
    <div className="space-y-5">
      {/* Top Toolbar */}
      <section
        aria-label="Products workspace toolbar"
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
                {activeCatalogueObj ? activeCatalogueObj.name : 'Products'}
              </span>
            </p>
            <div className="mt-1 flex flex-wrap items-baseline gap-2.5">
              <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white">
                Products
              </h1>
              <span className="text-xs sm:text-sm font-medium tabular-nums text-[#94A3B8]">
                {filteredProducts.length}{' '}
                {filteredProducts.length === 1 ? 'product' : 'products'}
                {filteredProducts.length !== products.length &&
                  ` of ${products.length} total`}
              </span>
            </div>
          </div>

          {/* Primary Toolbar Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onRefreshProducts}
              aria-label="Refresh products"
              title="Refresh products"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#1E2D47] bg-[#0D1729] text-[#CBD5E1] hover:border-[#00C6E8]/50 hover:text-[#00C6E8]"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
            </button>

            {products.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    if (showCheckboxes) {
                      handleDeselectAll();
                    } else {
                      setIsSelectionMode(true);
                    }
                  }}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold whitespace-nowrap ${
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
                  className="inline-flex min-h-[40px] items-center rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-xs font-semibold text-[#CBD5E1] hover:border-[#00C6E8]/50 hover:text-white whitespace-nowrap"
                >
                  {areAllFilteredSelected ? 'Deselect All' : 'Select All'}
                </button>
              </>
            )}

            {/* Grid / Table View Switcher */}
            <div
              role="group"
              aria-label="Product layout view"
              className="inline-flex items-center rounded-xl border border-[#1E2D47] bg-[#050B18] p-1"
            >
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-label="Grid view"
                aria-pressed={viewMode === 'grid'}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-[#1261FF] text-white'
                    : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                <LayoutGrid className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                aria-label="Table list view"
                aria-pressed={viewMode === 'table'}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                  viewMode === 'table'
                    ? 'bg-[#1261FF] text-white'
                    : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                <List className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setWorkspaceScreen({ type: 'create' })}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-4 text-xs sm:text-sm font-semibold text-white shadow-[0_8px_22px_-8px_rgba(0,198,232,0.55)] hover:brightness-110 active:scale-[0.985] whitespace-nowrap"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add New Product</span>
            </button>
          </div>
        </div>

        {/* Search, Filter & Sort Controls Row */}
        <div className="mt-4 space-y-3 border-t border-[#1E2D47] pt-3.5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products by name, SKU, or catalogue..."
                aria-label="Search products"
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
              {/* Filter by Status / Stock */}
              <div
                role="group"
                aria-label="Filter products by status and stock"
                className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-[#1E2D47] bg-[#050B18] p-1"
              >
                {(
                  [
                    { id: 'prod-all', filter: 'all', label: 'All' },
                    { id: 'prod-active', filter: 'active', label: 'Active' },
                    { id: 'prod-draft', filter: 'draft', label: 'Draft' },
                    { id: 'prod-in-stock', filter: 'in-stock', label: 'In Stock' },
                    { id: 'prod-out-of-stock', filter: 'out-of-stock', label: 'Out of Stock' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onSelectStatusFilterSubNav(tab.id)}
                    className={`min-h-[30px] rounded-lg px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      statusStockFilter === tab.filter
                        ? 'bg-[#1261FF] text-white'
                        : 'text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Catalogue Filter */}
            <select
              value={selectedCatalogueFilterId}
              onChange={(e) => onSelectCatalogueFilter(e.target.value)}
              aria-label="Filter by catalogue"
              className="h-10 rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs font-semibold text-white focus:border-[#00C6E8] focus:outline-none"
            >
              <option value="all">Catalogue: All Catalogues</option>
              <option value="__prompt__">Browse by Catalogue...</option>
              {catalogues.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  Catalogue: {cat.name}
                </option>
              ))}
            </select>

            {/* Price Range Inputs */}
            <div className="flex items-center gap-1.5 rounded-xl border border-[#1E2D47] bg-[#050B18] px-2.5 h-10">
              <span className="text-[11px] font-semibold text-[#94A3B8]">₹</span>
              <input
                type="number"
                min="0"
                value={minPriceInput}
                onChange={(e) => setMinPriceInput(e.target.value)}
                placeholder="Min"
                aria-label="Minimum price filter"
                className="w-16 bg-transparent text-xs tabular-nums text-white placeholder:text-slate-500 focus:outline-none"
              />
              <span className="text-xs text-[#64748B]">–</span>
              <input
                type="number"
                min="0"
                value={maxPriceInput}
                onChange={(e) => setMaxPriceInput(e.target.value)}
                placeholder="Max"
                aria-label="Maximum price filter"
                className="w-16 bg-transparent text-xs tabular-nums text-white placeholder:text-slate-500 focus:outline-none"
              />
            </div>

            {/* Sort Dropdown */}
            <div className="relative flex items-center ml-auto">
              <ArrowUpDown
                className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[#00C6E8]"
                aria-hidden="true"
              />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as ProductSortOption)}
                aria-label="Sort products"
                className="h-10 rounded-xl border border-[#1E2D47] bg-[#050B18] pl-8 pr-3 text-xs font-semibold text-white focus:border-[#00C6E8] focus:outline-none"
              >
                <option value="recent-added">Sort: Recently Added</option>
                <option value="recent-updated">Sort: Recently Updated</option>
                <option value="name-asc">Sort: Name (A–Z)</option>
                <option value="price-asc">Sort: Price Low to High</option>
                <option value="price-desc">Sort: Price High to Low</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* Product Overview KPI Cards */}
      <section
        aria-label="Product summary metrics"
        className="grid grid-cols-2 gap-3.5 xl:grid-cols-4"
      >
        {[
          {
            id: 'prod-all',
            label: 'Total Products',
            value: kpiStats.total,
            tone: 'text-white',
          },
          {
            id: 'prod-active',
            label: 'Active Products',
            value: kpiStats.active,
            tone: 'text-emerald-400',
          },
          {
            id: 'prod-draft',
            label: 'Draft Products',
            value: kpiStats.draft,
            tone: 'text-amber-300',
          },
          {
            id: 'prod-out-of-stock',
            label: 'Out of Stock Products',
            value: kpiStats.outOfStock,
            tone: kpiStats.outOfStock > 0 ? 'text-rose-400' : 'text-white',
          },
        ].map((card) => (
          <button
            key={card.id}
            type="button"
            onClick={() => onSelectStatusFilterSubNav(card.id)}
            className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-4 text-left transition-colors hover:border-[#00C6E8]/45"
          >
            <p className="text-xs font-medium text-[#94A3B8]">{card.label}</p>
            <p
              className={`mt-1.5 font-display text-2xl font-bold tabular-nums ${card.tone}`}
            >
              {card.value}
            </p>
          </button>
        ))}
      </section>

      {/* Bulk Action Toolbar */}
      {selectedIds.length > 0 && (
        <section
          aria-label="Bulk product actions"
          className="flex flex-col gap-3 rounded-2xl border border-[#00C6E8]/45 bg-[#0D1729] p-4 shadow-lg xl:flex-row xl:items-center xl:justify-between"
        >
          <div className="flex items-center gap-3">
            <span className="font-display text-sm sm:text-base font-bold tabular-nums text-[#00C6E8]">
              {selectedIds.length}{' '}
              {selectedIds.length === 1
                ? 'Product Selected'
                : 'Products Selected'}
            </span>
            <button
              type="button"
              onClick={handleSelectAllFiltered}
              className="text-xs font-semibold text-white hover:text-[#00C6E8]"
            >
              Select All
            </button>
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
              onClick={() => setEditorTargets(selectedProducts)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-3.5 text-xs font-semibold text-white shadow-sm hover:brightness-110 whitespace-nowrap"
            >
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                Edit {selectedProducts.length}{' '}
                {selectedProducts.length === 1 ? 'Item' : 'Items'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMoveTargets(selectedProducts)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#00C6E8]/45 bg-[#101C32] px-3.5 text-xs font-semibold text-[#00C6E8] hover:bg-[#1261FF]/15 whitespace-nowrap"
            >
              <FolderInput className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Move Selected Products to Catalogue</span>
            </button>

            <button
              type="button"
              onClick={() => onChangeProductsStatus(selectedIds, 'active')}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#1E2D47] bg-[#101C32] px-3 text-xs font-semibold text-white hover:border-[#00C6E8]/50 whitespace-nowrap"
            >
              <span>Activate Selected Products</span>
            </button>

            <button
              type="button"
              onClick={() => onChangeProductsStatus(selectedIds, 'draft')}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#1E2D47] bg-[#101C32] px-3 text-xs font-semibold text-[#CBD5E1] hover:border-[#00C6E8]/50 hover:text-white whitespace-nowrap"
            >
              <span>Draft Selected Products</span>
            </button>

            <button
              type="button"
              onClick={() => setDeleteTargets(selectedProducts)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-950/35 px-3 text-xs font-semibold text-rose-200 hover:bg-rose-950/60 whitespace-nowrap"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Delete Selected Products</span>
            </button>
          </div>
        </section>
      )}

      {/* Main Content Area: Empty States OR Grid / Table Product List */}
      <div ref={menuContainerRef}>
        {selectedCatalogueFilterId === '__prompt__' ? (
          <section className="rounded-2xl border border-dashed border-[#1E2D47] bg-[#101C32] px-6 py-14 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#1E2D47] bg-[#0D1729] text-[#00C6E8]">
              <BookOpen className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="mt-4 font-display text-lg font-bold text-white">
              Select a catalogue to view its products.
            </h2>
            <p className="mx-auto mt-1 max-w-md text-xs sm:text-sm text-[#94A3B8]">
              Pick any catalogue below or from the left sidebar to inspect and manage its assigned products.
            </p>
            {catalogues.length > 0 && (
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                {catalogues.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => onSelectCatalogueFilter(cat.id)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 text-xs font-semibold text-white hover:border-[#00C6E8]"
                  >
                    <BookOpen className="h-3.5 w-3.5 text-[#00C6E8]" aria-hidden="true" />
                    <span>{cat.name}</span>
                  </button>
                ))}
              </div>
            )}
          </section>
        ) : products.length === 0 ? (
          <section className="rounded-2xl border border-dashed border-[#1E2D47] bg-[#101C32] px-6 py-16 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#1E2D47] bg-[#0D1729] text-[#00C6E8]">
              <Package className="h-7 w-7" aria-hidden="true" />
            </div>
            <h2 className="mt-4 font-display text-lg sm:text-xl font-bold text-white">
              No products added yet.
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-[#94A3B8]">
              Start building your product catalogue by adding your first product.
            </p>
            <button
              type="button"
              onClick={() => setWorkspaceScreen({ type: 'create' })}
              className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-5 text-sm font-semibold text-white shadow-[0_8px_22px_-8px_rgba(0,198,232,0.55)] hover:brightness-110"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add New Product</span>
            </button>
          </section>
        ) : filteredProducts.length === 0 ? (
          <section className="rounded-2xl border border-dashed border-[#1E2D47] bg-[#101C32] px-6 py-14 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#1E2D47] bg-[#0D1729] text-[#00C6E8]">
              <Search className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mt-4 font-display text-lg font-bold text-white">
              No products found. Try another search.
            </h2>
            <p className="mx-auto mt-1 max-w-md text-xs sm:text-sm text-[#94A3B8]">
              Try adjusting your search query, status filter, catalogue, or price range.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setMinPriceInput('');
                setMaxPriceInput('');
                onSelectCatalogueFilter('all');
                onSelectStatusFilterSubNav('prod-all');
              }}
              className="mt-5 inline-flex min-h-[38px] items-center rounded-xl border border-[#1E2D47] bg-[#0D1729] px-4 text-xs font-semibold text-[#00C6E8] hover:border-[#00C6E8]/60"
            >
              Clear All Filters
            </button>
          </section>
        ) : viewMode === 'grid' ? (
          /* GRID VIEW */
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filteredProducts.map((product) => {
              const primaryImg = getPrimaryProductImage(product);
              const isChecked = selectedSet.has(product.id);
              const catNames = getAssignedCatalogueLabels(product);
              const isMenuOpen = openMenuProductId === product.id;

              return (
                <article
                  key={product.id}
                  onClick={() =>
                    setWorkspaceScreen({ type: 'details', productId: product.id })
                  }
                  className="group relative flex cursor-pointer flex-col rounded-2xl border border-[#1E2D47] bg-[#101C32] transition-colors hover:border-[#00C6E8]/50"
                >
                  {/* Thumbnail + Selection Overlay */}
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-t-2xl border-b border-[#1E2D47] bg-[#050B18]">
                    {primaryImg ? (
                      <img
                        src={primaryImg.url}
                        alt={product.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <Package
                          className="h-9 w-9 text-[#1E3A6E]"
                          aria-hidden="true"
                        />
                      </div>
                    )}

                    {/* Selection Checkbox */}
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={isChecked}
                      aria-label={`Select ${product.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsSelectionMode(true);
                        toggleProductSelect(product.id);
                      }}
                      className={`absolute left-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#1E2D47] bg-[#050B18]/85 backdrop-blur-sm transition-opacity ${
                        showCheckboxes || isChecked
                          ? 'opacity-100'
                          : 'opacity-0 group-hover:opacity-100'
                      }`}
                    >
                      {isChecked ? (
                        <Check className="h-4 w-4 text-[#00C6E8]" aria-hidden="true" />
                      ) : (
                        <Square className="h-4 w-4 text-[#94A3B8]" aria-hidden="true" />
                      )}
                    </button>

                    {/* Three-dot Menu Trigger */}
                    <div className="absolute right-2.5 top-2.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenMenuProductId((prev) =>
                            prev === product.id ? null : product.id
                          );
                        }}
                        aria-label={`More actions for ${product.name}`}
                        aria-expanded={isMenuOpen}
                        aria-haspopup="menu"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#1E2D47] bg-[#050B18]/85 text-[#CBD5E1] backdrop-blur-sm hover:text-white"
                      >
                        <MoreVertical className="h-4 w-4" aria-hidden="true" />
                      </button>

                      {isMenuOpen && renderThreeDotMenu(product)}
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-sm sm:text-base font-bold text-white line-clamp-2">
                        {product.name}
                      </h3>
                      <span
                        className={`shrink-0 text-[11px] font-bold ${
                          product.status === 'active'
                            ? 'text-emerald-400'
                            : 'text-amber-300'
                        }`}
                      >
                        {product.status === 'active' ? 'Active' : 'Draft'}
                      </span>
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-baseline gap-2 tabular-nums">
                      <span className="font-display text-base font-bold text-[#00C6E8]">
                        {formatMoney(product.sellingPrice, 'INR')}
                      </span>
                      <span className="text-[11px] text-[#94A3B8]">
                        / {product.unit}
                      </span>
                      {product.basePrice !== undefined &&
                        product.basePrice > product.sellingPrice && (
                          <span className="text-xs text-[#64748B] line-through">
                            {formatMoney(product.basePrice, 'INR')}
                          </span>
                        )}
                      {product.mrp !== null &&
                        product.mrp > product.sellingPrice && (
                          <span className="text-xs text-[#64748B] line-through">
                            {formatMoney(product.mrp, 'INR')}
                          </span>
                        )}
                      {formatDiscountBadgeLabel(product.discount) && (
                        <span className="text-[11px] font-bold text-emerald-400">
                          · {formatDiscountBadgeLabel(product.discount)}
                        </span>
                      )}
                    </div>

                    <dl className="mt-3 space-y-1 border-t border-[#1E2D47] pt-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <dt className="text-[#94A3B8]">SKU</dt>
                        <dd className="font-mono text-[#CBD5E1] truncate">
                          {product.sku || '—'}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <dt className="text-[#94A3B8]">Catalogue</dt>
                        <dd className="text-white truncate max-w-[180px]">
                          {catNames.length > 0 ? catNames.join(', ') : 'Unassigned'}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-2 tabular-nums">
                        <dt className="text-[#94A3B8]">Stock</dt>
                        <dd
                          className={
                            product.stockQuantity === 0 ||
                            product.stockAvailabilityStatus === 'out-of-stock'
                              ? 'font-semibold text-rose-400'
                              : product.stockAvailabilityStatus === 'low-stock'
                                ? 'font-semibold text-amber-300'
                                : 'font-semibold text-white'
                          }
                        >
                          {product.stockQuantity === 0
                            ? 'Out of Stock'
                            : product.stockAvailabilityStatus === 'discontinued'
                              ? 'Discontinued'
                              : `${product.stockQuantity} ${product.unit}`}
                        </dd>
                      </div>
                      {product.subcategories &&
                        product.subcategories.length > 0 && (
                          <div className="flex items-center justify-between gap-2">
                            <dt className="text-[#94A3B8]">Subcategory</dt>
                            <dd className="text-[#CBD5E1] truncate max-w-[180px]">
                              {product.subcategories.join(', ')}
                            </dd>
                          </div>
                        )}
                    </dl>

                    <div className="mt-3 flex items-center justify-between text-[11px] text-[#64748B]">
                      <span>
                        Updated {formatShortDate(product.updatedAt)}
                        {product.weight ? ` · ${product.weight}` : ''}
                      </span>
                      {product.variants.length > 0 && (
                        <span className="tabular-nums text-[#94A3B8]">
                          {product.variants.length} variants
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          /* TABLE / LIST VIEW */
          <section className="overflow-hidden rounded-2xl border border-[#1E2D47] bg-[#101C32]">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[#1E2D47] bg-[#0D1729] text-xs font-semibold text-[#94A3B8]">
                    <th className="w-10 px-3 py-3">
                      <button
                        type="button"
                        onClick={handleSelectAllFiltered}
                        aria-label="Toggle select all products"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#CBD5E1] hover:text-[#00C6E8]"
                      >
                        {areAllFilteredSelected ? (
                          <CheckSquare className="h-4 w-4 text-[#00C6E8]" />
                        ) : (
                          <Square className="h-4 w-4" />
                        )}
                      </button>
                    </th>
                    <th className="px-3 py-3">Product</th>
                    <th className="px-3 py-3">SKU</th>
                    <th className="px-3 py-3">Catalogue</th>
                    <th className="px-3 py-3 text-right">Price</th>
                    <th className="px-3 py-3 text-right">Stock</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3">Updated</th>
                    <th className="w-12 px-3 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E2D47]">
                  {filteredProducts.map((product) => {
                    const primaryImg = getPrimaryProductImage(product);
                    const isChecked = selectedSet.has(product.id);
                    const catNames = getAssignedCatalogueLabels(product);
                    const isMenuOpen = openMenuProductId === product.id;

                    return (
                      <tr
                        key={product.id}
                        onClick={() =>
                          setWorkspaceScreen({
                            type: 'details',
                            productId: product.id,
                          })
                        }
                        className="cursor-pointer transition-colors hover:bg-[#0D1729]/70"
                      >
                        <td
                          className="px-3 py-3"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={isChecked}
                            aria-label={`Select ${product.name}`}
                            onClick={() => {
                              setIsSelectionMode(true);
                              toggleProductSelect(product.id);
                            }}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg"
                          >
                            {isChecked ? (
                              <span className="flex h-5 w-5 items-center justify-center rounded-md bg-gradient-to-r from-[#1261FF] to-[#00C6E8] text-white">
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              </span>
                            ) : (
                              <Square
                                className="h-4 w-4 text-[#64748B]"
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        </td>

                        <td className="px-3 py-3">
                          <div className="flex items-center gap-3 min-w-[200px]">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#1E2D47] bg-[#050B18]">
                              {primaryImg ? (
                                <img
                                  src={primaryImg.url}
                                  alt={product.name}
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
                              <p className="font-display font-bold text-white truncate max-w-[220px]">
                                {product.name}
                              </p>
                              {product.variants.length > 0 && (
                                <p className="text-[11px] tabular-nums text-[#94A3B8]">
                                  {product.variants.length} variants
                                </p>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="px-3 py-3 font-mono text-xs text-[#CBD5E1] whitespace-nowrap">
                          {product.sku || '—'}
                        </td>

                        <td className="px-3 py-3 text-xs text-[#CBD5E1] max-w-[180px] truncate">
                          {catNames.length > 0 ? catNames.join(', ') : 'Unassigned'}
                        </td>

                        <td className="px-3 py-3 text-right font-semibold tabular-nums text-[#00C6E8] whitespace-nowrap">
                          {formatMoney(product.sellingPrice, 'INR')}
                        </td>

                        <td
                          className={`px-3 py-3 text-right font-semibold tabular-nums whitespace-nowrap ${
                            product.stockQuantity === 0
                              ? 'text-rose-400'
                              : 'text-white'
                          }`}
                        >
                          {product.stockQuantity === 0
                            ? 'Out of Stock'
                            : product.stockQuantity}
                        </td>

                        <td
                          className={`px-3 py-3 text-xs font-semibold whitespace-nowrap ${
                            product.status === 'active'
                              ? 'text-emerald-400'
                              : 'text-amber-300'
                          }`}
                        >
                          {product.status === 'active' ? 'Active' : 'Draft'}
                        </td>

                        <td className="px-3 py-3 text-xs text-[#94A3B8] whitespace-nowrap">
                          {formatShortDate(product.updatedAt)}
                        </td>

                        <td
                          className="relative px-3 py-3 text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setOpenMenuProductId((prev) =>
                                prev === product.id ? null : product.id
                              )
                            }
                            aria-label={`More actions for ${product.name}`}
                            aria-expanded={isMenuOpen}
                            aria-haspopup="menu"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#94A3B8] hover:bg-[#0D1729] hover:text-white"
                          >
                            <MoreVertical className="h-4 w-4" aria-hidden="true" />
                          </button>

                          {isMenuOpen && renderThreeDotMenu(product)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>

      {/* Modals: Public Preview, Move to Catalogue, Delete Confirm */}
      <ProductPreviewModal
        previewProduct={
          previewTarget ? toPublicProductPreview(previewTarget) : null
        }
        storeName={businessName}
        catalogueNames={
          previewTarget ? getAssignedCatalogueLabels(previewTarget) : []
        }
        onClose={() => setPreviewTarget(null)}
      />

      <MoveToCatalogueModal
        productsToMove={moveTargets}
        catalogues={catalogues}
        onClose={() => setMoveTargets([])}
        onConfirmMove={(targetCatId, mode) => {
          onMoveProductsToCatalogue(
            moveTargets.map((p) => p.id),
            targetCatId,
            mode
          );
          setMoveTargets([]);
        }}
      />

      <DeleteProductConfirmModal
        productsToDelete={deleteTargets}
        onClose={() => setDeleteTargets([])}
        onConfirmDelete={() => {
          onDeleteProducts(deleteTargets.map((p) => p.id));
          setDeleteTargets([]);
        }}
      />

      <AdvancedProductEditorModal
        isOpen={editorTargets.length > 0}
        items={editorTargets}
        catalogues={catalogues}
        subcategories={subcategories}
        onClose={() => setEditorTargets([])}
        onSaveProducts={onSaveEditedProducts}
        onAddSubcategory={onAddSubcategory}
        onRenameSubcategory={onRenameSubcategory}
        onDeleteSubcategory={onDeleteSubcategory}
      />
    </div>
  );
}

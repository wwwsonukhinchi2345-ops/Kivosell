import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Eye,
  EyeOff,
  Lock,
  Package,
  Star,
} from 'lucide-react';
import { useMemo } from 'react';
import type { Catalogue, Product } from '../../../types/portal';
import type {
  StoreBuilderConfig,
  StoreCatalogueDisplayConfig,
  StoreProductCardStyle,
  StoreProductDisplayConfig,
} from '../../../types/storeBuilder';
import { getPublicStoreCatalogues } from '../../../utils/storeBuilderStorage';
import { formatMoney } from '../../payments/paymentUtils';

interface StoreCatalogueDisplayPanelProps {
  catalogues: Catalogue[];
  config: StoreBuilderConfig;
  onChangeCatalogueDisplay: (next: StoreCatalogueDisplayConfig) => void;
  onToggleCataloguePublished: (catalogueId: string, publish: boolean) => void;
}

export function StoreCatalogueDisplayPanel({
  catalogues,
  config,
  onChangeCatalogueDisplay,
  onToggleCataloguePublished,
}: StoreCatalogueDisplayPanelProps) {
  const { catalogueDisplay } = config;
  const hiddenSet = useMemo(
    () => new Set(catalogueDisplay.hiddenCatalogueIds),
    [catalogueDisplay.hiddenCatalogueIds]
  );
  const featuredSet = useMemo(
    () => new Set(catalogueDisplay.featuredCatalogueIds),
    [catalogueDisplay.featuredCatalogueIds]
  );

  const orderedCatalogues = useMemo(() => {
    const orderMap = new Map<string, number>();
    catalogueDisplay.catalogueOrderIds.forEach((id, idx) =>
      orderMap.set(id, idx)
    );
    return [...catalogues].sort((a, b) => {
      const idxA = orderMap.get(a.id) ?? Number.MAX_SAFE_INTEGER;
      const idxB = orderMap.get(b.id) ?? Number.MAX_SAFE_INTEGER;
      if (idxA !== idxB) return idxA - idxB;
      return a.name.localeCompare(b.name);
    });
  }, [catalogues, catalogueDisplay.catalogueOrderIds]);

  const publishedCount = catalogues.filter(
    (c) => c.visibility === 'published'
  ).length;
  const draftCount = catalogues.length - publishedCount;
  const publiclyVisibleCount = getPublicStoreCatalogues(catalogues, config).length;

  const moveCatalogueOrder = (catId: string, dir: -1 | 1) => {
    const currentOrder = orderedCatalogues.map((c) => c.id);
    const idx = currentOrder.indexOf(catId);
    const nextIdx = idx + dir;
    if (idx < 0 || nextIdx < 0 || nextIdx >= currentOrder.length) return;
    const copy = [...currentOrder];
    const [removed] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, removed);
    onChangeCatalogueDisplay({
      ...catalogueDisplay,
      catalogueOrderIds: copy,
    });
  };

  const toggleHidden = (catId: string) => {
    const exists = hiddenSet.has(catId);
    onChangeCatalogueDisplay({
      ...catalogueDisplay,
      hiddenCatalogueIds: exists
        ? catalogueDisplay.hiddenCatalogueIds.filter((id) => id !== catId)
        : [...catalogueDisplay.hiddenCatalogueIds, catId],
    });
  };

  const toggleFeatured = (catId: string) => {
    const exists = featuredSet.has(catId);
    onChangeCatalogueDisplay({
      ...catalogueDisplay,
      featuredCatalogueIds: exists
        ? catalogueDisplay.featuredCatalogueIds.filter((id) => id !== catId)
        : [...catalogueDisplay.featuredCatalogueIds, catId],
    });
  };

  return (
    <div className="space-y-6">
      {/* Summary & Public Visibility Rule */}
      <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold text-white">
              Catalogue Display Settings
            </h2>
            <p className="mt-0.5 text-xs text-[#94A3B8]">
              Synced directly with your Phase 2 Catalogues. Draft catalogues stay strictly hidden from buyers.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="rounded-lg border border-emerald-500/35 bg-emerald-950/35 px-2.5 py-1 font-semibold text-emerald-300">
              {publiclyVisibleCount} Shown on Store
            </span>
            <span className="rounded-lg border border-amber-500/35 bg-amber-950/35 px-2.5 py-1 font-semibold text-amber-300">
              {draftCount} Draft (Hidden)
            </span>
          </div>
        </div>

        {/* Layout & Card Settings */}
        <div className="grid grid-cols-1 gap-4 border-t border-[#1E2D47] pt-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs font-semibold text-[#CBD5E1]">
              Layout Mode
            </label>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              {(['grid', 'list'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() =>
                    onChangeCatalogueDisplay({
                      ...catalogueDisplay,
                      layout: mode,
                    })
                  }
                  className={`min-h-[36px] rounded-xl border text-xs font-semibold capitalize ${
                    catalogueDisplay.layout === mode
                      ? 'border-[#00C6E8] bg-[#1261FF]/20 text-[#00C6E8]'
                      : 'border-[#1E2D47] bg-[#0D1729] text-[#CBD5E1]'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#CBD5E1]">
              Grid Columns
            </label>
            <div className="mt-1.5 grid grid-cols-3 gap-2">
              {([2, 3, 4] as const).map((cols) => (
                <button
                  key={cols}
                  type="button"
                  onClick={() =>
                    onChangeCatalogueDisplay({
                      ...catalogueDisplay,
                      columns: cols,
                    })
                  }
                  className={`min-h-[36px] rounded-xl border text-xs font-semibold ${
                    catalogueDisplay.columns === cols
                      ? 'border-[#00C6E8] bg-[#1261FF]/20 text-[#00C6E8]'
                      : 'border-[#1E2D47] bg-[#0D1729] text-[#CBD5E1]'
                  }`}
                >
                  {cols} Cols
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#CBD5E1]">
              Catalogue Card Style
            </label>
            <select
              value={catalogueDisplay.cardStyle}
              onChange={(e) =>
                onChangeCatalogueDisplay({
                  ...catalogueDisplay,
                  cardStyle: e.target
                    .value as StoreCatalogueDisplayConfig['cardStyle'],
                })
              }
              className="mt-1.5 h-9 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs text-white focus:border-[#00C6E8] focus:outline-none"
            >
              <option value="clean-card">Clean Card</option>
              <option value="overlay">Overlay Cover</option>
              <option value="compact-row">Compact Row</option>
            </select>
          </div>

          <div className="flex items-end">
            <label className="flex min-h-[36px] w-full cursor-pointer items-center justify-between rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-xs font-semibold text-white">
              <span>Display Product Count</span>
              <input
                type="checkbox"
                checked={catalogueDisplay.showProductCount}
                onChange={(e) =>
                  onChangeCatalogueDisplay({
                    ...catalogueDisplay,
                    showProductCount: e.target.checked,
                  })
                }
                className="h-4 w-4 accent-[#00C6E8]"
              />
            </label>
          </div>
        </div>
      </section>

      {/* Catalogue Rows */}
      <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6 space-y-3">
        <h3 className="font-display text-sm sm:text-base font-bold text-white">
          Manage Catalogue Visibility, Order & Featured Collections
        </h3>

        {orderedCatalogues.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#1E2D47] bg-[#0D1729] p-8 text-center">
            <BookOpen className="mx-auto h-7 w-7 text-[#00C6E8]" />
            <p className="mt-2 text-sm font-semibold text-white">
              No catalogues created yet
            </p>
            <p className="mt-1 text-xs text-[#94A3B8]">
              Create catalogues in Phase 2 Catalogues to display them here.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {orderedCatalogues.map((cat, idx) => {
              const isPublished = cat.visibility === 'published';
              const isHidden = hiddenSet.has(cat.id);
              const isFeatured = featuredSet.has(cat.id);
              return (
                <div
                  key={cat.id}
                  className="flex flex-col gap-3 rounded-xl border border-[#1E2D47] bg-[#0D1729] p-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#1E2D47] bg-[#050B18]">
                      {cat.coverImage ? (
                        <img
                          src={cat.coverImage}
                          alt={cat.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <BookOpen className="h-5 w-5 text-[#00C6E8]" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-white truncate">
                          {cat.name}
                        </p>
                        <span
                          className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${
                            isPublished
                              ? 'border-emerald-500/40 bg-emerald-950/45 text-emerald-300'
                              : 'border-amber-500/40 bg-amber-950/45 text-amber-300'
                          }`}
                        >
                          {isPublished ? 'Published' : 'Draft (Hidden)'}
                        </span>
                        {isPublished && isHidden && (
                          <span className="rounded-md border border-slate-500/40 bg-slate-800/60 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                            Hidden on Storefront
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-[#94A3B8]">
                        {cat.productCount}{' '}
                        {cat.productCount === 1 ? 'Product' : 'Products'}
                        {cat.category ? ` · ${cat.category}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onToggleCataloguePublished(cat.id, !isPublished)
                      }
                      className={`inline-flex min-h-[34px] items-center rounded-lg border px-2.5 text-xs font-semibold ${
                        isPublished
                          ? 'border-amber-500/35 bg-amber-950/35 text-amber-200 hover:bg-amber-950/55'
                          : 'border-emerald-500/40 bg-emerald-950/40 text-emerald-200 hover:bg-emerald-950/65'
                      }`}
                    >
                      {isPublished ? 'Move to Draft' : 'Publish Catalogue'}
                    </button>

                    {isPublished && (
                      <button
                        type="button"
                        onClick={() => toggleHidden(cat.id)}
                        className={`inline-flex min-h-[34px] items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold ${
                          isHidden
                            ? 'border-[#1E2D47] bg-[#050B18] text-[#94A3B8]'
                            : 'border-[#00C6E8]/40 bg-[#1261FF]/15 text-[#00C6E8]'
                        }`}
                      >
                        {isHidden ? (
                          <>
                            <EyeOff className="h-3.5 w-3.5" />
                            <span>Hidden</span>
                          </>
                        ) : (
                          <>
                            <Eye className="h-3.5 w-3.5" />
                            <span>Visible</span>
                          </>
                        )}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => toggleFeatured(cat.id)}
                      disabled={!isPublished}
                      title="Feature on storefront homepage"
                      className={`inline-flex min-h-[34px] items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold disabled:opacity-40 ${
                        isFeatured
                          ? 'border-amber-400/50 bg-amber-500/15 text-amber-300'
                          : 'border-[#1E2D47] bg-[#050B18] text-[#94A3B8]'
                      }`}
                    >
                      <Star className="h-3.5 w-3.5" />
                      <span>{isFeatured ? 'Featured' : 'Feature'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => moveCatalogueOrder(cat.id, -1)}
                      disabled={idx === 0}
                      aria-label={`Move ${cat.name} up`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#1E2D47] bg-[#050B18] text-[#CBD5E1] disabled:opacity-35"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveCatalogueOrder(cat.id, 1)}
                      disabled={idx === orderedCatalogues.length - 1}
                      aria-label={`Move ${cat.name} down`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#1E2D47] bg-[#050B18] text-[#CBD5E1] disabled:opacity-35"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

interface StoreProductDisplayPanelProps {
  catalogues: Catalogue[];
  products: Product[];
  config: StoreBuilderConfig;
  onChangeProductDisplay: (next: StoreProductDisplayConfig) => void;
}

export function StoreProductDisplayPanel({
  catalogues,
  products,
  config,
  onChangeProductDisplay,
}: StoreProductDisplayPanelProps) {
  const { productDisplay } = config;
  const publicCatalogues = useMemo(
    () => getPublicStoreCatalogues(catalogues, config),
    [catalogues, config]
  );
  const publicCatIds = useMemo(
    () => new Set(publicCatalogues.map((c) => c.id)),
    [publicCatalogues]
  );

  // Only active products belonging to published catalogues can be featured publicly
  const eligibleProducts = useMemo(
    () =>
      products.filter(
        (p) =>
          p.status === 'active' && p.catalogueIds.some((cid) => publicCatIds.has(cid))
      ),
    [products, publicCatIds]
  );

  const hiddenProductCount = products.length - eligibleProducts.length;

  const toggleProductGroup = (
    groupKey: 'featuredProductIds' | 'newArrivalProductIds' | 'bestSellerProductIds',
    productId: string
  ) => {
    const current = productDisplay[groupKey];
    const exists = current.includes(productId);
    onChangeProductDisplay({
      ...productDisplay,
      [groupKey]: exists
        ? current.filter((id) => id !== productId)
        : [...current, productId],
    });
  };

  return (
    <div className="space-y-6">
      {/* Privacy Protection Notice */}
      <div className="flex items-start gap-3 rounded-2xl border border-emerald-500/35 bg-emerald-950/25 p-4 text-xs text-emerald-200">
        <Lock className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
        <div>
          <p className="font-semibold">
            Merchant Private Fields Automatically Protected
          </p>
          <p className="mt-0.5 text-emerald-200/85">
            Manufacturer names, supplier names, internal purchase costs, and internal notes are never exposed on the Public Store. {hiddenProductCount > 0 ? `${hiddenProductCount} draft or unpublished-catalogue products are also automatically excluded.` : ''}
          </p>
        </div>
      </div>

      {/* Product Grid & Card Controls */}
      <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6 space-y-5">
        <div>
          <h2 className="font-display text-base sm:text-lg font-bold text-white">
            Product Display Settings
          </h2>
          <p className="mt-0.5 text-xs text-[#94A3B8]">
            Customize storefront product cards, image ratio, and public field visibility.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs font-semibold text-[#CBD5E1]">
              Product Layout
            </label>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              {(['grid', 'list'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() =>
                    onChangeProductDisplay({ ...productDisplay, layout: mode })
                  }
                  className={`min-h-[36px] rounded-xl border text-xs font-semibold capitalize ${
                    productDisplay.layout === mode
                      ? 'border-[#00C6E8] bg-[#1261FF]/20 text-[#00C6E8]'
                      : 'border-[#1E2D47] bg-[#0D1729] text-[#CBD5E1]'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#CBD5E1]">
              Products Per Row
            </label>
            <div className="mt-1.5 grid grid-cols-3 gap-2">
              {([2, 3, 4] as const).map((cols) => (
                <button
                  key={cols}
                  type="button"
                  onClick={() =>
                    onChangeProductDisplay({
                      ...productDisplay,
                      productsPerRow: cols,
                    })
                  }
                  className={`min-h-[36px] rounded-xl border text-xs font-semibold ${
                    productDisplay.productsPerRow === cols
                      ? 'border-[#00C6E8] bg-[#1261FF]/20 text-[#00C6E8]'
                      : 'border-[#1E2D47] bg-[#0D1729] text-[#CBD5E1]'
                  }`}
                >
                  {cols}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#CBD5E1]">
              Product Image Ratio
            </label>
            <select
              value={productDisplay.imageRatio}
              onChange={(e) =>
                onChangeProductDisplay({
                  ...productDisplay,
                  imageRatio: e.target
                    .value as StoreProductDisplayConfig['imageRatio'],
                })
              }
              className="mt-1.5 h-9 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs text-white focus:border-[#00C6E8] focus:outline-none"
            >
              <option value="square">Square (1:1)</option>
              <option value="portrait">Portrait (3:4)</option>
              <option value="landscape">Landscape (4:3)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#CBD5E1]">
              Product Card Style
            </label>
            <select
              value={productDisplay.cardStyle}
              onChange={(e) =>
                onChangeProductDisplay({
                  ...productDisplay,
                  cardStyle: e.target.value as StoreProductCardStyle,
                })
              }
              className="mt-1.5 h-9 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs text-white focus:border-[#00C6E8] focus:outline-none"
            >
              <option value="minimal">Minimal</option>
              <option value="detailed">Detailed</option>
              <option value="bordered">Bordered</option>
              <option value="elevated">Elevated</option>
            </select>
          </div>
        </div>

        {/* Field Visibility Toggles */}
        <div className="grid grid-cols-1 gap-3 border-t border-[#1E2D47] pt-4 sm:grid-cols-3">
          {(
            [
              ['showPrice', 'Show Product Price'],
              ['showDescription', 'Show Product Description'],
              ['showSku', 'Show Public SKU Code'],
            ] as const
          ).map(([key, label]) => (
            <label
              key={key}
              className="flex min-h-[42px] cursor-pointer items-center justify-between rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 text-xs font-semibold text-white"
            >
              <span>{label}</span>
              <input
                type="checkbox"
                checked={productDisplay[key]}
                onChange={(e) =>
                  onChangeProductDisplay({
                    ...productDisplay,
                    [key]: e.target.checked,
                  })
                }
                className="h-4 w-4 accent-[#00C6E8]"
              />
            </label>
          ))}
        </div>
      </section>

      {/* Curate Featured / New Arrivals / Best Sellers */}
      <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6 space-y-4">
        <div>
          <h3 className="font-display text-sm sm:text-base font-bold text-white">
            Curate Homepage Product Showcases ({eligibleProducts.length} Public Eligible Products)
          </h3>
          <p className="mt-0.5 text-xs text-[#94A3B8]">
            Choose which active products appear under Featured Products, New Arrivals, and Best Sellers.
          </p>
        </div>

        {eligibleProducts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#1E2D47] bg-[#0D1729] p-8 text-center">
            <Package className="mx-auto h-7 w-7 text-[#00C6E8]" />
            <p className="mt-2 text-sm font-semibold text-white">
              No active products in published catalogues
            </p>
            <p className="mt-1 text-xs text-[#94A3B8]">
              Publish a catalogue and mark its assigned products Active in Phase 3 Products to display them publicly.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
            {eligibleProducts.map((prod) => (
              <div
                key={prod.id}
                className="flex flex-col gap-3 rounded-xl border border-[#1E2D47] bg-[#0D1729] p-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-white truncate">
                    {prod.name}
                  </p>
                  <p className="mt-0.5 text-xs text-[#94A3B8]">
                    {formatMoney(prod.sellingPrice, 'INR')} / {prod.unit}
                    {prod.sku ? ` · SKU ${prod.sku}` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 shrink-0">
                  {(
                    [
                      ['featuredProductIds', 'Featured'],
                      ['newArrivalProductIds', 'New Arrival'],
                      ['bestSellerProductIds', 'Best Seller'],
                    ] as const
                  ).map(([groupKey, label]) => {
                    const checked = productDisplay[groupKey].includes(prod.id);
                    return (
                      <button
                        key={groupKey}
                        type="button"
                        onClick={() => toggleProductGroup(groupKey, prod.id)}
                        className={`inline-flex min-h-[32px] items-center rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                          checked
                            ? 'border-[#00C6E8] bg-[#1261FF]/20 text-[#00C6E8]'
                            : 'border-[#1E2D47] bg-[#050B18] text-[#94A3B8] hover:text-white'
                        }`}
                      >
                        {checked ? `✓ ${label}` : label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

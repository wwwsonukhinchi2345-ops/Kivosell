import {
  Activity,
  BookOpen,
  Copy,
  Eye,
  Globe,
  Layers,
  MessageSquare,
  Package,
  Palette,
  Rocket,
  Store,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import type { Catalogue, Product } from '../../../types/portal';
import type {
  StoreActivityEntry,
  StoreBuilderConfig,
  StoreEnquiryRecord,
  StorePublicationStatus,
} from '../../../types/storeBuilder';
import {
  buildActiveStoreDisplayUrl,
  getPublicStoreCatalogues,
  getPublicStoreProducts,
} from '../../../utils/storeBuilderStorage';

interface StoreOverviewPanelProps {
  config: StoreBuilderConfig;
  publicationStatus: StorePublicationStatus;
  catalogues: Catalogue[];
  products: Product[];
  visitorsBaseline: number;
  enquiries: StoreEnquiryRecord[];
  activities: StoreActivityEntry[];
  onNavigateSubSection: (subId: string) => void;
  onOpenCataloguesModule: () => void;
  onOpenFullscreenPreview: () => void;
  onRequestPublishToggle: () => void;
  onNotify: (msg: string) => void;
}

const SAMPLE_PERFORMANCE_SERIES = [
  { day: 'Mon', visitors: 142, enquiries: 6 },
  { day: 'Tue', visitors: 186, enquiries: 9 },
  { day: 'Wed', visitors: 164, enquiries: 7 },
  { day: 'Thu', visitors: 218, enquiries: 12 },
  { day: 'Fri', visitors: 249, enquiries: 15 },
  { day: 'Sat', visitors: 205, enquiries: 11 },
  { day: 'Sun', visitors: 120, enquiries: 5 },
];

export function StoreOverviewPanel({
  config,
  publicationStatus,
  catalogues,
  products,
  visitorsBaseline,
  enquiries,
  activities,
  onNavigateSubSection,
  onOpenCataloguesModule,
  onOpenFullscreenPreview,
  onRequestPublishToggle,
  onNotify,
}: StoreOverviewPanelProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number>(4);

  const storeUrl = buildActiveStoreDisplayUrl(config.domain);
  const publicCatalogues = getPublicStoreCatalogues(catalogues, config);
  const publicProducts = getPublicStoreProducts(products, catalogues, config);

  const maxVisitors = Math.max(
    ...SAMPLE_PERFORMANCE_SERIES.map((d) => d.visitors),
    1
  );
  const activePoint = SAMPLE_PERFORMANCE_SERIES[hoveredIdx] ?? SAMPLE_PERFORMANCE_SERIES[0];

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard?.writeText(storeUrl);
      onNotify(`Storefront preview URL copied: ${storeUrl}`);
    } catch {
      onNotify(`Storefront preview URL: ${storeUrl}`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Identity & Publication Banner */}
      <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4 min-w-0">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#1E2D47] bg-[#0D1729]">
              {config.profile.storeLogoUrl ? (
                <img
                  src={config.profile.storeLogoUrl}
                  alt={config.profile.storeName}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <Store className="h-7 w-7 text-[#00C6E8]" aria-hidden="true" />
              )}
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-xl sm:text-2xl font-bold text-white truncate">
                  {config.profile.storeName}
                </h2>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-0.5 text-xs font-semibold ${
                    publicationStatus === 'published'
                      ? 'border-emerald-500/40 bg-emerald-950/45 text-emerald-300'
                      : 'border-amber-500/40 bg-amber-950/45 text-amber-300'
                  }`}
                >
                  {publicationStatus === 'published'
                    ? 'Published (Local Preview)'
                    : 'Unpublished Draft'}
                </span>
              </div>

              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
                <Globe className="h-3.5 w-3.5 text-[#00C6E8] shrink-0" />
                <span className="font-mono text-[#CBD5E1] break-all">
                  {storeUrl}
                </span>
                <button
                  type="button"
                  onClick={handleCopyUrl}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#1E2D47] bg-[#0D1729] px-2 py-0.5 text-[11px] font-semibold text-[#00C6E8] hover:border-[#00C6E8]/50"
                >
                  <Copy className="h-3 w-3" />
                  <span>Copy URL</span>
                </button>
              </div>
              <p className="mt-1.5 text-xs text-[#94A3B8]">
                Local storefront preview mode — customize freely inside the Merchant Portal and launch customer preview anytime.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenFullscreenPreview}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-4 text-xs sm:text-sm font-semibold text-white transition-colors hover:border-[#00C6E8]/55 hover:text-[#00C6E8]"
            >
              <Eye className="h-4 w-4 text-[#00C6E8]" />
              <span>Preview Store</span>
            </button>
            <button
              type="button"
              onClick={onRequestPublishToggle}
              className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl px-4 text-xs sm:text-sm font-semibold text-white transition-all ${
                publicationStatus === 'published'
                  ? 'border border-amber-500/45 bg-amber-950/50 text-amber-200 hover:bg-amber-950/75'
                  : 'bg-gradient-to-r from-[#1261FF] to-[#00C6E8] hover:brightness-110'
              }`}
            >
              <Rocket className="h-4 w-4" />
              <span>
                {publicationStatus === 'published'
                  ? 'Unpublish Store'
                  : 'Publish Store'}
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* Key Storefront Metrics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#94A3B8]">
              Total Store Visitors
            </p>
            <Users className="h-4 w-4 text-[#00C6E8]" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-white">
            {visitorsBaseline.toLocaleString('en-IN')}
          </p>
          <p className="mt-1 text-xs text-[#94A3B8]">Sample storefront baseline</p>
        </div>

        <div className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#94A3B8]">
              Published Catalogues
            </p>
            <BookOpen className="h-4 w-4 text-sky-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-white">
            {publicCatalogues.length}
          </p>
          <p className="mt-1 text-xs text-[#94A3B8]">
            Out of {catalogues.length} total catalogues
          </p>
        </div>

        <div className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#94A3B8]">
              Published Products
            </p>
            <Package className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-white">
            {publicProducts.length}
          </p>
          <p className="mt-1 text-xs text-[#94A3B8]">
            Active SKUs in published catalogues
          </p>
        </div>

        <div className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#94A3B8]">
              Total Store Enquiries
            </p>
            <MessageSquare className="h-4 w-4 text-purple-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-white">
            {enquiries.length}
          </p>
          <p className="mt-1 text-xs text-[#94A3B8]">
            Includes storefront preview enquiries
          </p>
        </div>
      </section>

      {/* Quick Actions */}
      <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5">
        <h3 className="font-display text-sm sm:text-base font-bold text-white">
          Quick Store Builder Actions
        </h3>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <button
            type="button"
            onClick={() => onNavigateSubSection('store-design')}
            className="flex items-center gap-2.5 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-3 text-left text-xs font-semibold text-white transition-colors hover:border-[#00C6E8]/55"
          >
            <Palette className="h-4 w-4 shrink-0 text-[#00C6E8]" />
            <span>Customize Store</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateSubSection('store-homepage')}
            className="flex items-center gap-2.5 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-3 text-left text-xs font-semibold text-white transition-colors hover:border-[#00C6E8]/55"
          >
            <Layers className="h-4 w-4 shrink-0 text-[#00C6E8]" />
            <span>Edit Homepage</span>
          </button>
          <button
            type="button"
            onClick={onOpenCataloguesModule}
            className="flex items-center gap-2.5 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-3 text-left text-xs font-semibold text-white transition-colors hover:border-[#00C6E8]/55"
          >
            <BookOpen className="h-4 w-4 shrink-0 text-[#00C6E8]" />
            <span>Manage Catalogues</span>
          </button>
          <button
            type="button"
            onClick={onOpenFullscreenPreview}
            className="flex items-center gap-2.5 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-3 text-left text-xs font-semibold text-white transition-colors hover:border-[#00C6E8]/55"
          >
            <Eye className="h-4 w-4 shrink-0 text-[#00C6E8]" />
            <span>Preview Store</span>
          </button>
          <button
            type="button"
            onClick={onRequestPublishToggle}
            className="flex items-center gap-2.5 rounded-xl border border-[#00C6E8]/40 bg-[#1261FF]/15 px-3.5 py-3 text-left text-xs font-semibold text-[#00C6E8] transition-colors hover:bg-[#1261FF]/25"
          >
            <Rocket className="h-4 w-4 shrink-0" />
            <span>
              {publicationStatus === 'published'
                ? 'Unpublish Store'
                : 'Publish Store'}
            </span>
          </button>
        </div>
      </section>

      {/* Store Performance Chart + Recent Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 font-display text-sm sm:text-base font-bold text-white">
                <TrendingUp className="h-4 w-4 text-[#00C6E8]" />
                <span>Store Performance (Sample Data)</span>
              </h3>
              <p className="mt-0.5 text-xs text-[#94A3B8]">
                7-day storefront traffic & buyer enquiry trend preview
              </p>
            </div>
            <div className="rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 py-1.5 text-xs">
              <span className="font-semibold text-white">{activePoint.day}:</span>{' '}
              <span className="text-[#00C6E8] font-bold">
                {activePoint.visitors} visitors
              </span>{' '}
              · <span className="text-emerald-300">{activePoint.enquiries} enquiries</span>
            </div>
          </div>

          <div className="mt-6 flex h-48 items-end gap-2 sm:gap-3">
            {SAMPLE_PERFORMANCE_SERIES.map((pt, idx) => {
              const heightPct = Math.max(
                14,
                Math.round((pt.visitors / maxVisitors) * 100)
              );
              const isSelected = idx === hoveredIdx;
              return (
                <button
                  key={pt.day}
                  type="button"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onFocus={() => setHoveredIdx(idx)}
                  onClick={() => setHoveredIdx(idx)}
                  className="group flex flex-1 flex-col items-center gap-2 h-full justify-end"
                >
                  <span className="text-[11px] font-semibold tabular-nums text-[#94A3B8] group-hover:text-white">
                    {pt.visitors}
                  </span>
                  <div className="relative flex w-full flex-1 items-end">
                    <div
                      style={{ height: `${heightPct}%` }}
                      className={`w-full rounded-t-xl transition-all ${
                        isSelected
                          ? 'bg-gradient-to-t from-[#1261FF] to-[#00C6E8] shadow-[0_0_20px_-4px_rgba(0,198,232,0.7)]'
                          : 'bg-[#1E2D47] group-hover:bg-[#1261FF]/60'
                      }`}
                    />
                  </div>
                  <span
                    className={`text-xs font-medium ${
                      isSelected ? 'text-[#00C6E8]' : 'text-[#94A3B8]'
                    }`}
                  >
                    {pt.day}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 lg:col-span-5">
          <h3 className="flex items-center gap-2 font-display text-sm sm:text-base font-bold text-white">
            <Activity className="h-4 w-4 text-[#00C6E8]" />
            <span>Recent Store Activity</span>
          </h3>
          <div className="mt-4 space-y-2.5 max-h-60 overflow-y-auto pr-1">
            {activities.map((act) => (
              <div
                key={act.id}
                className="rounded-xl border border-[#1E2D47] bg-[#0D1729] p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-white truncate">
                    {act.title}
                  </p>
                  <span className="shrink-0 text-[11px] text-[#64748B]">
                    {act.timestamp}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#94A3B8]">{act.detail}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

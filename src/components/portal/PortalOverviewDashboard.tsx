import {
  Activity,
  ArrowUpRight,
  BookOpen,
  Clock,
  Eye,
  IndianRupee,
  Package,
  Plus,
  ShoppingBag,
  Store,
  TrendingUp,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  PORTAL_OVERVIEW_DATA,
  PORTAL_RECENT_ACTIVITIES,
  PORTAL_RECENT_ORDERS,
  PORTAL_TIMEFRAME_OPTIONS,
} from '../../data/portalSampleData';
import type { CatalogueItem } from '../../types/dashboard';
import type {
  PortalActivityEntry,
  PortalOrderRow,
  PortalTimeframeId,
} from '../../types/portal';
import { formatMoney } from '../payments/paymentUtils';

interface PortalOverviewDashboardProps {
  businessName: string;
  activeSubNavId: string;
  timeframe: PortalTimeframeId;
  catalogues: CatalogueItem[];
  liveProductTotal?: number;
  onChangeTimeframe: (tf: PortalTimeframeId) => void;
  onQuickAction: (
    action: 'create-catalogue' | 'add-product' | 'view-store' | 'manage-orders'
  ) => void;
  onInspectOrder: (order: PortalOrderRow) => void;
}

const ORDER_STATUS_TONES: Record<PortalOrderRow['status'], string> = {
  Confirmed: 'text-cyan-300',
  Accepted: 'text-sky-300',
  Completed: 'text-emerald-400',
  Unconfirmed: 'text-amber-300',
  Rejected: 'text-rose-400',
};

export function PortalOverviewDashboard({
  businessName,
  activeSubNavId,
  timeframe,
  catalogues,
  liveProductTotal,
  onChangeTimeframe,
  onQuickAction,
}: PortalOverviewDashboardProps) {
  const dataset = PORTAL_OVERVIEW_DATA[timeframe];
  const [hoveredPointIdx, setHoveredPointIdx] = useState<number | null>(null);
  const [activityFilter, setActivityFilter] = useState<
    'all' | PortalActivityEntry['category']
  >('all');
  const [selectedOrder, setSelectedOrder] = useState<PortalOrderRow | null>(
    null
  );

  // Reflect live catalogues & products if the merchant has already created items beyond sample baseline
  const liveCatalogueCount = catalogues.length;
  const computedCatalogueProductCount = useMemo(
    () =>
      catalogues.reduce(
        (sum, cat) =>
          sum +
          Math.max(
            cat.productCount || 0,
            Array.isArray(cat.products) ? cat.products.length : 0
          ),
        0
      ),
    [catalogues]
  );

  const liveProductCount =
    typeof liveProductTotal === 'number' && liveProductTotal > 0
      ? liveProductTotal
      : computedCatalogueProductCount;

  const displayCataloguesCount =
    liveCatalogueCount > 0 ? liveCatalogueCount : dataset.totalCatalogues;
  const displayProductsCount =
    liveProductCount > 0 ? liveProductCount : dataset.totalProducts;

  const maxChartSales = useMemo(
    () => Math.max(...dataset.chartSeries.map((pt) => pt.sales), 1),
    [dataset.chartSeries]
  );

  const activePointIndex =
    hoveredPointIdx !== null && hoveredPointIdx < dataset.chartSeries.length
      ? hoveredPointIdx
      : dataset.chartSeries.length - 1;
  const inspectedPoint = dataset.chartSeries[activePointIndex];

  const filteredActivities = useMemo(() => {
    if (activityFilter === 'all') return PORTAL_RECENT_ACTIVITIES;
    return PORTAL_RECENT_ACTIVITIES.filter(
      (entry) => entry.category === activityFilter
    );
  }, [activityFilter]);

  const showAnalyticsSection =
    activeSubNavId === 'overview-summary' ||
    activeSubNavId === 'overview-sales';
  const showPerformanceSection =
    activeSubNavId === 'overview-summary' ||
    activeSubNavId === 'overview-performance';
  const showOrdersAndActivitySection =
    activeSubNavId === 'overview-summary' ||
    activeSubNavId === 'overview-activity';

  const kpiCards = [
    {
      id: 'catalogues',
      label: 'Total Catalogues',
      value: displayCataloguesCount.toLocaleString('en-IN'),
      meta:
        liveCatalogueCount > 0
          ? `${liveCatalogueCount} saved in workspace`
          : dataset.deltas.catalogues,
      icon: BookOpen,
    },
    {
      id: 'products',
      label: 'Total Products',
      value: displayProductsCount.toLocaleString('en-IN'),
      meta:
        liveProductCount > 0
          ? `Across ${liveCatalogueCount} catalogues`
          : dataset.deltas.products,
      icon: Package,
    },
    {
      id: 'visitors',
      label: 'Store Visitors',
      value: dataset.storeVisitors.toLocaleString('en-IN'),
      meta: dataset.deltas.visitors,
      icon: Eye,
    },
    {
      id: 'orders',
      label: 'Total Orders',
      value: dataset.totalOrders.toLocaleString('en-IN'),
      meta: dataset.deltas.orders,
      icon: ShoppingBag,
    },
    {
      id: 'active-orders',
      label: 'Active Orders',
      value: dataset.activeOrders.toLocaleString('en-IN'),
      meta: dataset.deltas.activeOrders,
      icon: Clock,
    },
    {
      id: 'sales',
      label: 'Total Sales',
      value: formatMoney(dataset.totalSales, 'INR'),
      meta: dataset.deltas.sales,
      icon: IndianRupee,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Row: Title + Date Range Filters */}
      <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[#94A3B8]">
            <span>Merchant Web Portal</span>
            <span className="mx-1.5" aria-hidden="true">
              /
            </span>
            <span className="text-[#00C6E8]">Overview</span>
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-white [text-wrap:balance]">
            {businessName} Overview
          </h1>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Track digital catalogue reach, incoming wholesale orders, and storefront revenue.
          </p>
        </div>

        {/* Date Filter Segmented Control */}
        <div
          role="tablist"
          aria-label="Overview date range"
          className="inline-grid grid-cols-4 gap-1 rounded-xl border border-[#1E2D47] bg-[#0D1729] p-1 self-start xl:self-auto"
        >
          {PORTAL_TIMEFRAME_OPTIONS.map((option) => {
            const isSelected = timeframe === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => onChangeTimeframe(option.id)}
                className={`min-h-[38px] rounded-lg px-3 sm:px-4 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] ${
                  isSelected
                    ? 'bg-gradient-to-r from-[#1261FF] to-[#00C6E8] text-white shadow-sm'
                    : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Quick Actions Strip */}
      <section
        aria-label="Merchant quick actions"
        className="flex flex-wrap items-center gap-2.5"
      >
        <button
          type="button"
          onClick={() => onQuickAction('create-catalogue')}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-4 text-xs sm:text-sm font-semibold text-white shadow-[0_8px_22px_-8px_rgba(0,198,232,0.55)] transition-all hover:brightness-110 active:scale-[0.985] whitespace-nowrap"
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Create Catalogue</span>
        </button>

        <button
          type="button"
          onClick={() => onQuickAction('add-product')}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#1E2D47] bg-[#101C32] px-4 text-xs sm:text-sm font-semibold text-white transition-colors hover:border-[#00C6E8]/55 hover:text-[#00C6E8] whitespace-nowrap"
        >
          <Package className="h-4 w-4 shrink-0 text-[#00C6E8]" aria-hidden="true" />
          <span>Add Product</span>
        </button>

        <button
          type="button"
          onClick={() => onQuickAction('view-store')}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#1E2D47] bg-[#101C32] px-4 text-xs sm:text-sm font-semibold text-white transition-colors hover:border-[#00C6E8]/55 hover:text-[#00C6E8] whitespace-nowrap"
        >
          <Store className="h-4 w-4 shrink-0 text-[#00C6E8]" aria-hidden="true" />
          <span>View Store</span>
        </button>

        <button
          type="button"
          onClick={() => onQuickAction('manage-orders')}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#1E2D47] bg-[#101C32] px-4 text-xs sm:text-sm font-semibold text-white transition-colors hover:border-[#00C6E8]/55 hover:text-[#00C6E8] whitespace-nowrap"
        >
          <ShoppingBag className="h-4 w-4 shrink-0 text-[#00C6E8]" aria-hidden="true" />
          <span>Manage Orders</span>
        </button>
      </section>

      {/* 6 KPI Summary Cards */}
      <section
        aria-label="Business key metrics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
      >
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <article
              key={card.id}
              className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 transition-colors hover:border-[#00C6E8]/45"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs sm:text-sm font-medium text-[#94A3B8]">
                  {card.label}
                </span>
                <Icon
                  className="h-4 w-4 shrink-0 text-[#00C6E8]"
                  aria-hidden="true"
                />
              </div>
              <p className="mt-2.5 font-display text-2xl sm:text-[1.75rem] font-bold tracking-tight tabular-nums text-white">
                {card.value}
              </p>
              <p className="mt-1.5 text-xs font-medium text-[#94A3B8]">
                {card.meta}
              </p>
            </article>
          );
        })}
      </section>

      {/* Sales Overview Chart + Store Performance */}
      {(showAnalyticsSection || showPerformanceSection) && (
        <div
          className={`grid grid-cols-1 gap-5 ${
            showAnalyticsSection && showPerformanceSection
              ? 'xl:grid-cols-12'
              : ''
          }`}
        >
          {showAnalyticsSection && (
            <section
              aria-label="Sales overview chart"
              className={`${
                showPerformanceSection ? 'xl:col-span-7' : ''
              } rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#1E2D47] pb-4">
                <div>
                  <h2 className="font-display text-base sm:text-lg font-bold text-white">
                    Sales Overview
                  </h2>
                  <p className="mt-0.5 text-xs text-[#94A3B8]">
                    Revenue and order volume across{' '}
                    {PORTAL_TIMEFRAME_OPTIONS.find((t) => t.id === timeframe)
                      ?.label.toLowerCase()}
                  </p>
                </div>

                {inspectedPoint && (
                  <div className="text-right tabular-nums">
                    <p className="font-display text-base font-bold text-[#00C6E8]">
                      {formatMoney(inspectedPoint.sales, 'INR')}
                    </p>
                    <p className="text-xs text-[#94A3B8]">
                      {inspectedPoint.label} · {inspectedPoint.orders} orders ·{' '}
                      {inspectedPoint.visitors} visits
                    </p>
                  </div>
                )}
              </div>

              {/* Custom Gradient Column Chart */}
              <div className="mt-6">
                <div className="flex h-56 items-end justify-between gap-2 sm:gap-4 pt-4">
                  {dataset.chartSeries.map((point, idx) => {
                    const heightPct = Math.max(
                      12,
                      Math.round((point.sales / maxChartSales) * 100)
                    );
                    const isActive = idx === activePointIndex;
                    return (
                      <button
                        key={point.label}
                        type="button"
                        onMouseEnter={() => setHoveredPointIdx(idx)}
                        onFocus={() => setHoveredPointIdx(idx)}
                        onClick={() => setHoveredPointIdx(idx)}
                        aria-label={`${point.label}: ${formatMoney(point.sales, 'INR')}, ${point.orders} orders`}
                        className="group flex h-full flex-1 flex-col items-center justify-end gap-2 focus:outline-none"
                      >
                        <div className="flex w-full flex-1 items-end justify-center">
                          <div
                            style={{ height: `${heightPct}%` }}
                            className={`w-full max-w-[44px] rounded-t-xl transition-all duration-150 ${
                              isActive
                                ? 'bg-gradient-to-t from-[#1261FF] to-[#00C6E8] shadow-[0_0_24px_-4px_rgba(0,198,232,0.55)]'
                                : 'bg-gradient-to-t from-[#1261FF]/50 to-[#00C6E8]/45 group-hover:from-[#1261FF]/85 group-hover:to-[#00C6E8]/85'
                            }`}
                          />
                        </div>
                        <span
                          className={`text-[11px] sm:text-xs font-medium tabular-nums whitespace-nowrap ${
                            isActive ? 'text-white' : 'text-[#94A3B8]'
                          }`}
                        >
                          {point.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          )}

          {showPerformanceSection && (
            <section
              aria-label="Store performance"
              className={`${
                showAnalyticsSection ? 'xl:col-span-5' : ''
              } rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6`}
            >
              <div className="flex items-center justify-between gap-2 border-b border-[#1E2D47] pb-4">
                <div>
                  <h2 className="font-display text-base sm:text-lg font-bold text-white">
                    Store Performance
                  </h2>
                  <p className="mt-0.5 text-xs text-[#94A3B8]">
                    Buyer engagement and fulfilment efficiency
                  </p>
                </div>
                <TrendingUp
                  className="h-5 w-5 shrink-0 text-[#00C6E8]"
                  aria-hidden="true"
                />
              </div>

              <div className="mt-5 space-y-5">
                {dataset.performance.map((metric) => (
                  <div key={metric.id} className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="text-xs sm:text-sm font-medium text-white">
                        {metric.label}
                      </span>
                      <span className="font-display text-sm sm:text-base font-bold tabular-nums text-[#00C6E8] shrink-0">
                        {metric.value}
                      </span>
                    </div>

                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#050B18]">
                      <div
                        style={{ width: `${metric.progressPercent}%` }}
                        className="h-full rounded-full bg-gradient-to-r from-[#1261FF] to-[#00C6E8]"
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#94A3B8]">
                      <span className="truncate">{metric.note}</span>
                      <span className="shrink-0 font-medium text-emerald-400">
                        {metric.change}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Recent Orders & Recent Activities */}
      {showOrdersAndActivitySection && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {/* Recent Orders */}
          <section
            aria-label="Recent orders"
            className="xl:col-span-7 rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6"
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#1E2D47] pb-4">
              <div>
                <h2 className="font-display text-base sm:text-lg font-bold text-white">
                  Recent Orders
                </h2>
                <p className="mt-0.5 text-xs text-[#94A3B8]">
                  Click any order to inspect buyer and item details
                </p>
              </div>
              <button
                type="button"
                onClick={() => onQuickAction('manage-orders')}
                className="inline-flex min-h-[36px] items-center gap-1 text-xs font-semibold text-[#00C6E8] hover:underline whitespace-nowrap"
              >
                <span>View All Orders</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            {/* Desktop Table */}
            <div className="mt-3 hidden md:block overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[#1E2D47] text-xs font-semibold text-[#94A3B8]">
                    <th className="py-2.5 pr-3">Order</th>
                    <th className="py-2.5 pr-3">Buyer</th>
                    <th className="py-2.5 pr-3">Items</th>
                    <th className="py-2.5 pr-3 text-right">Amount</th>
                    <th className="py-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E2D47]">
                  {PORTAL_RECENT_ORDERS.map((order) => (
                    <tr
                      key={order.id}
                      onClick={() => setSelectedOrder(order)}
                      className="cursor-pointer transition-colors hover:bg-[#0D1729]"
                    >
                      <td className="py-3 pr-3 font-mono text-xs font-semibold tabular-nums text-[#00C6E8] whitespace-nowrap">
                        #{order.id}
                      </td>
                      <td className="py-3 pr-3">
                        <p className="font-semibold text-white truncate max-w-[170px]">
                          {order.businessName}
                        </p>
                        <p className="text-xs text-[#94A3B8] truncate max-w-[170px]">
                          {order.customerName}
                        </p>
                      </td>
                      <td className="py-3 pr-3">
                        <p className="text-xs text-[#CBD5E1] truncate max-w-[200px]">
                          {order.itemSummary}
                        </p>
                        <p className="text-[11px] tabular-nums text-[#94A3B8]">
                          {order.quantity} units
                        </p>
                      </td>
                      <td className="py-3 pr-3 text-right font-semibold tabular-nums text-white whitespace-nowrap">
                        {formatMoney(order.totalAmount, 'INR')}
                      </td>
                      <td
                        className={`py-3 text-right text-xs font-semibold whitespace-nowrap ${ORDER_STATUS_TONES[order.status]}`}
                      >
                        {order.status}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Order Rows */}
            <div className="mt-3 divide-y divide-[#1E2D47] md:hidden">
              {PORTAL_RECENT_ORDERS.map((order) => (
                <button
                  key={order.id}
                  type="button"
                  onClick={() => setSelectedOrder(order)}
                  className="flex w-full items-start justify-between gap-3 py-3.5 text-left"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-white truncate">
                      {order.businessName}
                    </p>
                    <p className="mt-0.5 text-xs text-[#94A3B8] truncate">
                      #{order.id} · {order.itemSummary}
                    </p>
                    <p className="mt-1 text-[11px] text-[#94A3B8]">
                      {order.dateLabel}
                    </p>
                  </div>
                  <div className="shrink-0 text-right tabular-nums">
                    <p className="text-sm font-bold text-white">
                      {formatMoney(order.totalAmount, 'INR')}
                    </p>
                    <p
                      className={`mt-0.5 text-xs font-semibold ${ORDER_STATUS_TONES[order.status]}`}
                    >
                      {order.status}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* Recent Activities */}
          <section
            aria-label="Recent activities"
            className="xl:col-span-5 rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2D47] pb-4">
              <div className="flex items-center gap-2">
                <Activity
                  className="h-4 w-4 text-[#00C6E8]"
                  aria-hidden="true"
                />
                <h2 className="font-display text-base sm:text-lg font-bold text-white">
                  Recent Activities
                </h2>
              </div>

              <div className="flex items-center gap-1 rounded-lg border border-[#1E2D47] bg-[#0D1729] p-0.5">
                {(['all', 'order', 'catalogue'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActivityFilter(tab)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold capitalize transition-colors ${
                      activityFilter === tab
                        ? 'bg-[#1261FF] text-white'
                        : 'text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            <ul className="mt-3 divide-y divide-[#1E2D47]">
              {filteredActivities.map((entry) => (
                <li key={entry.id} className="py-3.5 first:pt-2 last:pb-0">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-xs sm:text-sm font-medium text-white">
                      {entry.title}
                    </p>
                    <span className="shrink-0 text-[11px] tabular-nums text-[#94A3B8]">
                      {entry.timestamp}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#94A3B8]">{entry.detail}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}

      {/* Order Quick Inspection Modal */}
      {selectedOrder && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="portal-order-modal-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#020612]/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            className="w-full max-w-md rounded-t-3xl border border-[#1E2D47] bg-[#0D1729] p-6 shadow-2xl sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#1E2D47] pb-4">
              <div>
                <p className="font-mono text-xs font-semibold text-[#00C6E8]">
                  Order #{selectedOrder.id}
                </p>
                <h3
                  id="portal-order-modal-title"
                  className="mt-0.5 font-display text-lg font-bold text-white"
                >
                  {selectedOrder.businessName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                aria-label="Close order preview"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#94A3B8] hover:bg-[#101C32] hover:text-white"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-[#94A3B8]">Buyer Contact</dt>
                <dd className="text-right font-medium text-white">
                  {selectedOrder.customerName} · {selectedOrder.phone}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#94A3B8]">Items</dt>
                <dd className="text-right font-medium text-white">
                  {selectedOrder.itemSummary}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#94A3B8]">Quantity</dt>
                <dd className="font-semibold tabular-nums text-white">
                  {selectedOrder.quantity} units
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#94A3B8]">Total Amount</dt>
                <dd className="font-display text-base font-bold tabular-nums text-[#00C6E8]">
                  {formatMoney(selectedOrder.totalAmount, 'INR')}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#94A3B8]">Status</dt>
                <dd
                  className={`font-semibold ${ORDER_STATUS_TONES[selectedOrder.status]}`}
                >
                  {selectedOrder.status}
                </dd>
              </div>
            </dl>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="inline-flex min-h-[42px] items-center rounded-xl border border-[#1E2D47] bg-[#101C32] px-4 text-xs sm:text-sm font-semibold text-white hover:border-[#00C6E8]/50"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedOrder(null);
                  onQuickAction('manage-orders');
                }}
                className="inline-flex min-h-[42px] items-center rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-4 text-xs sm:text-sm font-semibold text-white"
              >
                Go to Orders Workspace
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

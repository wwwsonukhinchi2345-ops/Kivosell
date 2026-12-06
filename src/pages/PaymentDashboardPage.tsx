import {
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  ArrowUpDown,
  Calendar,
  Download,
  Link2,
  Plus,
  Search,
  Settings2,
  Wallet,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { CreatePaymentLinkModal } from '../components/payments/CreatePaymentLinkModal';
import { GatewayConfigScreen } from '../components/payments/GatewayConfigScreen';
import { PaymentLinkDetailScreen } from '../components/payments/PaymentLinkDetailScreen';
import { PaymentLinksScreen } from '../components/payments/PaymentLinksScreen';
import { TransactionDetailScreen } from '../components/payments/TransactionDetailScreen';
import {
  exportTransactionsCsv,
  formatDateTime,
  formatMoney,
  resolveDateRangeBounds,
  TX_STATUS_STYLE,
} from '../components/payments/paymentUtils';
import {
  cancelPaymentLink,
  fetchPaymentLinkDetail,
  fetchPaymentLinks,
  fetchPaymentsOverview,
  fetchTransactionDetail,
} from '../services/paymentsClient';
import type { CatalogueItem } from '../types/dashboard';
import type {
  PaymentDateFilterId,
  PaymentGatewayStatus,
  PaymentLink,
  PaymentLinkStats,
  PaymentLinkStatus,
  PaymentSummaryStats,
  PaymentTransaction,
  PaymentTransactionStatus,
  ProductLinkPrefill,
} from '../types/payments';
import { PublicPaymentCheckoutPage } from './PublicPaymentCheckoutPage';

type PaymentSubView =
  | 'overview'
  | 'links'
  | 'link-detail'
  | 'transaction-detail'
  | 'gateway'
  | 'checkout-preview';

type TxStatusFilter = 'All' | PaymentTransactionStatus;
type LinkStatusFilter = 'All' | PaymentLinkStatus;
type SortMode = 'latest' | 'oldest' | 'highest';

const DATE_FILTERS: Array<{ id: PaymentDateFilterId; label: string }> = [
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'This Week' },
  { id: 'month', label: 'This Month' },
  { id: 'all', label: 'All Time' },
  { id: 'custom', label: 'Custom Date Range' },
];

const TX_STATUS_FILTERS: TxStatusFilter[] = [
  'All',
  'Successful',
  'Pending',
  'Failed',
  'Refunded',
];

const EMPTY_SUMMARY: PaymentSummaryStats = {
  totalCollection: 0,
  successfulCount: 0,
  successfulAmount: 0,
  pendingCount: 0,
  pendingAmount: 0,
  failedCount: 0,
  failedAmount: 0,
  refundedCount: 0,
  refundedAmount: 0,
};

const EMPTY_LINK_STATS: PaymentLinkStats = {
  totalLinks: 0,
  activeLinks: 0,
  paidLinks: 0,
  expiredLinks: 0,
};

interface PaymentDashboardPageProps {
  businessId: string;
  businessName: string;
  currency?: string;
  catalogues: CatalogueItem[];
  initialView?: 'overview' | 'links';
  initialProductPrefill?: ProductLinkPrefill | null;
  onBack: () => void;
}

export function PaymentDashboardPage({
  businessId,
  businessName,
  currency = 'INR',
  catalogues,
  initialView = 'overview',
  initialProductPrefill = null,
  onBack,
}: PaymentDashboardPageProps) {
  const [subView, setSubView] = useState<PaymentSubView>(initialView);
  const [dateFilter, setDateFilter] = useState<PaymentDateFilterId>('all');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [txStatusFilter, setTxStatusFilter] = useState<TxStatusFilter>('All');
  const [txSearchQuery, setTxSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('latest');

  const [transactions, setTransactions] = useState<PaymentTransaction[]>([]);
  const [summary, setSummary] = useState<PaymentSummaryStats>(EMPTY_SUMMARY);
  const [gateway, setGateway] = useState<PaymentGatewayStatus | null>(null);
  const [isTxLoading, setIsTxLoading] = useState(true);
  const [txError, setTxError] = useState<string | null>(null);

  const [selectedTransaction, setSelectedTransaction] =
    useState<PaymentTransaction | null>(null);

  const [links, setLinks] = useState<PaymentLink[]>([]);
  const [linkStats, setLinkStats] = useState<PaymentLinkStats>(EMPTY_LINK_STATS);
  const [linkStatusFilter, setLinkStatusFilter] =
    useState<LinkStatusFilter>('All');
  const [linkSearchQuery, setLinkSearchQuery] = useState('');
  const [isLinksLoading, setIsLinksLoading] = useState(false);
  const [linksError, setLinksError] = useState<string | null>(null);
  const [selectedLink, setSelectedLink] = useState<PaymentLink | null>(null);
  const [isCancellingLink, setIsCancellingLink] = useState(false);
  const [previewLinkCode, setPreviewLinkCode] = useState<string | null>(null);

  const [isCreateLinkModalOpen, setIsCreateLinkModalOpen] = useState(
    Boolean(initialProductPrefill)
  );
  const [productPrefill, setProductPrefill] =
    useState<ProductLinkPrefill | null>(initialProductPrefill);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const loadOverviewData = useCallback(async () => {
    setIsTxLoading(true);
    setTxError(null);
    try {
      const bounds = resolveDateRangeBounds(
        dateFilter,
        customStartDate,
        customEndDate
      );
      const data = await fetchPaymentsOverview(businessId, {
        ...bounds,
        status: txStatusFilter,
        search: txSearchQuery,
      });
      setTransactions(data.transactions);
      setSummary(data.summary);
      setGateway(data.gateway);
    } catch (err) {
      setTxError(
        err instanceof Error ? err.message : 'Failed to load payment records.'
      );
    } finally {
      setIsTxLoading(false);
    }
  }, [
    businessId,
    dateFilter,
    customStartDate,
    customEndDate,
    txStatusFilter,
    txSearchQuery,
  ]);

  const loadLinksData = useCallback(async () => {
    setIsLinksLoading(true);
    setLinksError(null);
    try {
      const data = await fetchPaymentLinks(businessId, {
        status: linkStatusFilter,
        search: linkSearchQuery,
      });
      setLinks(data.links);
      setLinkStats(data.stats);
    } catch (err) {
      setLinksError(
        err instanceof Error ? err.message : 'Failed to load payment links.'
      );
    } finally {
      setIsLinksLoading(false);
    }
  }, [businessId, linkStatusFilter, linkSearchQuery]);

  useEffect(() => {
    loadOverviewData();
  }, [loadOverviewData]);

  useEffect(() => {
    if (subView === 'links' || subView === 'link-detail') {
      loadLinksData();
    }
  }, [subView, loadLinksData]);

  const sortedTransactions = useMemo(() => {
    const copy = [...transactions];
    if (sortMode === 'oldest') {
      copy.sort(
        (a, b) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
    } else if (sortMode === 'highest') {
      copy.sort((a, b) => b.amount - a.amount);
    } else {
      copy.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }
    return copy;
  }, [transactions, sortMode]);

  const handleOpenTransactionDetail = async (transactionId: string) => {
    try {
      const full = await fetchTransactionDetail(businessId, transactionId);
      setSelectedTransaction(full);
      setSubView('transaction-detail');
    } catch (err) {
      setToastMessage(
        err instanceof Error ? err.message : 'Failed to load transaction.'
      );
    }
  };

  const handleOpenLinkDetail = async (link: PaymentLink) => {
    try {
      const full = await fetchPaymentLinkDetail(businessId, link.id);
      setSelectedLink(full);
      setSubView('link-detail');
    } catch {
      setSelectedLink(link);
      setSubView('link-detail');
    }
  };

  const handleCancelLink = async (linkId: string) => {
    setIsCancellingLink(true);
    try {
      const updated = await cancelPaymentLink(businessId, linkId);
      setSelectedLink(updated);
      setToastMessage('Payment link cancelled.');
      loadLinksData();
    } catch (err) {
      setToastMessage(
        err instanceof Error ? err.message : 'Could not cancel payment link.'
      );
    } finally {
      setIsCancellingLink(false);
    }
  };

  const cycleSortMode = () => {
    setSortMode((prev) =>
      prev === 'latest' ? 'oldest' : prev === 'oldest' ? 'highest' : 'latest'
    );
  };

  const sortLabel =
    sortMode === 'latest'
      ? 'Latest'
      : sortMode === 'oldest'
        ? 'Oldest'
        : 'Highest';

  const modalLayer = (
    <CreatePaymentLinkModal
      isOpen={isCreateLinkModalOpen}
      businessId={businessId}
      catalogues={catalogues}
      prefillProduct={productPrefill}
      currency={currency}
      onClose={() => {
        setIsCreateLinkModalOpen(false);
        setProductPrefill(null);
      }}
      onCreated={(created) => {
        setLinks((prev) => [created, ...prev]);
        loadLinksData();
        setToastMessage(`Payment link created (${created.linkCode.toUpperCase()}).`);
      }}
      onViewLinks={(created) => {
        setSelectedLink(created);
        setSubView('links');
      }}
    />
  );

  if (subView === 'checkout-preview' && previewLinkCode) {
    return (
      <PublicPaymentCheckoutPage
        linkCode={previewLinkCode}
        onExit={() => {
          setPreviewLinkCode(null);
          setSubView('link-detail');
          loadOverviewData();
          loadLinksData();
        }}
      />
    );
  }

  if (subView === 'transaction-detail' && selectedTransaction) {
    return (
      <TransactionDetailScreen
        transaction={selectedTransaction}
        businessName={businessName}
        onBack={() => {
          setSelectedTransaction(null);
          setSubView('overview');
        }}
      />
    );
  }

  if (subView === 'link-detail' && selectedLink) {
    return (
      <>
        <PaymentLinkDetailScreen
          link={selectedLink}
          isCancelling={isCancellingLink}
          onBack={() => {
            setSelectedLink(null);
            setSubView('links');
          }}
          onCancelLink={handleCancelLink}
          onViewPaymentDetails={handleOpenTransactionDetail}
          onOpenCheckoutPreview={(code) => {
            setPreviewLinkCode(code);
            setSubView('checkout-preview');
          }}
        />
        {modalLayer}
      </>
    );
  }

  if (subView === 'links') {
    return (
      <>
        <PaymentLinksScreen
          links={links}
          stats={linkStats}
          isLoading={isLinksLoading}
          error={linksError}
          statusFilter={linkStatusFilter}
          searchQuery={linkSearchQuery}
          onStatusFilterChange={setLinkStatusFilter}
          onSearchChange={setLinkSearchQuery}
          onRetry={loadLinksData}
          onBack={() => setSubView('overview')}
          onCreateLink={() => {
            setProductPrefill(null);
            setIsCreateLinkModalOpen(true);
          }}
          onOpenLinkDetail={handleOpenLinkDetail}
        />
        {modalLayer}
      </>
    );
  }

  if (subView === 'gateway' && gateway) {
    return (
      <GatewayConfigScreen
        businessId={businessId}
        gateway={gateway}
        onBack={() => setSubView('overview')}
        onUpdated={(updated) => {
          setGateway(updated);
          setToastMessage('Gateway configuration saved.');
        }}
      />
    );
  }

  return (
    <div className="relative flex min-h-dvh w-full flex-col overflow-x-hidden bg-[#050B18] text-white">
      <div
        className="pointer-events-none fixed inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <div className="absolute -top-44 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-gradient-to-b from-[#1261FF]/14 via-[#00C6E8]/8 to-transparent blur-3xl" />
      </div>

      {/* Top Header */}
      <header className="pt-safe sticky top-0 z-30 border-b border-[#152544] bg-[#081020]/95 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to Dashboard"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[#CBD5E1] transition-colors hover:bg-[#12203A] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8]"
            >
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight text-white truncate">
                Payments
              </h1>
              <p className="text-xs text-[#94A3B8] truncate">
                {businessName || 'KivoSell Merchant'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setSubView('gateway')}
              aria-label="Payment Gateway Settings"
              title="Gateway Settings"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#1B2E52] bg-[#0D1729] text-[#94A3B8] transition-colors hover:border-[#00C6E8]/50 hover:text-[#00C6E8]"
            >
              <Settings2 className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setSubView('links')}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-4 text-xs sm:text-sm font-semibold text-white shadow-[0_8px_20px_-6px_rgba(0,198,232,0.5)] hover:brightness-110 whitespace-nowrap"
            >
              <Link2 className="h-4 w-4" aria-hidden="true" />
              <span>Payment Links</span>
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-5xl flex-1 space-y-5 px-4 py-5 pb-24 sm:px-6 sm:py-6">
        {/* Gateway Setup Alert when Not Configured */}
        {gateway && !gateway.isGatewayConfigured && (
          <section
            aria-label="Gateway setup notice"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/35 bg-amber-950/20 px-4 py-3.5"
          >
            <div className="flex min-w-0 flex-1 items-start gap-2.5">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-400"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-semibold text-amber-100">
                  Payment gateway is not configured yet
                </p>
                <p className="mt-0.5 text-xs text-[#CBD5E1]">
                  Connect Razorpay, Stripe, or a Business UPI ID to accept
                  verified online payments.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSubView('gateway')}
              className="inline-flex min-h-[38px] shrink-0 items-center rounded-xl border border-amber-400/45 bg-amber-500/15 px-3.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/25 hover:text-white whitespace-nowrap"
            >
              Configure Gateway
            </button>
          </section>
        )}

        {/* Date Filter Tabs */}
        <section aria-label="Payment date filters" className="space-y-3">
          <div
            role="tablist"
            aria-label="Filter payments by date range"
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar rounded-2xl border border-[#1B2E52] bg-[#0D1729]/95 p-1.5"
          >
            {DATE_FILTERS.map((filter) => {
              const isSelected = dateFilter === filter.id;
              return (
                <button
                  key={filter.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setDateFilter(filter.id)}
                  className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                    isSelected
                      ? 'bg-gradient-to-r from-[#1261FF] to-[#00C6E8] text-white shadow-[0_6px_18px_-6px_rgba(0,198,232,0.55)]'
                      : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  {filter.id === 'custom' && (
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{filter.label}</span>
                </button>
              );
            })}
          </div>

          {dateFilter === 'custom' && (
            <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[#1B2E52] bg-[#0D1729]/95 p-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="pay-custom-start"
                  className="block text-xs font-semibold text-[#94A3B8]"
                >
                  From Date
                </label>
                <input
                  id="pay-custom-start"
                  type="date"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className="mt-1 h-11 w-full rounded-xl border border-[#1B2E52] bg-[#081020] px-3.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="pay-custom-end"
                  className="block text-xs font-semibold text-[#94A3B8]"
                >
                  To Date
                </label>
                <input
                  id="pay-custom-end"
                  type="date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="mt-1 h-11 w-full rounded-xl border border-[#1B2E52] bg-[#081020] px-3.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                />
              </div>
            </div>
          )}
        </section>

        {/* Summary Metrics Grid */}
        <section aria-label="Payment summary metrics" className="space-y-3">
          {/* Primary Hero Metric: Total Collection */}
          <div className="rounded-3xl border border-[#1B2E52] bg-gradient-to-br from-[#0D1729] via-[#10203F] to-[#0B172E] p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs sm:text-sm font-medium text-[#94A3B8]">
                  Total Collection
                </p>
                <p className="mt-1 font-display text-3xl sm:text-4xl font-bold tabular-nums text-white">
                  {formatMoney(summary.totalCollection, currency)}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setProductPrefill(null);
                  setIsCreateLinkModalOpen(true);
                }}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#00C6E8]/45 bg-[#1261FF]/20 px-4 text-xs sm:text-sm font-semibold text-[#00C6E8] hover:bg-[#1261FF]/30 hover:text-white whitespace-nowrap"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Create Payment Link</span>
              </button>
            </div>
          </div>

          {/* Four Secondary Summary Cards */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-2xl border border-[#1B2E52] bg-[#0D1729]/95 p-4">
              <p className="text-xs font-medium text-[#94A3B8]">
                Successful Payments
              </p>
              <p className="mt-1.5 font-display text-xl sm:text-2xl font-bold tabular-nums text-emerald-400">
                {formatMoney(summary.successfulAmount, currency)}
              </p>
              <p className="mt-1 text-xs tabular-nums text-[#64748B]">
                {summary.successfulCount}{' '}
                {summary.successfulCount === 1 ? 'transaction' : 'transactions'}
              </p>
            </div>

            <div className="rounded-2xl border border-[#1B2E52] bg-[#0D1729]/95 p-4">
              <p className="text-xs font-medium text-[#94A3B8]">
                Pending Payments
              </p>
              <p className="mt-1.5 font-display text-xl sm:text-2xl font-bold tabular-nums text-amber-400">
                {formatMoney(summary.pendingAmount, currency)}
              </p>
              <p className="mt-1 text-xs tabular-nums text-[#64748B]">
                {summary.pendingCount}{' '}
                {summary.pendingCount === 1 ? 'transaction' : 'transactions'}
              </p>
            </div>

            <div className="rounded-2xl border border-[#1B2E52] bg-[#0D1729]/95 p-4">
              <p className="text-xs font-medium text-[#94A3B8]">
                Failed Payments
              </p>
              <p className="mt-1.5 font-display text-xl sm:text-2xl font-bold tabular-nums text-rose-400">
                {formatMoney(summary.failedAmount, currency)}
              </p>
              <p className="mt-1 text-xs tabular-nums text-[#64748B]">
                {summary.failedCount}{' '}
                {summary.failedCount === 1 ? 'transaction' : 'transactions'}
              </p>
            </div>

            <div className="rounded-2xl border border-[#1B2E52] bg-[#0D1729]/95 p-4">
              <p className="text-xs font-medium text-[#94A3B8]">
                Refunded Amount
              </p>
              <p className="mt-1.5 font-display text-xl sm:text-2xl font-bold tabular-nums text-sky-400">
                {formatMoney(summary.refundedAmount, currency)}
              </p>
              <p className="mt-1 text-xs tabular-nums text-[#64748B]">
                {summary.refundedCount}{' '}
                {summary.refundedCount === 1 ? 'refund' : 'refunds'}
              </p>
            </div>
          </div>
        </section>

        {/* Payment Transaction History */}
        <section aria-label="Payment transaction history" className="space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <h2 className="font-display text-base sm:text-lg font-bold text-white">
              Transaction History
            </h2>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={cycleSortMode}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#1B2E52] bg-[#0D1729] px-3 text-xs font-semibold text-[#CBD5E1] hover:border-[#00C6E8]/45 hover:text-white whitespace-nowrap"
              >
                <ArrowUpDown className="h-3.5 w-3.5 text-[#00C6E8]" aria-hidden="true" />
                <span>Sort: {sortLabel}</span>
              </button>

              <button
                type="button"
                disabled={sortedTransactions.length === 0}
                onClick={() =>
                  exportTransactionsCsv(sortedTransactions, businessName)
                }
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#1B2E52] bg-[#0D1729] px-3 text-xs font-semibold text-[#00C6E8] hover:border-[#00C6E8]/45 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download CSV</span>
              </button>
            </div>
          </div>

          {/* Search & Status Filter Bar */}
          <div className="space-y-3 rounded-2xl border border-[#1B2E52] bg-[#0D1729]/95 p-3.5 sm:p-4">
            <div className="relative flex items-center">
              <Search
                className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#94A3B8]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={txSearchQuery}
                onChange={(e) => setTxSearchQuery(e.target.value)}
                placeholder="Search customer, phone, order ID, product or transaction ID..."
                className="h-11 w-full rounded-xl border border-[#1B2E52] bg-[#081020] pl-10 pr-9 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
              />
              {txSearchQuery && (
                <button
                  type="button"
                  onClick={() => setTxSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2 inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#94A3B8] hover:text-white"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <div
              role="tablist"
              aria-label="Filter transactions by status"
              className="flex items-center gap-1.5 overflow-x-auto no-scrollbar"
            >
              {TX_STATUS_FILTERS.map((status) => {
                const isSelected = txStatusFilter === status;
                return (
                  <button
                    key={status}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setTxStatusFilter(status)}
                    className={`min-h-[38px] shrink-0 rounded-xl px-3.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                      isSelected
                        ? 'bg-gradient-to-r from-[#1261FF] to-[#00C6E8] text-white'
                        : 'border border-[#1B2E52] bg-[#081020] text-[#CBD5E1] hover:border-[#00C6E8]/45 hover:text-white'
                    }`}
                  >
                    {status}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Transaction List / States */}
          {txError ? (
            <div className="rounded-2xl border border-rose-500/40 bg-rose-950/30 p-5 text-center">
              <p className="text-sm font-medium text-rose-200">{txError}</p>
              <button
                type="button"
                onClick={loadOverviewData}
                className="mt-3 inline-flex min-h-[40px] items-center rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-500"
              >
                Retry
              </button>
            </div>
          ) : isTxLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="h-28 animate-pulse rounded-2xl border border-[#1B2E52] bg-[#0D1729]/70"
                />
              ))}
            </div>
          ) : sortedTransactions.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[#1E355E] bg-[#0D1729]/85 px-5 py-12 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#1B2E52] bg-[#081020] text-[#00C6E8]">
                <Wallet className="h-6 w-6" aria-hidden="true" />
              </div>
              <p className="mt-3.5 font-display text-base sm:text-lg font-semibold text-white">
                No payment transactions yet
              </p>
              <p className="mx-auto mt-1 max-w-sm text-xs sm:text-sm leading-relaxed text-[#94A3B8]">
                {txStatusFilter !== 'All' || txSearchQuery.trim()
                  ? 'No transactions match your current filter or search query.'
                  : 'Create and share a payment link with your customers. Verified transactions will appear here automatically.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setProductPrefill(null);
                  setIsCreateLinkModalOpen(true);
                }}
                className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-5 text-sm font-semibold text-white hover:brightness-110"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Create Payment Link</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {sortedTransactions.map((tx) => {
                const statusMeta = TX_STATUS_STYLE[tx.status];
                const StatusIcon = statusMeta.icon;
                return (
                  <button
                    key={tx.id}
                    type="button"
                    onClick={() => handleOpenTransactionDetail(tx.id)}
                    className="group flex w-full flex-col gap-2.5 rounded-2xl border border-[#1B2E52] bg-[#0D1729]/95 p-4 text-left transition-colors hover:border-[#00C6E8]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="font-display text-sm sm:text-base font-bold text-white truncate group-hover:text-[#00C6E8]">
                          {tx.customerName || 'Walk-in Customer'}
                        </p>
                        <p className="mt-0.5 text-xs tabular-nums text-[#94A3B8] truncate">
                          {[tx.customerPhone || 'No phone', tx.orderId || 'Direct Link']
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      </div>

                      <div className="text-right shrink-0">
                        <p className="font-display text-base sm:text-lg font-bold tabular-nums text-white">
                          {formatMoney(tx.amount, tx.currency)}
                        </p>
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-semibold ${statusMeta.textClass}`}
                        >
                          <StatusIcon className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{tx.status}</span>
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#152544] pt-2.5 text-xs text-[#94A3B8]">
                      <span className="truncate font-medium text-[#CBD5E1]">
                        {tx.productName}
                      </span>
                      <span className="tabular-nums shrink-0">
                        {tx.paymentMethod} ·{' '}
                        <span className="font-mono text-[#CBD5E1]">
                          {tx.transactionRef}
                        </span>{' '}
                        · {formatDateTime(tx.paidAt || tx.createdAt)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {toastMessage && (() => {
        const isError = /unable|could not|failed|failure|error|cannot|not found|please enter|invalid|denied/i.test(toastMessage);
        return (
          <div
            role={isError ? 'alert' : 'status'}
            aria-live={isError ? 'assertive' : 'polite'}
            className={`fixed bottom-6 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs font-medium text-white shadow-2xl backdrop-blur-md sm:text-sm ${isError ? 'border-rose-400/50 bg-[#25111A]/95' : 'border-emerald-400/45 bg-[#0D211D]/95'}`}
          >
            <span className="flex min-w-0 flex-1 items-center gap-2">
              {isError ? <AlertCircle className="h-5 w-5 shrink-0 text-rose-300" aria-hidden="true" /> : <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-300" aria-hidden="true" />}
              <span>{toastMessage}</span>
            </span>
            <button type="button" onClick={() => setToastMessage(null)} aria-label="Dismiss notification" className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#94A3B8] hover:text-white">
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        );
      })()}


      {modalLayer}
    </div>
  );
}

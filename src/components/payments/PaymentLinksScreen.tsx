import {
  ArrowLeft,
  Check,
  Copy,
  Link2,
  Package,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type {
  PaymentLink,
  PaymentLinkStats,
  PaymentLinkStatus,
} from '../../types/payments';
import {
  formatDateTime,
  formatMoney,
  formatShortDate,
  LINK_STATUS_STYLE,
} from './paymentUtils';

type LinkFilterStatus = 'All' | PaymentLinkStatus;

const LINK_STATUS_FILTERS: LinkFilterStatus[] = [
  'All',
  'Active',
  'Paid',
  'Expired',
  'Cancelled',
];

interface PaymentLinksScreenProps {
  links: PaymentLink[];
  stats: PaymentLinkStats;
  isLoading: boolean;
  error: string | null;
  statusFilter: LinkFilterStatus;
  searchQuery: string;
  onStatusFilterChange: (status: LinkFilterStatus) => void;
  onSearchChange: (value: string) => void;
  onRetry: () => void;
  onBack: () => void;
  onCreateLink: () => void;
  onOpenLinkDetail: (link: PaymentLink) => void;
}

export function PaymentLinksScreen({
  links,
  stats,
  isLoading,
  error,
  statusFilter,
  searchQuery,
  onStatusFilterChange,
  onSearchChange,
  onRetry,
  onBack,
  onCreateLink,
  onOpenLinkDetail,
}: PaymentLinksScreenProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyLink = (link: PaymentLink) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(link.paymentUrl).catch(() => {});
    }
    setCopiedId(link.id);
    window.setTimeout(() => setCopiedId((curr) => (curr === link.id ? null : curr)), 2000);
  };

  return (
    <div className="relative flex min-h-dvh w-full flex-col overflow-x-hidden bg-[#050B18] text-white">
      <div
        className="pointer-events-none fixed inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <div className="absolute -top-44 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-gradient-to-b from-[#1261FF]/14 via-[#00C6E8]/8 to-transparent blur-3xl" />
      </div>

      {/* Header */}
      <header className="pt-safe sticky top-0 z-30 border-b border-[#152544] bg-[#081020]/95 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to Payments"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[#CBD5E1] transition-colors hover:bg-[#12203A] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8]"
            >
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight text-white truncate">
                Links
              </h1>
              <p className="text-xs font-medium tabular-nums text-[#94A3B8]">
                {stats.totalLinks} {stats.totalLinks === 1 ? 'link' : 'links'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCreateLink}
            className="inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-4 text-xs sm:text-sm font-semibold text-white shadow-[0_8px_20px_-6px_rgba(0,198,232,0.55)] hover:brightness-110 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Create Payment Link</span>
          </button>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-5xl flex-1 space-y-5 px-4 py-5 pb-20 sm:px-6 sm:py-6">
        {/* Link Statistics Grid */}
        <section
          aria-label="Payment link statistics"
          className="grid grid-cols-2 gap-3 sm:grid-cols-4"
        >
          <div className="rounded-2xl border border-[#1B2E52] bg-[#0D1729]/95 p-4">
            <p className="text-xs font-medium text-[#94A3B8]">Total Links</p>
            <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-white">
              {stats.totalLinks}
            </p>
          </div>
          <div className="rounded-2xl border border-[#1B2E52] bg-[#0D1729]/95 p-4">
            <p className="text-xs font-medium text-[#94A3B8]">Active Links</p>
            <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-[#00C6E8]">
              {stats.activeLinks}
            </p>
          </div>
          <div className="rounded-2xl border border-[#1B2E52] bg-[#0D1729]/95 p-4">
            <p className="text-xs font-medium text-[#94A3B8]">Paid Links</p>
            <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-emerald-400">
              {stats.paidLinks}
            </p>
          </div>
          <div className="rounded-2xl border border-[#1B2E52] bg-[#0D1729]/95 p-4">
            <p className="text-xs font-medium text-[#94A3B8]">Expired Links</p>
            <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-amber-400">
              {stats.expiredLinks}
            </p>
          </div>
        </section>

        {/* Search & Status Filters */}
        <section
          aria-label="Filter payment links"
          className="space-y-3 rounded-2xl border border-[#1B2E52] bg-[#0D1729]/95 p-3.5 sm:p-4"
        >
          <div className="relative flex items-center">
            <Search
              className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#94A3B8]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search by product, description, customer or link code..."
              className="h-11 w-full rounded-xl border border-[#1B2E52] bg-[#081020] pl-10 pr-9 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2 inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#94A3B8] hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div
            role="tablist"
            aria-label="Filter links by status"
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar"
          >
            {LINK_STATUS_FILTERS.map((status) => {
              const isSelected = statusFilter === status;
              return (
                <button
                  key={status}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => onStatusFilterChange(status)}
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
        </section>

        {/* Payment Links List */}
        {error ? (
          <div className="rounded-2xl border border-rose-500/40 bg-rose-950/30 p-5 text-center">
            <p className="text-sm font-medium text-rose-200">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-3 inline-flex min-h-[40px] items-center rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-500"
            >
              Retry
            </button>
          </div>
        ) : isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-28 animate-pulse rounded-2xl border border-[#1B2E52] bg-[#0D1729]/70"
              />
            ))}
          </div>
        ) : links.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#1E355E] bg-[#0D1729]/85 px-5 py-12 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#1B2E52] bg-[#081020] text-[#00C6E8]">
              <Link2 className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="mt-3.5 font-display text-base sm:text-lg font-semibold text-white">
              {statusFilter !== 'All' || searchQuery.trim()
                ? 'No matching payment links'
                : 'No payment links created yet'}
            </p>
            <p className="mx-auto mt-1 max-w-sm text-xs sm:text-sm leading-relaxed text-[#94A3B8]">
              {statusFilter !== 'All' || searchQuery.trim()
                ? 'Try clearing your search or choosing another status filter.'
                : 'Create a payment link from any catalogue product or enter a custom amount to collect payments via WhatsApp or link share.'}
            </p>
            <button
              type="button"
              onClick={onCreateLink}
              className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-5 text-sm font-semibold text-white hover:brightness-110"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Create Payment Link</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
            {links.map((link) => {
              const firstItem = link.items[0];
              const productImage = firstItem?.productImage;
              const statusMeta = LINK_STATUS_STYLE[link.status];
              const StatusIcon = statusMeta.icon;
              const isCopied = copiedId === link.id;

              return (
                <article
                  key={link.id}
                  className="flex flex-col justify-between gap-3.5 rounded-2xl border border-[#1B2E52] bg-[#0D1729]/95 p-4 transition-colors hover:border-[#00C6E8]/45"
                >
                  <div className="flex items-start gap-3.5">
                    <button
                      type="button"
                      onClick={() => onOpenLinkDetail(link)}
                      aria-label={`Open details for ${link.title}`}
                      className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#1E355E] bg-[#081020] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8]"
                    >
                      {productImage ? (
                        <img
                          src={productImage}
                          alt={link.title}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Package
                          className="h-6 w-6 text-[#00C6E8]"
                          aria-hidden="true"
                        />
                      )}
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenLinkDetail(link)}
                          className="min-w-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] rounded-md"
                        >
                          <h2 className="font-display text-sm sm:text-base font-bold text-white truncate hover:text-[#00C6E8]">
                            {link.title}
                          </h2>
                        </button>

                        <span className="font-display text-base sm:text-lg font-bold tabular-nums text-white shrink-0">
                          {formatMoney(link.amount, link.currency)}
                        </span>
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#94A3B8]">
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${statusMeta.textClass}`}
                        >
                          <StatusIcon className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{link.status}</span>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          Created {formatDateTime(link.createdAt)}
                        </span>
                        {link.expiresAt && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">
                              Expires {formatShortDate(link.expiresAt)}
                            </span>
                          </>
                        )}
                      </div>

                      {link.customerName && (
                        <p className="mt-1 text-xs text-[#CBD5E1] truncate">
                          Customer: {link.customerName}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Link URL & Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#152544] pt-3">
                    <span className="min-w-0 flex-1 truncate font-mono text-xs text-[#7DD3FC]">
                      {link.paymentUrl}
                    </span>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleCopyLink(link)}
                        aria-label={`Copy payment link for ${link.title}`}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#1B2E52] bg-[#081020] px-3 text-xs font-semibold text-[#00C6E8] hover:border-[#00C6E8]/50"
                      >
                        {isCopied ? (
                          <>
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenLinkDetail(link)}
                        className="inline-flex min-h-[38px] items-center rounded-xl border border-[#1B2E52] bg-[#081020] px-3 text-xs font-semibold text-white hover:border-[#00C6E8]/50 hover:text-[#00C6E8]"
                      >
                        Details
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

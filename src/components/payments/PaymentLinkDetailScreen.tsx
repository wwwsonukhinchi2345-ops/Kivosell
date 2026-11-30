import {
  ArrowLeft,
  Ban,
  Check,
  Copy,
  ExternalLink,
  Package,
  Receipt,
} from 'lucide-react';
import { useState } from 'react';
import type { PaymentLink } from '../../types/payments';
import { WhatsAppLogo } from '../brand/AuthProviderLogos';
import {
  formatDateTime,
  formatMoney,
  formatShortDate,
  LINK_STATUS_STYLE,
} from './paymentUtils';

interface PaymentLinkDetailScreenProps {
  link: PaymentLink;
  isCancelling: boolean;
  onBack: () => void;
  onCancelLink: (linkId: string) => void;
  onViewPaymentDetails: (transactionId: string) => void;
  onOpenCheckoutPreview?: (linkCode: string) => void;
}

export function PaymentLinkDetailScreen({
  link,
  isCancelling,
  onBack,
  onCancelLink,
  onViewPaymentDetails,
  onOpenCheckoutPreview,
}: PaymentLinkDetailScreenProps) {
  const [copied, setCopied] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);

  const statusMeta = LINK_STATUS_STYLE[link.status];
  const StatusIcon = statusMeta.icon;

  const handleCopy = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(link.paymentUrl).catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  };

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(
    `Hi${link.customerName ? ` ${link.customerName}` : ''}, please complete your payment of ${formatMoney(
      link.amount,
      link.currency
    )} for ${link.title}: ${link.paymentUrl}`
  )}`;

  return (
    <div className="relative flex min-h-dvh w-full flex-col overflow-x-hidden bg-[#050B18] text-white">
      <header className="pt-safe sticky top-0 z-30 border-b border-[#152544] bg-[#081020]/95 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to Payment Links"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[#CBD5E1] transition-colors hover:bg-[#12203A] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8]"
            >
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight text-white truncate">
                Payment Link Details
              </h1>
              <p className="font-mono text-xs tabular-nums text-[#94A3B8] truncate">
                ID: {link.linkCode.toUpperCase()}
              </p>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 text-sm font-semibold shrink-0 ${statusMeta.textClass}`}
          >
            <StatusIcon className="h-4 w-4" aria-hidden="true" />
            <span>{link.status}</span>
          </span>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-4xl flex-1 space-y-5 px-4 py-5 pb-20 sm:px-6 sm:py-6">
        {/* Primary Summary Card */}
        <section className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#162747] pb-5">
            <div>
              <p className="text-xs text-[#94A3B8]">
                {link.creationMethod === 'product'
                  ? 'Product Payment Link'
                  : 'Custom Payment Link'}
              </p>
              <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold text-white">
                {link.title}
              </h2>
              {link.description && link.description !== link.title && (
                <p className="mt-1 text-sm text-[#94A3B8]">
                  {link.description}
                </p>
              )}
            </div>

            <div className="text-left sm:text-right">
              <p className="text-xs text-[#94A3B8]">Amount</p>
              <p className="mt-0.5 font-display text-2xl sm:text-3xl font-bold tabular-nums text-white">
                {formatMoney(link.amount, link.currency)}
              </p>
            </div>
          </div>

          {/* Payment URL */}
          <div className="mt-4">
            <p className="text-xs font-semibold text-[#94A3B8]">Payment URL</p>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 rounded-xl border border-[#1B2E52] bg-[#081020] p-2.5">
              <span className="min-w-0 flex-1 break-all font-mono text-xs sm:text-sm text-[#00C6E8]">
                {link.paymentUrl}
              </span>
              {onOpenCheckoutPreview && (
                <button
                  type="button"
                  onClick={() => onOpenCheckoutPreview(link.linkCode)}
                  className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg border border-[#1B2E52] bg-[#0D1729] px-3 text-xs font-semibold text-white hover:border-[#00C6E8]/50 hover:text-[#00C6E8]"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Open Page</span>
                </button>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-4 text-sm font-semibold text-white hover:brightness-110"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>Copied Link</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  <span>Copy Link</span>
                </>
              )}
            </button>

            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#16A34A]/40 bg-[#16A34A]/15 px-4 text-sm font-semibold text-[#22C55E] hover:bg-[#16A34A]/25 hover:text-white"
            >
              <WhatsAppLogo className="h-4 w-4" innerFill="#0D1729" />
              <span>Share on WhatsApp</span>
            </a>

            {link.transactionId && (
              <button
                type="button"
                onClick={() => onViewPaymentDetails(link.transactionId!)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#1B2E52] bg-[#081020] px-4 text-sm font-semibold text-[#00C6E8] hover:border-[#00C6E8]/50"
              >
                <Receipt className="h-4 w-4" aria-hidden="true" />
                <span>View Payment Details</span>
              </button>
            )}

            {link.status === 'Active' && !confirmCancel && (
              <button
                type="button"
                onClick={() => setConfirmCancel(true)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-rose-500/35 bg-rose-950/30 px-4 text-sm font-semibold text-rose-300 hover:bg-rose-950/60 hover:text-white"
              >
                <Ban className="h-4 w-4" aria-hidden="true" />
                <span>Cancel Link</span>
              </button>
            )}
          </div>

          {confirmCancel && link.status === 'Active' && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-500/40 bg-rose-950/35 p-4">
              <p className="text-xs sm:text-sm text-rose-100">
                Cancel this payment link? Customers will no longer be able to
                pay using it.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmCancel(false)}
                  className="min-h-[38px] rounded-xl border border-[#1B2E52] bg-[#081020] px-3.5 text-xs font-semibold text-[#CBD5E1]"
                >
                  Keep Active
                </button>
                <button
                  type="button"
                  disabled={isCancelling}
                  onClick={() => {
                    onCancelLink(link.id);
                    setConfirmCancel(false);
                  }}
                  className="min-h-[38px] rounded-xl bg-rose-600 px-3.5 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
                >
                  {isCancelling ? 'Cancelling...' : 'Confirm Cancel'}
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Metadata & Customer Details */}
        <section className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5 sm:p-6">
          <h3 className="font-display text-base font-bold text-white">
            Link &amp; Customer Information
          </h3>

          <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs text-[#94A3B8]">Link ID</dt>
              <dd className="mt-0.5 font-mono text-sm text-white">
                {link.id}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#94A3B8]">Creation Date</dt>
              <dd className="mt-0.5 text-sm tabular-nums text-white">
                {formatDateTime(link.createdAt)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#94A3B8]">Expiry Date</dt>
              <dd className="mt-0.5 text-sm tabular-nums text-white">
                {link.expiresAt ? formatShortDate(link.expiresAt) : 'No expiry'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#94A3B8]">Customer Name</dt>
              <dd className="mt-0.5 text-sm text-white">
                {link.customerName || 'Not assigned'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#94A3B8]">Customer Phone</dt>
              <dd className="mt-0.5 text-sm tabular-nums text-[#CBD5E1]">
                {link.customerPhone || '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#94A3B8]">Customer Email</dt>
              <dd className="mt-0.5 text-sm text-[#CBD5E1]">
                {link.customerEmail || '—'}
              </dd>
            </div>
          </dl>
        </section>

        {/* Product Line Items */}
        {link.items.length > 0 && (
          <section className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5 sm:p-6">
            <h3 className="font-display text-base font-bold text-white">
              Product Details
            </h3>
            <ul className="mt-4 divide-y divide-[#162747]">
              {link.items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#1E355E] bg-[#081020]">
                      {item.productImage ? (
                        <img
                          src={item.productImage}
                          alt={item.productName}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Package
                          className="h-5 w-5 text-[#00C6E8]"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-white">
                        {item.productName}
                      </p>
                      <p className="text-xs tabular-nums text-[#94A3B8]">
                        {formatMoney(item.unitPrice, link.currency)} ×{' '}
                        {item.quantity}
                      </p>
                    </div>
                  </div>
                  <span className="font-display text-sm font-bold tabular-nums text-white shrink-0">
                    {formatMoney(item.lineTotal, link.currency)}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Link Status History */}
        {link.history && link.history.length > 0 && (
          <section className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5 sm:p-6">
            <h3 className="font-display text-base font-bold text-white">
              Status History
            </h3>
            <ul className="mt-4 divide-y divide-[#162747]">
              {link.history.map((entry) => (
                <li
                  key={entry.id}
                  className="flex flex-wrap items-start justify-between gap-2 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-white">
                      {entry.previousStatus
                        ? `${entry.previousStatus} → ${entry.newStatus}`
                        : entry.newStatus}
                    </p>
                    <p className="mt-0.5 text-xs text-[#94A3B8]">
                      {entry.note}
                    </p>
                  </div>
                  <span className="text-xs tabular-nums text-[#64748B]">
                    {formatDateTime(entry.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </div>
  );
}

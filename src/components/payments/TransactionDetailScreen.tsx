import { ArrowLeft, Printer, Receipt } from 'lucide-react';
import type { PaymentTransaction } from '../../types/payments';
import {
  formatDateTime,
  formatMoney,
  TX_STATUS_STYLE,
} from './paymentUtils';

interface TransactionDetailScreenProps {
  transaction: PaymentTransaction;
  businessName: string;
  onBack: () => void;
}

export function TransactionDetailScreen({
  transaction,
  businessName,
  onBack,
}: TransactionDetailScreenProps) {
  const statusMeta = TX_STATUS_STYLE[transaction.status];
  const StatusIcon = statusMeta.icon;

  return (
    <div className="relative flex min-h-dvh w-full flex-col overflow-x-hidden bg-[#050B18] text-white">
      <header className="no-print pt-safe sticky top-0 z-30 border-b border-[#152544] bg-[#081020]/95 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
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
                Transaction Details
              </h1>
              <p className="text-xs font-mono tabular-nums text-[#94A3B8] truncate">
                {transaction.transactionRef}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-4 text-xs sm:text-sm font-semibold text-white shadow-[0_8px_20px_-6px_rgba(0,198,232,0.5)] hover:brightness-110 whitespace-nowrap"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            <span>Print Receipt</span>
          </button>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-4xl flex-1 space-y-5 px-4 py-5 pb-20 sm:px-6 sm:py-6">
        {/* Printable Receipt Card */}
        <section
          aria-label="Payment receipt"
          className="print-receipt-area rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5 shadow-[0_18px_45px_-20px_rgba(2,8,23,0.95)] sm:p-7"
        >
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#162747] pb-5">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#00C6E8]">
                <Receipt className="h-4 w-4" aria-hidden="true" />
                <span>Payment Receipt</span>
              </div>
              <h2 className="mt-1.5 font-display text-xl sm:text-2xl font-bold text-white">
                {businessName || 'KivoSell Merchant'}
              </h2>
              <p className="mt-1 text-xs tabular-nums text-[#94A3B8]">
                {formatDateTime(transaction.paidAt || transaction.createdAt)}
              </p>
            </div>

            <div className="text-left sm:text-right">
              <p className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-white">
                {formatMoney(transaction.amount, transaction.currency)}
              </p>
              <div
                className={`mt-1 inline-flex items-center gap-1.5 text-sm font-semibold ${statusMeta.textClass}`}
              >
                <StatusIcon className="h-4 w-4" aria-hidden="true" />
                <span>{transaction.status}</span>
              </div>
            </div>
          </div>

          <dl className="mt-5 grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs text-[#94A3B8]">Transaction ID</dt>
              <dd className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-white">
                {transaction.transactionRef}
              </dd>
            </div>

            <div>
              <dt className="text-xs text-[#94A3B8]">Order ID</dt>
              <dd className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-white">
                {transaction.orderId || '—'}
              </dd>
            </div>

            <div>
              <dt className="text-xs text-[#94A3B8]">Customer Name</dt>
              <dd className="mt-0.5 text-sm font-semibold text-white">
                {transaction.customerName || 'Walk-in Customer'}
              </dd>
            </div>

            <div>
              <dt className="text-xs text-[#94A3B8]">Customer Contact</dt>
              <dd className="mt-0.5 text-sm text-[#CBD5E1] tabular-nums">
                {[transaction.customerPhone, transaction.customerEmail]
                  .filter(Boolean)
                  .join(' · ') || '—'}
              </dd>
            </div>

            <div>
              <dt className="text-xs text-[#94A3B8]">Product / Item</dt>
              <dd className="mt-0.5 text-sm font-semibold text-white">
                {transaction.productName}
              </dd>
            </div>

            <div>
              <dt className="text-xs text-[#94A3B8]">Payment Method</dt>
              <dd className="mt-0.5 text-sm font-medium text-white">
                {transaction.paymentMethod}
              </dd>
            </div>

            <div>
              <dt className="text-xs text-[#94A3B8]">Payment Gateway</dt>
              <dd className="mt-0.5 text-sm font-medium text-white">
                {transaction.paymentGateway}
              </dd>
            </div>

            <div>
              <dt className="text-xs text-[#94A3B8]">Gateway Reference ID</dt>
              <dd className="mt-0.5 font-mono text-sm tabular-nums text-[#CBD5E1]">
                {transaction.gatewayReferenceId ||
                  transaction.gatewayOrderId ||
                  '—'}
              </dd>
            </div>

            {transaction.status === 'Refunded' && (
              <div>
                <dt className="text-xs text-[#94A3B8]">Refunded Amount</dt>
                <dd className="mt-0.5 text-sm font-semibold tabular-nums text-sky-400">
                  {formatMoney(
                    transaction.refundedAmount || transaction.amount,
                    transaction.currency
                  )}
                </dd>
              </div>
            )}

            {transaction.failureReason && (
              <div className="sm:col-span-2">
                <dt className="text-xs text-[#94A3B8]">Failure Reason</dt>
                <dd className="mt-0.5 text-sm font-medium text-rose-300">
                  {transaction.failureReason}
                </dd>
              </div>
            )}
          </dl>
        </section>

        {/* Status Audit Timeline */}
        {transaction.history && transaction.history.length > 0 && (
          <section
            aria-label="Payment status history"
            className="no-print rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5 sm:p-6"
          >
            <h3 className="font-display text-base font-bold text-white">
              Status History
            </h3>
            <ul className="mt-4 divide-y divide-[#162747]">
              {transaction.history.map((entry) => (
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

import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Edit3,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  Printer,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import type { Order, OrderStatus } from '../../../types/portal';
import {
  ORDER_STATUS_STYLE_META,
  PAYMENT_STATUS_STYLE_META,
  VALID_ORDER_TRANSITIONS,
  buildPhoneTelHref,
  buildWhatsAppHref,
  formatOrderDateTime,
} from '../../../utils/orderStorage';
import { formatMoney } from '../../payments/paymentUtils';

interface OrderDetailsViewProps {
  order: Order;
  onBack: () => void;
  onRequestStatusChange: (order: Order, nextStatus: OrderStatus) => void;
  onOpenUpdatePayment: (order: Order) => void;
  onOpenEditNote: (order: Order) => void;
  onOpenInvoice: (order: Order) => void;
  onNotify: (message: string) => void;
}

export function OrderDetailsView({
  order,
  onBack,
  onRequestStatusChange,
  onOpenUpdatePayment,
  onOpenEditNote,
  onOpenInvoice,
  onNotify,
}: OrderDetailsViewProps) {
  const [copiedKey, setCopiedKey] = useState<'phone' | 'order' | null>(null);

  const validNext = VALID_ORDER_TRANSITIONS[order.orderStatus] ?? [];
  const statusMeta = ORDER_STATUS_STYLE_META[order.orderStatus];
  const paymentMeta = PAYMENT_STATUS_STYLE_META[order.paymentStatus];

  const handleCopy = async (text: string, type: 'phone' | 'order') => {
    try {
      await navigator.clipboard?.writeText(text);
      setCopiedKey(type);
      onNotify(
        type === 'phone'
          ? `Copied customer number: ${text}`
          : `Copied Order ID #${text}`
      );
      window.setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      onNotify(text);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Valid Workflow Actions */}
      <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to orders list"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#1E2D47] bg-[#0D1729] text-[#CBD5E1] hover:border-[#00C6E8]/50 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-medium text-[#94A3B8]">
                  Orders /{' '}
                  <span className="font-mono text-[#00C6E8]">
                    #{order.orderNumber}
                  </span>
                </p>
                <span
                  className={`inline-flex items-center rounded-lg border px-2 py-0.5 text-[11px] font-bold ${statusMeta.badgeClass}`}
                >
                  {order.orderStatus}
                </span>
              </div>
              <h1 className="mt-1 font-display text-xl sm:text-2xl font-bold text-white truncate">
                Order #{order.orderNumber} · {order.customer.name}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {validNext.includes('Confirmed') && (
              <button
                type="button"
                onClick={() => onRequestStatusChange(order, 'Confirmed')}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-4 text-xs font-semibold text-white hover:brightness-110 whitespace-nowrap"
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Confirm Order</span>
              </button>
            )}

            {validNext.includes('Accepted') && (
              <button
                type="button"
                onClick={() => onRequestStatusChange(order, 'Accepted')}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-4 text-xs font-semibold text-white hover:brightness-110 whitespace-nowrap"
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Accept / Start Processing</span>
              </button>
            )}

            {validNext.includes('Completed') && (
              <button
                type="button"
                onClick={() => onRequestStatusChange(order, 'Completed')}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-500 whitespace-nowrap"
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Mark as Completed</span>
              </button>
            )}

            {validNext.includes('Rejected') && (
              <button
                type="button"
                onClick={() => onRequestStatusChange(order, 'Rejected')}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-950/35 px-3.5 text-xs font-semibold text-rose-200 hover:bg-rose-950/60 whitespace-nowrap"
              >
                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reject Order</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onOpenUpdatePayment(order)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 text-xs font-semibold text-white hover:border-[#00C6E8]/50 whitespace-nowrap"
            >
              <CreditCard className="h-3.5 w-3.5 text-[#00C6E8]" aria-hidden="true" />
              <span>Update Payment</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenInvoice(order)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 text-xs font-semibold text-white hover:border-[#00C6E8]/50 whitespace-nowrap"
            >
              <Printer className="h-3.5 w-3.5 text-[#00C6E8]" aria-hidden="true" />
              <span>Print Invoice</span>
            </button>
          </div>
        </div>
      </section>

      {order.orderStatus === 'Rejected' && order.rejectionReason && (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-950/35 px-5 py-4 text-xs sm:text-sm text-rose-200">
          <p className="font-bold text-rose-300">Rejection Reason</p>
          <p className="mt-1">{order.rejectionReason}</p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12 items-start">
        {/* Left Main Column: Ordered Products & Price Breakdown */}
        <div className="xl:col-span-8 space-y-5">
          {/* C. ORDERED PRODUCTS (Snapshot Data Only — No Private Supplier Info) */}
          <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5">
            <div className="flex items-center justify-between gap-2 border-b border-[#1E2D47] pb-3.5">
              <h2 className="font-display text-base font-bold text-white">
                Ordered Products ({order.items.length})
              </h2>
              <span className="text-xs font-semibold tabular-nums text-[#94A3B8]">
                {order.totalQuantity} total units
              </span>
            </div>

            <div className="mt-3 divide-y divide-[#1E2D47]">
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-3 py-3.5 first:pt-1 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#1E2D47] bg-[#050B18]">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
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
                      <p className="font-display text-sm font-bold text-white">
                        {item.name}
                      </p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-[#94A3B8]">
                        {item.sku && (
                          <span className="font-mono">SKU: {item.sku}</span>
                        )}
                        {item.variantName && (
                          <span>· Variant: {item.variantName}</span>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:justify-end tabular-nums">
                    <span className="text-xs text-[#94A3B8]">
                      {item.quantity} × {formatMoney(item.unitPrice, 'INR')}
                    </span>
                    <span className="font-display text-sm sm:text-base font-bold text-[#00C6E8]">
                      {formatMoney(item.totalPrice, 'INR')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* D. ORDER PRICE BREAKDOWN */}
          <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5">
            <h2 className="font-display text-base font-bold text-white border-b border-[#1E2D47] pb-3">
              Order Price Breakdown
            </h2>
            <dl className="mt-3.5 space-y-2.5 text-xs sm:text-sm tabular-nums">
              <div className="flex justify-between gap-4">
                <dt className="text-[#94A3B8]">Subtotal</dt>
                <dd className="font-semibold text-white">
                  {formatMoney(order.subtotal, 'INR')}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#94A3B8]">Discount</dt>
                <dd className="font-semibold text-emerald-400">
                  -{formatMoney(order.discount, 'INR')}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#94A3B8]">Tax</dt>
                <dd className="font-semibold text-white">
                  {formatMoney(order.tax, 'INR')}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#94A3B8]">Shipping Cost</dt>
                <dd className="font-semibold text-white">
                  {formatMoney(order.shippingCost, 'INR')}
                </dd>
              </div>
              <div className="flex justify-between gap-4 border-t border-[#1E2D47] pt-3">
                <dt className="font-display text-base font-bold text-white">
                  Grand Total
                </dt>
                <dd className="font-display text-xl font-bold text-[#00C6E8]">
                  {formatMoney(order.grandTotal, 'INR')}
                </dd>
              </div>
            </dl>
          </section>

          {/* E. ADDITIONAL INFORMATION & ORDER TIMELINE */}
          <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-[#1E2D47] pb-3">
              <h2 className="font-display text-base font-bold text-white">
                Notes & Order Activity Timeline
              </h2>
              <button
                type="button"
                onClick={() => onOpenEditNote(order)}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-xs font-semibold text-[#00C6E8] hover:border-[#00C6E8]/50"
              >
                <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{order.merchantNotes ? 'Edit Merchant Note' : 'Add Merchant Note'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[#1E2D47] bg-[#0D1729] p-3.5">
                <p className="text-xs font-semibold text-[#94A3B8]">
                  Customer Notes
                </p>
                <p className="mt-1 text-xs sm:text-sm leading-relaxed text-[#CBD5E1]">
                  {order.customerNotes || 'No special instructions left by buyer.'}
                </p>
              </div>

              <div className="rounded-xl border border-[#1E2D47] bg-[#0D1729] p-3.5">
                <p className="text-xs font-semibold text-[#94A3B8]">
                  Merchant Notes
                </p>
                <p className="mt-1 text-xs sm:text-sm leading-relaxed text-[#CBD5E1]">
                  {order.merchantNotes || 'No internal merchant notes recorded.'}
                </p>
              </div>
            </div>

            {/* Chronological Order Timeline */}
            <div className="pt-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-[#94A3B8]">
                Order Timeline ({order.timeline.length})
              </h3>
              <ol className="mt-3 space-y-3 border-l border-[#1E2D47] pl-4">
                {order.timeline.map((evt) => (
                  <li key={evt.id} className="relative">
                    <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border border-[#00C6E8] bg-[#050B18]" />
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-xs sm:text-sm font-semibold text-white">
                        {evt.previousStatus
                          ? `${evt.previousStatus} → ${evt.newStatus}`
                          : evt.newStatus}
                      </p>
                      <span className="inline-flex items-center gap-1 text-[11px] tabular-nums text-[#94A3B8]">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        {formatOrderDateTime(evt.timestamp)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#94A3B8]">
                      {evt.description}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          </section>
        </div>

        {/* Right Secondary Column: Order Information & Customer Information */}
        <div className="xl:col-span-4 space-y-5">
          {/* A. ORDER INFORMATION */}
          <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 space-y-3">
            <h2 className="font-display text-base font-bold text-white border-b border-[#1E2D47] pb-3">
              Order Information
            </h2>
            <dl className="space-y-2.5 text-xs sm:text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-[#94A3B8]">Order ID</dt>
                <dd className="font-mono font-bold text-[#00C6E8]">
                  #{order.orderNumber}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[#94A3B8]">Order Date</dt>
                <dd className="text-right tabular-nums text-white">
                  {formatOrderDateTime(order.orderDate)}
                </dd>
              </div>
              <div className="flex justify-between gap-3 items-center">
                <dt className="text-[#94A3B8]">Order Status</dt>
                <dd>
                  <span
                    className={`inline-flex items-center rounded-lg border px-2 py-0.5 text-xs font-bold ${statusMeta.badgeClass}`}
                  >
                    {order.orderStatus}
                  </span>
                </dd>
              </div>
              <div className="flex justify-between gap-3 items-center">
                <dt className="text-[#94A3B8]">Payment Status</dt>
                <dd>
                  <span
                    className={`inline-flex items-center rounded-lg border px-2 py-0.5 text-xs font-bold ${paymentMeta.badgeClass}`}
                  >
                    {order.paymentStatus}
                  </span>
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[#94A3B8]">Payment Method</dt>
                <dd className="font-medium text-white">{order.paymentMethod}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[#94A3B8]">Order Source</dt>
                <dd className="font-medium text-white">{order.orderSource}</dd>
              </div>
            </dl>
          </section>

          {/* B. CUSTOMER INFORMATION & COMMUNICATION */}
          <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 space-y-4">
            <h2 className="font-display text-base font-bold text-white border-b border-[#1E2D47] pb-3">
              Customer Information
            </h2>

            <dl className="space-y-2.5 text-xs sm:text-sm">
              <div>
                <dt className="text-[#94A3B8]">Customer Name</dt>
                <dd className="mt-0.5 font-semibold text-white">
                  {order.customer.name}
                  {order.customer.businessName && (
                    <span className="block text-xs font-normal text-[#94A3B8]">
                      {order.customer.businessName}
                    </span>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-[#94A3B8]">Mobile Number</dt>
                <dd className="mt-0.5 font-semibold tabular-nums text-white">
                  {order.customer.phone}
                </dd>
              </div>
              {order.customer.email && (
                <div>
                  <dt className="text-[#94A3B8]">Email</dt>
                  <dd className="mt-0.5 text-white">{order.customer.email}</dd>
                </div>
              )}
              <div>
                <dt className="text-[#94A3B8]">Delivery Address</dt>
                <dd className="mt-1 flex items-start gap-2 text-xs leading-relaxed text-[#CBD5E1]">
                  <MapPin
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#00C6E8]"
                    aria-hidden="true"
                  />
                  <span>
                    {order.customer.address.line1 || 'Standard Dispatch'}
                    <br />
                    {order.customer.address.city}, {order.customer.address.state}{' '}
                    {order.customer.address.postalCode}
                  </span>
                </dd>
              </div>
            </dl>

            {/* Customer Communication Actions */}
            <div className="grid grid-cols-2 gap-2 border-t border-[#1E2D47] pt-3">
              <a
                href={buildPhoneTelHref(order.customer.phone)}
                className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-xs font-semibold text-white hover:border-[#00C6E8]/50"
              >
                <Phone className="h-3.5 w-3.5 text-[#00C6E8]" aria-hidden="true" />
                <span>Call Customer</span>
              </a>

              <a
                href={buildWhatsAppHref(order.customer.phone, order.orderNumber)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-xs font-semibold text-white hover:border-[#00C6E8]/50"
              >
                <MessageCircle
                  className="h-3.5 w-3.5 text-emerald-400"
                  aria-hidden="true"
                />
                <span>WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={() => handleCopy(order.customer.phone, 'phone')}
                className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-xs font-semibold text-[#CBD5E1] hover:text-white"
              >
                {copiedKey === 'phone' ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-[#94A3B8]" aria-hidden="true" />
                )}
                <span>Copy Number</span>
              </button>

              <button
                type="button"
                onClick={() => handleCopy(order.orderNumber, 'order')}
                className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-xs font-semibold text-[#CBD5E1] hover:text-white"
              >
                {copiedKey === 'order' ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-[#94A3B8]" aria-hidden="true" />
                )}
                <span>Copy Order ID</span>
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

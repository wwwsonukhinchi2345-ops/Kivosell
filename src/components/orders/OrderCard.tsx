import {
  Check,
  CheckCircle2,
  Clock,
  Phone,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import type { OrderRecord, OrderStatus } from '../../types/orders';

interface OrderCardProps {
  order: OrderRecord;
  onChangeStatus: (orderId: string, nextStatus: OrderStatus) => void;
}

const ORDER_STATUS_META: Record<
  OrderStatus,
  {
    label: string;
    badgeClass: string;
  }
> = {
  unconfirmed: {
    label: 'Unconfirmed',
    badgeClass: 'border-amber-400/35 bg-amber-500/12 text-amber-300',
  },
  confirmed: {
    label: 'Confirmed',
    badgeClass: 'border-sky-400/35 bg-sky-500/15 text-sky-300',
  },
  accepted: {
    label: 'Accepted',
    badgeClass: 'border-cyan-400/40 bg-cyan-500/15 text-[#00C6E8]',
  },
  completed: {
    label: 'Completed',
    badgeClass: 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300',
  },
  rejected: {
    label: 'Rejected',
    badgeClass: 'border-rose-400/35 bg-rose-500/12 text-rose-300',
  },
};

const PAYMENT_BADGE_CLASS: Record<OrderRecord['paymentStatus'], string> = {
  Paid: 'border-emerald-400/30 bg-emerald-500/10 text-emerald-300',
  Pending: 'border-amber-400/30 bg-amber-500/10 text-amber-300',
  COD: 'border-blue-400/30 bg-blue-500/10 text-sky-300',
  Refunded: 'border-slate-500/35 bg-slate-500/15 text-slate-300',
};

function formatCurrency(amount: number, currency: string): string {
  const symbol = currency === 'INR' ? '₹' : `${currency} `;
  return `${symbol}${amount.toLocaleString('en-IN')}`;
}

export function OrderCard({ order, onChangeStatus }: OrderCardProps) {
  const statusMeta = ORDER_STATUS_META[order.status];
  const canReject =
    order.status === 'unconfirmed' ||
    order.status === 'confirmed' ||
    order.status === 'accepted';

  return (
    <article className="rounded-2xl border border-[#1B2E52] bg-[#0D1729]/95 p-4 shadow-[0_12px_32px_-16px_rgba(2,8,23,0.9)] transition-[border-color] duration-150 hover:border-[#00C6E8]/40 sm:p-5">
      {/* Top Row: Order ID, Date/Time, Status Badge */}
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#162747] pb-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-display text-sm font-bold tracking-wide text-[#00C6E8] tabular-nums">
              #{order.orderNumber}
            </span>
            <span
              className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${PAYMENT_BADGE_CLASS[order.paymentStatus]}`}
            >
              {order.paymentStatus}
            </span>
          </div>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-[#94A3B8]">
            <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{order.displayDateTime}</span>
          </p>
        </div>

        <span
          className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-xs font-semibold ${statusMeta.badgeClass}`}
        >
          {statusMeta.label}
        </span>
      </div>

      {/* Customer Info */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-display text-base font-bold text-white truncate">
            {order.customerName}
          </h3>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs font-medium tabular-nums text-[#CBD5E1]">
            <Phone className="h-3.5 w-3.5 shrink-0 text-[#00C6E8]" aria-hidden="true" />
            <span>{order.customerPhone}</span>
          </p>
        </div>

        <div className="text-right">
          <p className="text-[11px] font-medium uppercase tracking-wider text-[#94A3B8]">
            Total ({order.totalQuantity}{' '}
            {order.totalQuantity === 1 ? 'item' : 'items'})
          </p>
          <p className="font-display text-lg font-bold tabular-nums text-white">
            {formatCurrency(order.totalAmount, order.currency)}
          </p>
        </div>
      </div>

      {/* Ordered Products */}
      <div className="mt-3 rounded-xl border border-[#162747] bg-[#081020]/90 px-3.5 py-2.5">
        <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
          Ordered Products
        </p>
        <ul className="space-y-1">
          {order.items.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-3 text-xs sm:text-[13px]"
            >
              <span className="min-w-0 flex-1 text-[#E2E8F0] truncate">
                {item.name}
              </span>
              <span className="shrink-0 font-semibold tabular-nums text-[#00C6E8]">
                Qty: {item.quantity}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* Status Action Controls */}
      {(order.status === 'unconfirmed' ||
        order.status === 'confirmed' ||
        order.status === 'accepted') && (
        <div className="mt-3.5 flex flex-wrap items-center justify-end gap-2 pt-1">
          {canReject && (
            <button
              type="button"
              onClick={() => onChangeStatus(order.id, 'rejected')}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 text-xs font-semibold text-rose-200 transition-colors hover:bg-rose-500/20 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 whitespace-nowrap"
            >
              <ThumbsDown className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reject</span>
            </button>
          )}

          {order.status === 'unconfirmed' && (
            <button
              type="button"
              onClick={() => onChangeStatus(order.id, 'confirmed')}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-4 text-xs font-bold text-white shadow-[0_8px_20px_-6px_rgba(0,198,232,0.5)] hover:brightness-110 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 whitespace-nowrap"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Confirm Order</span>
            </button>
          )}

          {order.status === 'confirmed' && (
            <button
              type="button"
              onClick={() => onChangeStatus(order.id, 'accepted')}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-4 text-xs font-bold text-white shadow-[0_8px_20px_-6px_rgba(0,198,232,0.5)] hover:brightness-110 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 whitespace-nowrap"
            >
              <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Accept Order</span>
            </button>
          )}

          {order.status === 'accepted' && (
            <button
              type="button"
              onClick={() => onChangeStatus(order.id, 'completed')}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-4 text-xs font-bold text-white shadow-[0_8px_20px_-6px_rgba(0,198,232,0.5)] hover:brightness-110 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 whitespace-nowrap"
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Mark Completed</span>
            </button>
          )}
        </div>
      )}
    </article>
  );
}

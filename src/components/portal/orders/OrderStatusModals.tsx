import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  FileText,
  X,
  XCircle,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import type {
  Order,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from '../../../types/portal';
import {
  PAYMENT_METHOD_LIST,
  PAYMENT_STATUS_LIST,
} from '../../../utils/orderStorage';

/* ============================================================================
 * 1. Order Status Transition Confirmation Modal (Single or Bulk)
 * ============================================================================ */

interface OrderTransitionConfirmModalProps {
  targetStatus: OrderStatus | null;
  orders: Order[];
  onClose: () => void;
  onConfirm: (rejectionReason?: string) => void;
}

export function OrderTransitionConfirmModal({
  targetStatus,
  orders,
  onClose,
  onConfirm,
}: OrderTransitionConfirmModalProps) {
  const [rejectionReason, setRejectionReason] = useState('');

  useEffect(() => {
    if (!targetStatus || orders.length === 0) return;
    setRejectionReason('');
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [targetStatus, orders.length, onClose]);

  if (!targetStatus || orders.length === 0) return null;

  const isReject = targetStatus === 'Rejected';
  const isBulk = orders.length > 1;

  const actionMeta: Record<
    OrderStatus,
    { title: string; buttonLabel: string; description: string }
  > = {
    Unconfirmed: {
      title: 'Mark Unconfirmed',
      buttonLabel: 'Mark Unconfirmed',
      description: 'Return order back to pending review.',
    },
    Confirmed: {
      title: isBulk
        ? `Confirm ${orders.length} Selected Orders`
        : `Confirm Order #${orders[0].orderNumber}`,
      buttonLabel: isBulk ? `Confirm ${orders.length} Orders` : 'Confirm Order',
      description:
        'Confirm stock availability and move orders to the Confirmed pipeline. Payment status will not be altered automatically.',
    },
    Accepted: {
      title: isBulk
        ? `Accept ${orders.length} Selected Orders`
        : `Accept Order #${orders[0].orderNumber}`,
      buttonLabel: isBulk ? `Accept ${orders.length} Orders` : 'Accept Order',
      description:
        'Move orders into active processing and warehouse fulfilment.',
    },
    Completed: {
      title: isBulk
        ? `Complete ${orders.length} Selected Orders`
        : `Complete Order #${orders[0].orderNumber}`,
      buttonLabel: 'Mark as Completed',
      description:
        'Mark delivery and order fulfilment as completed. Remember to update payment status separately if settlement is still pending.',
    },
    Rejected: {
      title: isBulk
        ? `Reject ${orders.length} Orders`
        : `Reject Order #${orders[0].orderNumber}`,
      buttonLabel: 'Reject Order',
      description:
        'Rejecting moves orders to the Rejected archive. Optionally provide a reason for your records.',
    },
  };

  const meta = actionMeta[targetStatus];

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onConfirm(isReject ? rejectionReason.trim() : undefined);
  };

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="order-transition-title"
      className="fixed inset-0 z-[75] flex items-end justify-center bg-[#020612]/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-3xl border border-[#1E2D47] bg-[#0D1729] p-6 shadow-2xl sm:rounded-3xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                isReject
                  ? 'border-rose-500/40 bg-rose-950/50 text-rose-400'
                  : 'border-[#00C6E8]/40 bg-[#101C32] text-[#00C6E8]'
              }`}
            >
              {isReject ? (
                <XCircle className="h-5 w-5" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              )}
            </span>
            <h2
              id="order-transition-title"
              className="font-display text-lg font-bold text-white"
            >
              {meta.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close confirmation dialog"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#94A3B8] hover:bg-[#101C32] hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-3 text-xs sm:text-sm leading-relaxed text-[#94A3B8]">
          {meta.description}
        </p>

        {isReject && (
          <div className="mt-4">
            <label
              htmlFor="order-rejection-reason"
              className="block text-xs font-semibold text-[#CBD5E1]"
            >
              Rejection Reason (Optional)
            </label>
            <textarea
              id="order-rejection-reason"
              rows={3}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="e.g. Requested quantity unavailable, delivery zone not covered, buyer cancelled..."
              className="mt-1.5 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] p-3 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
            />
          </div>
        )}

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[42px] items-center rounded-xl border border-[#1E2D47] bg-[#101C32] px-4 text-xs sm:text-sm font-semibold text-[#CBD5E1] hover:text-white"
          >
            Cancel
          </button>
          <button
            type="submit"
            className={`inline-flex min-h-[42px] items-center rounded-xl px-5 text-xs sm:text-sm font-semibold text-white ${
              isReject
                ? 'bg-rose-600 hover:bg-rose-500'
                : 'bg-gradient-to-r from-[#1261FF] to-[#00C6E8] hover:brightness-110'
            }`}
          >
            {meta.buttonLabel}
          </button>
        </div>
      </form>
    </div>
  );
}

/* ============================================================================
 * 2. Update Payment Status & Method Modal (Demo Tracking Only)
 * ============================================================================ */

interface UpdatePaymentModalProps {
  order: Order | null;
  onClose: () => void;
  onSavePayment: (
    orderId: string,
    paymentStatus: PaymentStatus,
    paymentMethod: PaymentMethod
  ) => void;
}

export function UpdatePaymentModal({
  order,
  onClose,
  onSavePayment,
}: UpdatePaymentModalProps) {
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('Pending');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');

  useEffect(() => {
    if (!order) return;
    setPaymentStatus(order.paymentStatus);
    setPaymentMethod(order.paymentMethod);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [order, onClose]);

  if (!order) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSavePayment(order.id, paymentStatus, paymentMethod);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="update-payment-title"
      className="fixed inset-0 z-[75] flex items-end justify-center bg-[#020612]/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-3xl border border-[#1E2D47] bg-[#0D1729] p-6 shadow-2xl sm:rounded-3xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#1E2D47] pb-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <CreditCard className="h-5 w-5 shrink-0 text-[#00C6E8]" aria-hidden="true" />
            <div className="min-w-0">
              <h2
                id="update-payment-title"
                className="font-display text-base sm:text-lg font-bold text-white"
              >
                Update Payment Status
              </h2>
              <p className="text-xs text-[#94A3B8]">
                Order #{order.orderNumber} · {order.customer.name}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#94A3B8] hover:bg-[#101C32] hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="payment-status-select"
              className="block text-xs font-semibold text-[#CBD5E1]"
            >
              Payment Status
            </label>
            <select
              id="payment-status-select"
              value={paymentStatus}
              onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
              className="mt-1.5 h-11 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
            >
              {PAYMENT_STATUS_LIST.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="payment-method-select"
              className="block text-xs font-semibold text-[#CBD5E1]"
            >
              Payment Method
            </label>
            <select
              id="payment-method-select"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              className="mt-1.5 h-11 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
            >
              {PAYMENT_METHOD_LIST.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-start gap-2 rounded-xl border border-[#1E2D47] bg-[#050B18] p-3 text-[11px] text-[#94A3B8]">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#00C6E8]" aria-hidden="true" />
            <span>
              Demo payment tracker updates order records and activity timeline locally without triggering any live payment gateway.
            </span>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[42px] items-center rounded-xl border border-[#1E2D47] bg-[#101C32] px-4 text-xs sm:text-sm font-semibold text-[#CBD5E1] hover:text-white"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="inline-flex min-h-[42px] items-center rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-5 text-xs sm:text-sm font-semibold text-white hover:brightness-110"
          >
            Save Payment Update
          </button>
        </div>
      </form>
    </div>
  );
}

/* ============================================================================
 * 3. Add / Update Merchant Note Modal
 * ============================================================================ */

interface MerchantNoteModalProps {
  order: Order | null;
  onClose: () => void;
  onSaveNote: (orderId: string, note: string) => void;
}

export function MerchantNoteModal({
  order,
  onClose,
  onSaveNote,
}: MerchantNoteModalProps) {
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!order) return;
    setNote(order.merchantNotes);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [order, onClose]);

  if (!order) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSaveNote(order.id, note);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="merchant-note-title"
      className="fixed inset-0 z-[75] flex items-end justify-center bg-[#020612]/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-3xl border border-[#1E2D47] bg-[#0D1729] p-6 shadow-2xl sm:rounded-3xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#1E2D47] pb-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileText className="h-5 w-5 shrink-0 text-[#00C6E8]" aria-hidden="true" />
            <div className="min-w-0">
              <h2
                id="merchant-note-title"
                className="font-display text-base sm:text-lg font-bold text-white"
              >
                Merchant Internal Note
              </h2>
              <p className="text-xs text-[#94A3B8]">
                Order #{order.orderNumber} · {order.customer.name}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#94A3B8] hover:bg-[#101C32] hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4">
          <label
            htmlFor="merchant-note-textarea"
            className="block text-xs font-semibold text-[#CBD5E1]"
          >
            Internal Fulfilment / Dispatch Note
          </label>
          <textarea
            id="merchant-note-textarea"
            rows={4}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Record transport bilty number, packing instructions, or dispatch reminders..."
            className="mt-1.5 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] p-3 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
          />
        </div>

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[42px] items-center rounded-xl border border-[#1E2D47] bg-[#101C32] px-4 text-xs sm:text-sm font-semibold text-[#CBD5E1] hover:text-white"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="inline-flex min-h-[42px] items-center rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-5 text-xs sm:text-sm font-semibold text-white hover:brightness-110"
          >
            Save Note
          </button>
        </div>
      </form>
    </div>
  );
}

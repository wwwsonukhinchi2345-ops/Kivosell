import {
  Ban,
  CheckCircle2,
  Clock,
  RotateCcw,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import type {
  PaymentDateFilterId,
  PaymentLinkStatus,
  PaymentTransaction,
  PaymentTransactionStatus,
} from '../../types/payments';

export function formatMoney(amount: number, currency = 'INR'): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currency || 'INR',
      minimumFractionDigits: safeAmount % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(safeAmount);
  } catch {
    return `${currency || 'INR'} ${safeAmount.toFixed(2)}`;
  }
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function resolveDateRangeBounds(
  filter: PaymentDateFilterId,
  customStart: string,
  customEnd: string
): { startDate?: string; endDate?: string } {
  const now = new Date();

  if (filter === 'all') {
    return {};
  }

  if (filter === 'today') {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    return { startDate: start.toISOString(), endDate: end.toISOString() };
  }

  if (filter === 'week') {
    const start = new Date(now);
    start.setDate(now.getDate() - 6);
    start.setHours(0, 0, 0, 0);
    const end = new Date(now);
    end.setHours(23, 59, 59, 999);
    return { startDate: start.toISOString(), endDate: end.toISOString() };
  }

  if (filter === 'month') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    const end = new Date(now);
    end.setHours(23, 59, 59, 999);
    return { startDate: start.toISOString(), endDate: end.toISOString() };
  }

  // custom
  let startDate: string | undefined;
  let endDate: string | undefined;

  if (customStart) {
    const s = new Date(`${customStart}T00:00:00.000`);
    if (!Number.isNaN(s.getTime())) startDate = s.toISOString();
  }
  if (customEnd) {
    const e = new Date(`${customEnd}T23:59:59.999`);
    if (!Number.isNaN(e.getTime())) endDate = e.toISOString();
  }

  return { startDate, endDate };
}

function sanitizeCsvCell(value: unknown): string {
  const raw = String(value ?? '');
  const trimmedStart = raw.replace(/^[\s\uFEFF\xA0]+/, '');
  const formulaSafe = /^[=+\-@\t\r]/.test(trimmedStart) ? `'${raw}` : raw;
  return `"${formulaSafe.replace(/"/g, '""')}"`;
}

export function exportTransactionsCsv(
  transactions: PaymentTransaction[],
  businessName: string
): void {
  const headers = [
    'Transaction ID',
    'Order ID',
    'Customer Name',
    'Customer Phone',
    'Customer Email',
    'Product Name',
    'Amount',
    'Refunded Amount',
    'Currency',
    'Payment Method',
    'Payment Gateway',
    'Gateway Reference ID',
    'Status',
    'Date & Time',
  ];

  const rows = transactions.map((tx) =>
    [
      tx.transactionRef,
      tx.orderId || '—',
      tx.customerName || 'Walk-in Customer',
      tx.customerPhone || '—',
      tx.customerEmail || '—',
      tx.productName,
      tx.amount.toFixed(2),
      tx.refundedAmount.toFixed(2),
      tx.currency,
      tx.paymentMethod,
      tx.paymentGateway,
      tx.gatewayReferenceId || '—',
      tx.status,
      formatDateTime(tx.paidAt || tx.createdAt),
    ]
      .map(sanitizeCsvCell)
      .join(',')
  );

  const csvContent = [headers.map(sanitizeCsvCell).join(','), ...rows].join(
    '\r\n'
  );
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const slug =
    (businessName || 'kivosell')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'kivosell';

  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${slug}-payments-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const TX_STATUS_STYLE: Record<
  PaymentTransactionStatus,
  { textClass: string; icon: LucideIcon }
> = {
  Successful: { textClass: 'text-emerald-400', icon: CheckCircle2 },
  Pending: { textClass: 'text-amber-400', icon: Clock },
  Failed: { textClass: 'text-rose-400', icon: XCircle },
  Refunded: { textClass: 'text-sky-400', icon: RotateCcw },
};

export const LINK_STATUS_STYLE: Record<
  PaymentLinkStatus,
  { textClass: string; icon: LucideIcon }
> = {
  Active: { textClass: 'text-[#00C6E8]', icon: Clock },
  Paid: { textClass: 'text-emerald-400', icon: CheckCircle2 },
  Expired: { textClass: 'text-amber-400', icon: XCircle },
  Cancelled: { textClass: 'text-rose-400', icon: Ban },
};

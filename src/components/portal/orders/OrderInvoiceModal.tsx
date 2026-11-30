import { Download, Printer, X } from 'lucide-react';
import { useEffect } from 'react';
import type { Order } from '../../../types/portal';
import { formatOrderDateTime } from '../../../utils/orderStorage';
import { formatMoney } from '../../payments/paymentUtils';

interface OrderInvoiceModalProps {
  orders: Order[];
  businessName: string;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function downloadPrintableInvoiceHtml(orders: Order[], businessName: string) {
  const safeBiz = escapeHtml(businessName);
  const bodyBlocks = orders
    .map((order) => {
      const itemsHtml = order.items
        .map(
          (item) => `
          <tr>
            <td>${escapeHtml(item.name)}${item.variantName ? ` (${escapeHtml(item.variantName)})` : ''}${item.sku ? `<br/><small>SKU: ${escapeHtml(item.sku)}</small>` : ''}</td>
            <td style="text-align:right">${item.quantity}</td>
            <td style="text-align:right">₹${item.unitPrice.toLocaleString('en-IN')}</td>
            <td style="text-align:right">₹${item.totalPrice.toLocaleString('en-IN')}</td>
          </tr>`
        )
        .join('');

      return `
      <section style="page-break-after: always; border: 1px solid #cbd5e1; padding: 24px; border-radius: 10px; margin-bottom: 24px;">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:1px solid #e2e8f0;padding-bottom:16px;">
          <div>
            <h1 style="margin:0;font-size:20px;">${safeBiz}</h1>
            <p style="margin:4px 0 0;color:#475569;font-size:13px;">Wholesale Tax / Order Invoice</p>
          </div>
          <div style="text-align:right;font-size:13px;">
            <strong>Invoice #${escapeHtml(order.orderNumber)}</strong><br/>
            <span>Date: ${escapeHtml(formatOrderDateTime(order.orderDate))}</span><br/>
            <span>Status: ${escapeHtml(order.orderStatus)} · Payment: ${escapeHtml(order.paymentStatus)}</span>
          </div>
        </div>
        <div style="margin:16px 0;font-size:13px;">
          <strong>Bill / Ship To:</strong><br/>
          ${escapeHtml(order.customer.name)}${order.customer.businessName ? ` (${escapeHtml(order.customer.businessName)})` : ''}<br/>
          ${escapeHtml(order.customer.address.line1)}, ${escapeHtml(order.customer.address.city)}, ${escapeHtml(order.customer.address.state)} ${escapeHtml(order.customer.address.postalCode)}<br/>
          Phone: ${escapeHtml(order.customer.phone)}
        </div>
        <table style="width:100%;border-collapse:collapse;font-size:13px;margin-top:12px;">
          <thead>
            <tr style="border-bottom:2px solid #cbd5e1;text-align:left;">
              <th style="padding:8px 4px;">Item</th>
              <th style="padding:8px 4px;text-align:right;">Qty</th>
              <th style="padding:8px 4px;text-align:right;">Unit Price</th>
              <th style="padding:8px 4px;text-align:right;">Total</th>
            </tr>
          </thead>
          <tbody>${itemsHtml}</tbody>
        </table>
        <div style="margin-top:16px;text-align:right;font-size:13px;line-height:1.7;">
          <div>Subtotal: ₹${order.subtotal.toLocaleString('en-IN')}</div>
          <div>Discount: -₹${order.discount.toLocaleString('en-IN')}</div>
          <div>Tax: ₹${order.tax.toLocaleString('en-IN')}</div>
          <div>Shipping: ₹${order.shippingCost.toLocaleString('en-IN')}</div>
          <div style="font-size:16px;font-weight:700;margin-top:6px;">Grand Total: ₹${order.grandTotal.toLocaleString('en-IN')}</div>
        </div>
      </section>`;
    })
    .join('');

  const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"/><title>KivoSell Invoices</title></head>
<body style="font-family:system-ui,-apple-system,sans-serif;color:#0f172a;padding:24px;">
${bodyBlocks}
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download =
    orders.length === 1
      ? `kivosell-invoice-${orders[0].orderNumber}.html`
      : `kivosell-invoices-${orders.length}-orders.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function OrderInvoiceModal({
  orders,
  businessName,
  onClose,
  onNotify,
}: OrderInvoiceModalProps) {
  useEffect(() => {
    if (orders.length === 0) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [orders.length, onClose]);

  if (orders.length === 0) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-invoice-title"
      className="fixed inset-0 z-[80] flex items-end justify-center bg-[#020612]/85 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl border border-[#1E2D47] bg-[#0D1729] shadow-2xl sm:rounded-3xl"
      >
        {/* Toolbar Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E2D47] bg-[#091224] px-5 py-4">
          <div>
            <h2
              id="order-invoice-title"
              className="font-display text-base sm:text-lg font-bold text-white"
            >
              {orders.length === 1
                ? `Invoice #${orders[0].orderNumber}`
                : `Bulk Print Invoices (${orders.length} Orders)`}
            </h2>
            <p className="text-xs text-[#94A3B8]">
              Print-ready invoice preview with order snapshots and totals.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                downloadPrintableInvoiceHtml(orders, businessName);
                onNotify(
                  orders.length === 1
                    ? `Downloaded invoice for #${orders[0].orderNumber}.`
                    : `Downloaded ${orders.length} invoices.`
                );
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#1E2D47] bg-[#101C32] px-3.5 text-xs font-semibold text-white hover:border-[#00C6E8]/50"
            >
              <Download className="h-3.5 w-3.5 text-[#00C6E8]" aria-hidden="true" />
              <span>Download Invoice</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-4 text-xs font-semibold text-white hover:brightness-110"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Print / PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice preview"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#94A3B8] hover:bg-[#101C32] hover:text-white"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Printable Invoice Sheets */}
        <div className="flex-1 overflow-y-auto bg-[#050B18] p-4 sm:p-6 space-y-6">
          {orders.map((order) => (
            <article
              key={order.id}
              className="rounded-2xl border border-[#1E2D47] bg-white p-5 sm:p-7 text-slate-900 shadow-lg"
            >
              <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h3 className="font-display text-lg sm:text-xl font-bold text-slate-950">
                    {businessName}
                  </h3>
                  <p className="text-xs font-medium text-slate-600">
                    KivoSell Merchant Wholesale Order Invoice
                  </p>
                </div>
                <div className="sm:text-right text-xs tabular-nums text-slate-700 space-y-0.5">
                  <p className="font-mono text-sm font-bold text-slate-950">
                    Order #{order.orderNumber}
                  </p>
                  <p>{formatOrderDateTime(order.orderDate)}</p>
                  <p className="font-semibold">
                    Status: {order.orderStatus} · Payment: {order.paymentStatus} (
                    {order.paymentMethod})
                  </p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
                <div>
                  <p className="font-bold uppercase tracking-wide text-slate-500">
                    Customer Details
                  </p>
                  <p className="mt-1 text-sm font-bold text-slate-900">
                    {order.customer.name}
                  </p>
                  {order.customer.businessName && (
                    <p className="font-medium text-slate-700">
                      {order.customer.businessName}
                    </p>
                  )}
                  <p className="text-slate-600">{order.customer.phone}</p>
                  {order.customer.email && (
                    <p className="text-slate-600">{order.customer.email}</p>
                  )}
                </div>

                <div>
                  <p className="font-bold uppercase tracking-wide text-slate-500">
                    Delivery Address
                  </p>
                  <p className="mt-1 leading-relaxed text-slate-700">
                    {order.customer.address.line1 || 'Standard Dispatch'}
                    <br />
                    {order.customer.address.city}, {order.customer.address.state}{' '}
                    {order.customer.address.postalCode}
                  </p>
                </div>
              </div>

              <div className="mt-5 overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b-2 border-slate-200 text-xs font-bold text-slate-600">
                      <th className="py-2 pr-3">Product</th>
                      <th className="py-2 pr-3">SKU</th>
                      <th className="py-2 pr-3 text-right">Qty</th>
                      <th className="py-2 pr-3 text-right">Unit Price</th>
                      <th className="py-2 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 tabular-nums">
                    {order.items.map((item) => (
                      <tr key={item.id}>
                        <td className="py-2.5 pr-3">
                          <p className="font-semibold text-slate-900">
                            {item.name}
                          </p>
                          {item.variantName && (
                            <p className="text-xs text-slate-500">
                              Variant: {item.variantName}
                            </p>
                          )}
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-xs text-slate-600">
                          {item.sku || '—'}
                        </td>
                        <td className="py-2.5 pr-3 text-right font-semibold">
                          {item.quantity}
                        </td>
                        <td className="py-2.5 pr-3 text-right">
                          {formatMoney(item.unitPrice, 'INR')}
                        </td>
                        <td className="py-2.5 text-right font-bold text-slate-900">
                          {formatMoney(item.totalPrice, 'INR')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-5 flex flex-col items-end border-t border-slate-200 pt-4 text-xs sm:text-sm tabular-nums space-y-1">
                <div className="flex w-full max-w-xs justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span>{formatMoney(order.subtotal, 'INR')}</span>
                </div>
                <div className="flex w-full max-w-xs justify-between text-slate-600">
                  <span>Discount</span>
                  <span>-{formatMoney(order.discount, 'INR')}</span>
                </div>
                <div className="flex w-full max-w-xs justify-between text-slate-600">
                  <span>Tax</span>
                  <span>{formatMoney(order.tax, 'INR')}</span>
                </div>
                <div className="flex w-full max-w-xs justify-between text-slate-600">
                  <span>Shipping Cost</span>
                  <span>{formatMoney(order.shippingCost, 'INR')}</span>
                </div>
                <div className="flex w-full max-w-xs justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-950">
                  <span>Grand Total</span>
                  <span>{formatMoney(order.grandTotal, 'INR')}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}

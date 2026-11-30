import {
  Check,
  Copy,
  ExternalLink,
  Link2,
  Package,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { createPaymentLink } from '../../services/paymentsClient';
import type { CatalogueItem } from '../../types/dashboard';
import type { PaymentLink, ProductLinkPrefill } from '../../types/payments';
import { WhatsAppLogo } from '../brand/AuthProviderLogos';
import { formatMoney } from './paymentUtils';

interface SelectableProductOption extends ProductLinkPrefill {
  catalogueName: string;
}

interface CreatePaymentLinkModalProps {
  isOpen: boolean;
  businessId: string;
  catalogues: CatalogueItem[];
  prefillProduct?: ProductLinkPrefill | null;
  currency?: string;
  onClose: () => void;
  onCreated: (link: PaymentLink) => void;
  onViewLinks?: (link: PaymentLink) => void;
}

export function CreatePaymentLinkModal({
  isOpen,
  businessId,
  catalogues,
  prefillProduct = null,
  currency = 'INR',
  onClose,
  onCreated,
  onViewLinks,
}: CreatePaymentLinkModalProps) {
  const productOptions = useMemo<SelectableProductOption[]>(() => {
    const list: SelectableProductOption[] = [];
    for (const cat of catalogues) {
      for (const product of cat.products ?? []) {
        list.push({
          catalogueId: cat.id,
          catalogueName: cat.name || 'Untitled Catalogue',
          productId: product.id,
          productName: product.name,
          productImage: product.image,
          unitPrice: product.price,
        });
      }
    }
    if (
      prefillProduct &&
      !list.some(
        (p) =>
          p.productId === prefillProduct.productId &&
          p.catalogueId === prefillProduct.catalogueId
      )
    ) {
      list.unshift({
        ...prefillProduct,
        catalogueName: 'Selected Catalogue',
      });
    }
    return list;
  }, [catalogues, prefillProduct]);

  const [method, setMethod] = useState<'product' | 'custom'>('custom');
  const [selectedProductKey, setSelectedProductKey] = useState<string>('');
  const [quantity, setQuantity] = useState<string>('1');
  const [customTitle, setCustomTitle] = useState<string>('');
  const [customAmount, setCustomAmount] = useState<string>('');
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [customerEmail, setCustomerEmail] = useState<string>('');
  const [expiryDate, setExpiryDate] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdLink, setCreatedLink] = useState<PaymentLink | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setCreatedLink(null);
    setCopied(false);
    setQuantity('1');
    setCustomTitle('');
    setCustomAmount('');
    setCustomerName('');
    setCustomerPhone('');
    setCustomerEmail('');
    setExpiryDate('');

    if (prefillProduct) {
      setMethod('product');
      setSelectedProductKey(
        `${prefillProduct.catalogueId}::${prefillProduct.productId}`
      );
    } else if (productOptions.length > 0) {
      setMethod('product');
      setSelectedProductKey(
        `${productOptions[0].catalogueId}::${productOptions[0].productId}`
      );
    } else {
      setMethod('custom');
      setSelectedProductKey('');
    }
  }, [isOpen, prefillProduct, productOptions]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const selectedProduct = useMemo(() => {
    if (!selectedProductKey) return null;
    return (
      productOptions.find(
        (item) => `${item.catalogueId}::${item.productId}` === selectedProductKey
      ) ?? null
    );
  }, [productOptions, selectedProductKey]);

  const parsedQty = Math.max(1, Math.floor(Number(quantity) || 1));
  const productTotal = selectedProduct
    ? Math.round(selectedProduct.unitPrice * parsedQty * 100) / 100
    : 0;

  if (!isOpen) return null;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    if (method === 'product') {
      if (!selectedProduct) {
        setError('Please select a product or switch to Custom Payment Link.');
        return;
      }
      if (productTotal <= 0) {
        setError('Product total amount must be greater than zero.');
        return;
      }
    } else {
      if (!customTitle.trim()) {
        setError('Please enter a payment description.');
        return;
      }
      const amt = Number(customAmount);
      if (!Number.isFinite(amt) || amt <= 0) {
        setError('Please enter a valid custom amount greater than zero.');
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const expiresAtIso = expiryDate
        ? new Date(`${expiryDate}T23:59:59`).toISOString()
        : null;

      const link = await createPaymentLink(businessId, {
        creationMethod: method,
        title:
          method === 'product' && selectedProduct
            ? selectedProduct.productName
            : customTitle.trim(),
        description:
          method === 'product' && selectedProduct
            ? `${selectedProduct.productName} × ${parsedQty}`
            : customTitle.trim(),
        amount: method === 'product' ? productTotal : Number(customAmount),
        currency,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerEmail: customerEmail.trim(),
        expiresAt: expiresAtIso,
        item:
          method === 'product' && selectedProduct
            ? {
                catalogueId: selectedProduct.catalogueId,
                productId: selectedProduct.productId,
                productName: selectedProduct.productName,
                productImage: selectedProduct.productImage ?? '',
                unitPrice: selectedProduct.unitPrice,
                quantity: parsedQty,
              }
            : undefined,
      });

      setCreatedLink(link);
      onCreated(link);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to create payment link.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopy = (url: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url).catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  };

  const handleNativeShare = (link: PaymentLink) => {
    const text = `Please complete your payment of ${formatMoney(
      link.amount,
      link.currency
    )} for ${link.title}: ${link.paymentUrl}`;
    if (navigator.share) {
      navigator
        .share({
          title: `Payment Link — ${link.title}`,
          text,
          url: link.paymentUrl,
        })
        .catch(() => handleCopy(link.paymentUrl));
      return;
    }
    handleCopy(link.paymentUrl);
  };

  const whatsappHref = createdLink
    ? `https://wa.me/?text=${encodeURIComponent(
        `Hi${createdLink.customerName ? ` ${createdLink.customerName}` : ''}, please complete your payment of ${formatMoney(
          createdLink.amount,
          createdLink.currency
        )} for ${createdLink.title}: ${createdLink.paymentUrl}`
      )}`
    : '#';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-payment-link-title"
      className="fixed inset-0 z-[70] flex items-end justify-center bg-[#020612]/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-[#1B2E52] bg-[#0D1729] shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#152544] px-5 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#1261FF]/25 to-[#00C6E8]/20 text-[#00C6E8]">
              <Link2 className="h-4 w-4" aria-hidden="true" />
            </span>
            <h2
              id="create-payment-link-title"
              className="font-display text-lg font-bold text-white truncate"
            >
              {createdLink ? 'Payment Link Ready' : 'Create Payment Link'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#94A3B8] transition-colors hover:bg-[#142340] hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        {createdLink ? (
          <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
            <div className="rounded-2xl border border-emerald-500/35 bg-emerald-950/25 p-4 text-center">
              <p className="text-xs font-semibold text-emerald-300">
                Payment link generated and saved
              </p>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums text-white">
                {formatMoney(createdLink.amount, createdLink.currency)}
              </p>
              <p className="mt-0.5 text-sm font-medium text-[#CBD5E1] truncate">
                {createdLink.title}
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#94A3B8]">
                Shareable Payment URL
              </label>
              <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-[#1B2E52] bg-[#081020] p-2.5">
                <input
                  type="text"
                  readOnly
                  value={createdLink.paymentUrl}
                  aria-label="Generated payment URL"
                  className="min-w-0 flex-1 bg-transparent px-1.5 text-xs sm:text-sm font-mono text-[#00C6E8] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleCopy(createdLink.paymentUrl)}
                  className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg bg-[#1261FF]/20 px-3 text-xs font-semibold text-[#00C6E8] hover:bg-[#1261FF]/30"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copy Link</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-[#16A34A]/40 bg-[#16A34A]/15 px-4 text-sm font-semibold text-[#22C55E] transition-colors hover:bg-[#16A34A]/25 hover:text-white"
              >
                <WhatsAppLogo className="h-4 w-4" innerFill="#0D1729" />
                <span>WhatsApp Share</span>
              </a>

              <button
                type="button"
                onClick={() => handleNativeShare(createdLink)}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-[#1B2E52] bg-[#081020] px-4 text-sm font-semibold text-white transition-colors hover:border-[#00C6E8]/50 hover:text-[#00C6E8]"
              >
                <Share2 className="h-4 w-4 text-[#00C6E8]" aria-hidden="true" />
                <span>Native Share</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#152544] pt-4">
              {onViewLinks && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onViewLinks(createdLink);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#1B2E52] bg-[#081020] px-4 text-sm font-semibold text-[#00C6E8] hover:border-[#00C6E8]/50"
                >
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  <span>View in Payment Links</span>
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-6 text-sm font-semibold text-white hover:brightness-110"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="flex flex-1 flex-col overflow-hidden"
          >
            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 sm:px-6">
              {/* Method Switcher */}
              <div
                role="tablist"
                aria-label="Payment link creation method"
                className="grid grid-cols-2 gap-1.5 rounded-xl border border-[#1B2E52] bg-[#081020] p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={method === 'product'}
                  onClick={() => {
                    setMethod('product');
                    setError(null);
                  }}
                  className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-3 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                    method === 'product'
                      ? 'bg-gradient-to-r from-[#1261FF] to-[#00C6E8] text-white'
                      : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  <Package className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>From Product</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={method === 'custom'}
                  onClick={() => {
                    setMethod('custom');
                    setError(null);
                  }}
                  className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-3 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                    method === 'custom'
                      ? 'bg-gradient-to-r from-[#1261FF] to-[#00C6E8] text-white'
                      : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Custom Link</span>
                </button>
              </div>

              {method === 'product' ? (
                productOptions.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#1E355E] bg-[#081020]/70 p-5 text-center">
                    <Package
                      className="mx-auto h-7 w-7 text-[#00C6E8]"
                      aria-hidden="true"
                    />
                    <p className="mt-2.5 text-sm font-semibold text-white">
                      No catalogue products found yet
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
                      Add products inside any catalogue in your Dashboard, or
                      create a Custom Payment Link instead.
                    </p>
                    <button
                      type="button"
                      onClick={() => setMethod('custom')}
                      className="mt-3 inline-flex min-h-[40px] items-center justify-center rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-4 text-xs font-semibold text-white"
                    >
                      Use Custom Payment Link
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    <div>
                      <label
                        htmlFor="pl-product-select"
                        className="block text-xs font-semibold text-[#94A3B8]"
                      >
                        Selected Product
                      </label>
                      <select
                        id="pl-product-select"
                        value={selectedProductKey}
                        onChange={(e) => setSelectedProductKey(e.target.value)}
                        className="mt-1.5 h-11 w-full rounded-xl border border-[#1B2E52] bg-[#081020] px-3.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                      >
                        {productOptions.map((opt) => (
                          <option
                            key={`${opt.catalogueId}::${opt.productId}`}
                            value={`${opt.catalogueId}::${opt.productId}`}
                          >
                            {opt.productName} ({opt.catalogueName}) —{' '}
                            {formatMoney(opt.unitPrice, currency)}
                          </option>
                        ))}
                      </select>
                    </div>

                    {selectedProduct && (
                      <div className="flex items-center gap-3 rounded-2xl border border-[#1B2E52] bg-[#081020]/90 p-3">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#1E355E] bg-[#0D1729]">
                          {selectedProduct.productImage ? (
                            <img
                              src={selectedProduct.productImage}
                              alt={selectedProduct.productName}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <Package
                              className="h-6 w-6 text-[#00C6E8]"
                              aria-hidden="true"
                            />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-white">
                            {selectedProduct.productName}
                          </p>
                          <p className="mt-0.5 text-xs tabular-nums text-[#94A3B8]">
                            Unit Price:{' '}
                            <span className="font-semibold text-white">
                              {formatMoney(selectedProduct.unitPrice, currency)}
                            </span>
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="pl-quantity"
                          className="block text-xs font-semibold text-[#94A3B8]"
                        >
                          Quantity
                        </label>
                        <input
                          id="pl-quantity"
                          type="number"
                          min={1}
                          step={1}
                          value={quantity}
                          onChange={(e) => setQuantity(e.target.value)}
                          className="mt-1.5 h-11 w-full rounded-xl border border-[#1B2E52] bg-[#081020] px-3.5 text-sm tabular-nums text-white focus:border-[#00C6E8] focus:outline-none"
                        />
                      </div>
                      <div>
                        <span className="block text-xs font-semibold text-[#94A3B8]">
                          Total Amount
                        </span>
                        <div className="mt-1.5 flex h-11 items-center rounded-xl border border-[#1B2E52] bg-[#081020]/60 px-3.5 text-sm font-bold tabular-nums text-[#00C6E8]">
                          {formatMoney(productTotal, currency)}
                        </div>
                      </div>
                    </div>
                  </div>
                )
              ) : (
                <div className="space-y-3.5">
                  <div>
                    <label
                      htmlFor="pl-custom-description"
                      className="block text-xs font-semibold text-[#94A3B8]"
                    >
                      Payment Description
                    </label>
                    <input
                      id="pl-custom-description"
                      type="text"
                      value={customTitle}
                      onChange={(e) => setCustomTitle(e.target.value)}
                      placeholder="e.g. Wholesale Order Advance, Invoice #104"
                      maxLength={120}
                      className="mt-1.5 h-11 w-full rounded-xl border border-[#1B2E52] bg-[#081020] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="pl-custom-amount"
                      className="block text-xs font-semibold text-[#94A3B8]"
                    >
                      Custom Amount ({currency})
                    </label>
                    <input
                      id="pl-custom-amount"
                      type="number"
                      min="1"
                      step="0.01"
                      value={customAmount}
                      onChange={(e) => setCustomAmount(e.target.value)}
                      placeholder="0.00"
                      className="mt-1.5 h-11 w-full rounded-xl border border-[#1B2E52] bg-[#081020] px-3.5 text-sm tabular-nums text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {/* Optional Customer & Expiry Fields */}
              <div className="space-y-3 border-t border-[#152544] pt-4">
                <p className="text-xs font-semibold text-[#94A3B8]">
                  Customer Details &amp; Expiry (Optional)
                </p>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="pl-customer-name"
                      className="block text-xs text-[#94A3B8]"
                    >
                      Customer Name
                    </label>
                    <input
                      id="pl-customer-name"
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Optional"
                      className="mt-1 h-11 w-full rounded-xl border border-[#1B2E52] bg-[#081020] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="pl-customer-phone"
                      className="block text-xs text-[#94A3B8]"
                    >
                      Customer Phone
                    </label>
                    <input
                      id="pl-customer-phone"
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="+91 98..."
                      className="mt-1 h-11 w-full rounded-xl border border-[#1B2E52] bg-[#081020] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="pl-customer-email"
                      className="block text-xs text-[#94A3B8]"
                    >
                      Customer Email
                    </label>
                    <input
                      id="pl-customer-email"
                      type="email"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="customer@example.com"
                      className="mt-1 h-11 w-full rounded-xl border border-[#1B2E52] bg-[#081020] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="pl-expiry-date"
                      className="block text-xs text-[#94A3B8]"
                    >
                      Link Expiry Date
                    </label>
                    <input
                      id="pl-expiry-date"
                      type="date"
                      min={new Date().toISOString().slice(0, 10)}
                      value={expiryDate}
                      onChange={(e) => setExpiryDate(e.target.value)}
                      className="mt-1 h-11 w-full rounded-xl border border-[#1B2E52] bg-[#081020] px-3.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-xl border border-rose-500/40 bg-rose-950/40 px-3.5 py-2.5 text-xs font-medium text-rose-200"
                >
                  {error}
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-[#152544] bg-[#081020]/90 px-5 py-4 sm:px-6">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#1B2E52] bg-[#0D1729] px-5 text-sm font-semibold text-[#CBD5E1] hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting || (method === 'product' && !selectedProduct)}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-6 text-sm font-semibold text-white shadow-[0_8px_22px_-6px_rgba(0,198,232,0.55)] transition-[filter,transform] hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSubmitting ? 'Creating...' : 'Create Link'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

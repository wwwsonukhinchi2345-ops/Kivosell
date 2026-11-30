import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Package,
  ShieldCheck,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { KivoSellLogo } from '../components/brand/KivoSellLogo';
import {
  formatDateTime,
  formatMoney,
  LINK_STATUS_STYLE,
} from '../components/payments/paymentUtils';
import {
  fetchPublicPaymentLink,
  initiatePublicCheckout,
  reportCheckoutFailure,
} from '../services/paymentsClient';
import type {
  PaymentGatewayStatus,
  PaymentLink,
  PaymentTransaction,
} from '../types/payments';

interface PublicPaymentCheckoutPageProps {
  linkCode: string;
  onExit?: () => void;
}

export function PublicPaymentCheckoutPage({
  linkCode,
  onExit,
}: PublicPaymentCheckoutPageProps) {
  const [link, setLink] = useState<PaymentLink | null>(null);
  const [gateway, setGateway] = useState<PaymentGatewayStatus | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [isInitiating, setIsInitiating] = useState(false);
  const [attemptTx, setAttemptTx] = useState<PaymentTransaction | null>(null);
  const [upiDeepLink, setUpiDeepLink] = useState<string | null>(null);
  const [checkoutNotice, setCheckoutNotice] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);

    fetchPublicPaymentLink(linkCode)
      .then((res) => {
        if (cancelled) return;
        setLink(res.link);
        setGateway(res.gateway);
        setCustomerName(res.link.customerName || '');
        setCustomerPhone(res.link.customerPhone || '');
        setCustomerEmail(res.link.customerEmail || '');
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof Error ? err.message : 'Unable to load payment link.'
        );
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [linkCode]);

  const handleProceedToPay = async () => {
    if (!link) return;
    setIsInitiating(true);
    setCheckoutNotice(null);

    try {
      const result = await initiatePublicCheckout(link.linkCode, {
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerEmail: customerEmail.trim(),
        paymentMethod: gateway?.hasServerRazorpaySecret ? 'Online' : 'UPI',
      });

      if (!result.ok) {
        if (result.transaction) setAttemptTx(result.transaction);
        setCheckoutNotice(
          result.message ||
            'Online payment gateway is not configured yet for this merchant.'
        );
        return;
      }

      if (result.transaction) {
        setAttemptTx(result.transaction);
      }

      if (result.mode === 'upi_pending' && result.upiDeepLink) {
        setUpiDeepLink(result.upiDeepLink);
        setCheckoutNotice(
          'Payment initiated as Pending. Status will update to Successful once verified by the merchant payment gateway webhook.'
        );
      } else if (result.mode === 'razorpay_order') {
        setCheckoutNotice(
          `Gateway order ${result.gatewayOrderId} initialized as Pending. Complete payment verification via Razorpay webhook or signature callback.`
        );
      }
    } catch (err) {
      setCheckoutNotice(
        err instanceof Error ? err.message : 'Failed to initialize payment.'
      );
    } finally {
      setIsInitiating(false);
    }
  };

  const handleMarkAttemptCancelled = async () => {
    if (!link || !attemptTx) return;
    await reportCheckoutFailure(
      link.linkCode,
      attemptTx.id,
      'Customer cancelled checkout before gateway confirmation.'
    );
    setAttemptTx({
      ...attemptTx,
      status: 'Failed',
      failureReason: 'Customer cancelled checkout before gateway confirmation.',
    });
    setUpiDeepLink(null);
    setCheckoutNotice('Payment attempt marked as Failed.');
  };

  return (
    <div className="min-h-dvh w-full bg-[#050B18] px-4 py-6 text-white sm:py-10">
      <div className="mx-auto w-full max-w-lg space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <KivoSellLogo size="md" showWordmark={false} />
            <span className="font-display text-lg font-bold tracking-tight text-white">
              Kivo<span className="text-[#00C6E8]">Sell</span>
            </span>
          </div>
          {onExit && (
            <button
              type="button"
              onClick={onExit}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#1B2E52] bg-[#0D1729] px-3.5 text-xs font-semibold text-[#CBD5E1] hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to App</span>
            </button>
          )}
        </div>

        {isLoading ? (
          <div className="h-72 animate-pulse rounded-3xl border border-[#1B2E52] bg-[#0D1729]/80" />
        ) : error || !link ? (
          <div className="rounded-3xl border border-rose-500/40 bg-[#0D1729] p-6 text-center">
            <AlertCircle
              className="mx-auto h-8 w-8 text-rose-400"
              aria-hidden="true"
            />
            <h1 className="mt-3 font-display text-lg font-bold text-white">
              Payment Link Unavailable
            </h1>
            <p className="mt-1 text-sm text-[#94A3B8]">
              {error || 'This payment link could not be found.'}
            </p>
          </div>
        ) : (
          <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5 shadow-2xl sm:p-7">
            <div className="flex items-start justify-between gap-3 border-b border-[#162747] pb-4">
              <div className="min-w-0">
                <p className="text-xs font-mono text-[#94A3B8]">
                  Link #{link.linkCode.toUpperCase()}
                </p>
                <h1 className="mt-1 font-display text-xl font-bold text-white">
                  {link.title}
                </h1>
              </div>

              <span
                className={`inline-flex items-center gap-1 text-xs font-semibold ${
                  LINK_STATUS_STYLE[link.status].textClass
                }`}
              >
                {link.status}
              </span>
            </div>

            <div className="mt-4 flex items-center justify-between">
              <span className="text-sm text-[#94A3B8]">Payable Amount</span>
              <span className="font-display text-2xl font-bold tabular-nums text-white">
                {formatMoney(link.amount, link.currency)}
              </span>
            </div>

            {link.items.length > 0 && (
              <ul className="mt-4 divide-y divide-[#162747] rounded-2xl border border-[#1B2E52] bg-[#081020] px-3.5">
                {link.items.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#1E355E] bg-[#0D1729]">
                        {item.productImage ? (
                          <img
                            src={item.productImage}
                            alt={item.productName}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <Package
                            className="h-4 w-4 text-[#00C6E8]"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs sm:text-sm font-semibold text-white">
                          {item.productName}
                        </p>
                        <p className="text-xs tabular-nums text-[#94A3B8]">
                          Qty {item.quantity} ×{' '}
                          {formatMoney(item.unitPrice, link.currency)}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs sm:text-sm font-semibold tabular-nums text-white">
                      {formatMoney(item.lineTotal, link.currency)}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            {link.status === 'Paid' ? (
              <div className="mt-5 rounded-2xl border border-emerald-500/35 bg-emerald-950/30 p-4 text-center">
                <CheckCircle2
                  className="mx-auto h-7 w-7 text-emerald-400"
                  aria-hidden="true"
                />
                <p className="mt-2 text-sm font-semibold text-emerald-200">
                  Payment Verified &amp; Completed
                </p>
                {link.paidAt && (
                  <p className="mt-0.5 text-xs tabular-nums text-[#94A3B8]">
                    Paid on {formatDateTime(link.paidAt)}
                  </p>
                )}
              </div>
            ) : link.status !== 'Active' ? (
              <div className="mt-5 rounded-2xl border border-amber-500/35 bg-amber-950/30 p-4 text-center">
                <p className="text-sm font-semibold text-amber-200">
                  This payment link is {link.status}.
                </p>
              </div>
            ) : !gateway?.isGatewayConfigured ? (
              <div className="mt-5 rounded-2xl border border-amber-500/35 bg-amber-950/25 p-4 text-xs sm:text-sm text-amber-100">
                <p className="font-semibold">
                  Merchant payment gateway is not configured yet
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#CBD5E1]">
                  The merchant needs to add a verified Razorpay/Stripe gateway or
                  Business UPI ID in Payment Gateway Settings before accepting
                  online payments.
                </p>
              </div>
            ) : (
              <div className="mt-5 space-y-3">
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Your Name"
                  className="h-11 w-full rounded-xl border border-[#1B2E52] bg-[#081020] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                />
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="Phone Number"
                    className="h-11 w-full rounded-xl border border-[#1B2E52] bg-[#081020] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                  />
                  <input
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="Email (Optional)"
                    className="h-11 w-full rounded-xl border border-[#1B2E52] bg-[#081020] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                  />
                </div>

                {!attemptTx ? (
                  <button
                    type="button"
                    disabled={isInitiating}
                    onClick={handleProceedToPay}
                    className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-5 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-50"
                  >
                    <CreditCard className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {isInitiating
                        ? 'Initializing...'
                        : `Pay ${formatMoney(link.amount, link.currency)}`}
                    </span>
                  </button>
                ) : (
                  <div className="space-y-3 rounded-2xl border border-[#1B2E52] bg-[#081020] p-4">
                    <p className="text-xs font-mono text-[#94A3B8]">
                      Ref: {attemptTx.transactionRef} · Status:{' '}
                      <span className="font-semibold text-white">
                        {attemptTx.status}
                      </span>
                    </p>
                    {upiDeepLink && attemptTx.status === 'Pending' && (
                      <a
                        href={upiDeepLink}
                        className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-4 text-sm font-semibold text-white"
                      >
                        Open UPI App to Pay
                      </a>
                    )}
                    {attemptTx.status === 'Pending' && (
                      <button
                        type="button"
                        onClick={handleMarkAttemptCancelled}
                        className="inline-flex min-h-[40px] w-full items-center justify-center rounded-xl border border-rose-500/35 bg-rose-950/30 px-4 text-xs font-semibold text-rose-300 hover:text-white"
                      >
                        Cancel Payment Attempt
                      </button>
                    )}
                  </div>
                )}

                {checkoutNotice && (
                  <p className="rounded-xl border border-[#1B2E52] bg-[#081020] px-3.5 py-2.5 text-xs text-[#CBD5E1]">
                    {checkoutNotice}
                  </p>
                )}
              </div>
            )}

            <div className="mt-5 flex items-center justify-center gap-2 text-xs text-[#64748B]">
              <ShieldCheck className="h-4 w-4 text-[#00C6E8]" aria-hidden="true" />
              <span>Verified gateway status tracking via KivoSell</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

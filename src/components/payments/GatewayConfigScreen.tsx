import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  ShieldCheck,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { saveGatewayConfig } from '../../services/paymentsClient';
import type {
  PaymentGatewayProvider,
  PaymentGatewayStatus,
} from '../../types/payments';

interface GatewayConfigScreenProps {
  businessId: string;
  gateway: PaymentGatewayStatus;
  onBack: () => void;
  onUpdated: (updated: PaymentGatewayStatus) => void;
}

const PROVIDERS: Array<{
  id: PaymentGatewayProvider;
  label: string;
  description: string;
}> = [
  {
    id: 'razorpay',
    label: 'Razorpay',
    description: 'Cards, UPI, Netbanking & Wallets with HMAC webhook verification',
  },
  {
    id: 'stripe',
    label: 'Stripe',
    description: 'Global cards & payment intents with server secret verification',
  },
  {
    id: 'cashfree',
    label: 'Cashfree',
    description: 'Indian UPI, Cards & Netbanking gateway integration',
  },
  {
    id: 'upi_direct',
    label: 'Direct UPI VPA',
    description: 'Share merchant UPI intent links (manual/webhook confirmation)',
  },
  {
    id: 'none',
    label: 'Not Configured',
    description: 'Disable online gateway until merchant credentials are added',
  },
];

export function GatewayConfigScreen({
  businessId,
  gateway,
  onBack,
  onUpdated,
}: GatewayConfigScreenProps) {
  const [provider, setProvider] = useState<PaymentGatewayProvider>(
    gateway.provider
  );
  const [publishableKeyId, setPublishableKeyId] = useState(
    gateway.publishableKeyId
  );
  const [merchantUpiId, setMerchantUpiId] = useState(gateway.merchantUpiId);
  const [codEnabled, setCodEnabled] = useState(gateway.codEnabled);
  const [upiEnabled, setUpiEnabled] = useState(gateway.upiEnabled);
  const [onlineEnabled, setOnlineEnabled] = useState(gateway.onlineEnabled);
  const [isLiveMode, setIsLiveMode] = useState(gateway.isLiveMode);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [copiedWebhook, setCopiedWebhook] = useState(false);

  useEffect(() => {
    setProvider(gateway.provider);
    setPublishableKeyId(gateway.publishableKeyId);
    setMerchantUpiId(gateway.merchantUpiId);
    setCodEnabled(gateway.codEnabled);
    setUpiEnabled(gateway.upiEnabled);
    setOnlineEnabled(gateway.onlineEnabled);
    setIsLiveMode(gateway.isLiveMode);
  }, [gateway]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSavedNotice(null);
    setIsSaving(true);
    try {
      const updated = await saveGatewayConfig(businessId, {
        provider,
        publishableKeyId: publishableKeyId.trim(),
        merchantUpiId: merchantUpiId.trim(),
        codEnabled,
        upiEnabled,
        onlineEnabled,
        isLiveMode,
      });
      onUpdated(updated);
      setSavedNotice('Gateway settings saved.');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to save gateway configuration.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleCopyWebhook = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(gateway.webhookEndpoint).catch(() => {});
    }
    setCopiedWebhook(true);
    window.setTimeout(() => setCopiedWebhook(false), 2000);
  };

  return (
    <div className="relative flex min-h-dvh w-full flex-col overflow-x-hidden bg-[#050B18] text-white">
      <header className="pt-safe sticky top-0 z-30 border-b border-[#152544] bg-[#081020]/95 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-3xl items-center gap-2.5 px-4 py-3 sm:px-6">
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
              Payment Gateway Integration
            </h1>
            <p className="text-xs text-[#94A3B8] truncate">
              Manage checkout providers, UPI VPA, and verified webhook security
            </p>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-3xl flex-1 space-y-5 px-4 py-5 pb-20 sm:px-6 sm:py-6">
        {/* Server Verification Status */}
        <section className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5 sm:p-6">
          <div className="flex items-start gap-3">
            {gateway.isGatewayConfigured ? (
              <CheckCircle2
                className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400"
                aria-hidden="true"
              />
            ) : (
              <AlertCircle
                className="mt-0.5 h-5 w-5 shrink-0 text-amber-400"
                aria-hidden="true"
              />
            )}
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-base font-bold text-white">
                {gateway.isGatewayConfigured
                  ? 'Payment Gateway Ready'
                  : 'Payment Gateway Not Fully Configured'}
              </h2>
              <p className="mt-1 text-xs sm:text-sm leading-relaxed text-[#94A3B8]">
                Secret API keys are never stored or exposed in the browser.
                Payments only transition to <strong className="text-white">Successful</strong>{' '}
                after verified server signature or signed webhook confirmation.
              </p>

              <div className="mt-3 grid grid-cols-1 gap-2 text-xs sm:grid-cols-3">
                <div className="rounded-xl border border-[#162747] bg-[#081020] px-3 py-2">
                  <span className="text-[#94A3B8]">Razorpay Secret</span>
                  <p
                    className={`mt-0.5 font-semibold ${
                      gateway.hasServerRazorpaySecret
                        ? 'text-emerald-400'
                        : 'text-amber-400'
                    }`}
                  >
                    {gateway.hasServerRazorpaySecret
                      ? 'Configured on server'
                      : 'Not set in env'}
                  </p>
                </div>
                <div className="rounded-xl border border-[#162747] bg-[#081020] px-3 py-2">
                  <span className="text-[#94A3B8]">Stripe Secret</span>
                  <p
                    className={`mt-0.5 font-semibold ${
                      gateway.hasServerStripeSecret
                        ? 'text-emerald-400'
                        : 'text-amber-400'
                    }`}
                  >
                    {gateway.hasServerStripeSecret
                      ? 'Configured on server'
                      : 'Not set in env'}
                  </p>
                </div>
                <div className="rounded-xl border border-[#162747] bg-[#081020] px-3 py-2">
                  <span className="text-[#94A3B8]">Webhook Secret</span>
                  <p
                    className={`mt-0.5 font-semibold ${
                      gateway.hasServerWebhookSecret
                        ? 'text-emerald-400'
                        : 'text-amber-400'
                    }`}
                  >
                    {gateway.hasServerWebhookSecret
                      ? 'HMAC Active'
                      : 'Not set in env'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 border-t border-[#162747] pt-4">
            <p className="text-xs font-semibold text-[#94A3B8]">
              Trusted Backend Webhook Endpoint
            </p>
            <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-[#1B2E52] bg-[#081020] p-2.5">
              <span className="min-w-0 flex-1 truncate font-mono text-xs text-[#00C6E8]">
                {gateway.webhookEndpoint}
              </span>
              <button
                type="button"
                onClick={handleCopyWebhook}
                className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg bg-[#1261FF]/20 px-3 text-xs font-semibold text-[#00C6E8]"
              >
                {copiedWebhook ? (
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
            </div>
          </div>
        </section>

        {/* Merchant Gateway Form */}
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5 sm:p-6"
        >
          <div>
            <h3 className="font-display text-base font-bold text-white">
              Select Gateway Provider
            </h3>
            <div className="mt-3 space-y-2">
              {PROVIDERS.map((item) => {
                const selected = provider === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setProvider(item.id)}
                    className={`flex w-full items-start justify-between gap-3 rounded-2xl border p-3.5 text-left transition-colors ${
                      selected
                        ? 'border-[#00C6E8] bg-[#1261FF]/15'
                        : 'border-[#1B2E52] bg-[#081020] hover:border-[#00C6E8]/40'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-semibold text-white">
                        {item.label}
                      </p>
                      <p className="mt-0.5 text-xs text-[#94A3B8]">
                        {item.description}
                      </p>
                    </div>
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                        selected
                          ? 'border-[#00C6E8] bg-[#00C6E8] text-[#050B18]'
                          : 'border-[#334155]'
                      }`}
                    >
                      {selected && (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="gw-publishable-key"
                className="block text-xs font-semibold text-[#94A3B8]"
              >
                Public / Publishable Key ID (Non-Secret)
              </label>
              <input
                id="gw-publishable-key"
                type="text"
                value={publishableKeyId}
                onChange={(e) => setPublishableKeyId(e.target.value)}
                placeholder="e.g. rzp_test_... or pk_test_..."
                className="mt-1.5 h-11 w-full rounded-xl border border-[#1B2E52] bg-[#081020] px-3.5 font-mono text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="gw-upi-id"
                className="block text-xs font-semibold text-[#94A3B8]"
              >
                Merchant UPI ID (VPA)
              </label>
              <input
                id="gw-upi-id"
                type="text"
                value={merchantUpiId}
                onChange={(e) => setMerchantUpiId(e.target.value)}
                placeholder="yourstore@okaxis"
                className="mt-1.5 h-11 w-full rounded-xl border border-[#1B2E52] bg-[#081020] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
              />
            </div>
          </div>

          <div className="divide-y divide-[#162747] rounded-2xl border border-[#1B2E52] bg-[#081020] px-4">
            <label className="flex min-h-[52px] cursor-pointer items-center justify-between gap-3 py-2">
              <span className="text-sm font-medium text-white">
                Direct UPI / QR Payments
              </span>
              <input
                type="checkbox"
                checked={upiEnabled}
                onChange={(e) => setUpiEnabled(e.target.checked)}
                className="h-4 w-4 accent-[#00C6E8]"
              />
            </label>
            <label className="flex min-h-[52px] cursor-pointer items-center justify-between gap-3 py-2">
              <span className="text-sm font-medium text-white">
                Online Cards &amp; Netbanking
              </span>
              <input
                type="checkbox"
                checked={onlineEnabled}
                onChange={(e) => setOnlineEnabled(e.target.checked)}
                className="h-4 w-4 accent-[#00C6E8]"
              />
            </label>
            <label className="flex min-h-[52px] cursor-pointer items-center justify-between gap-3 py-2">
              <span className="text-sm font-medium text-white">
                Cash on Delivery (COD)
              </span>
              <input
                type="checkbox"
                checked={codEnabled}
                onChange={(e) => setCodEnabled(e.target.checked)}
                className="h-4 w-4 accent-[#00C6E8]"
              />
            </label>
            <label className="flex min-h-[52px] cursor-pointer items-center justify-between gap-3 py-2">
              <span className="text-sm font-medium text-white">
                Live Production Mode
              </span>
              <input
                type="checkbox"
                checked={isLiveMode}
                onChange={(e) => setIsLiveMode(e.target.checked)}
                className="h-4 w-4 accent-[#00C6E8]"
              />
            </label>
          </div>

          <div className="flex items-start gap-2.5 rounded-2xl border border-[#1B2E52] bg-[#081020]/70 p-3.5 text-xs text-[#94A3B8]">
            <ShieldCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-[#00C6E8]"
              aria-hidden="true"
            />
            <span>
              Set <code className="text-white">RAZORPAY_KEY_SECRET</code>,{' '}
              <code className="text-white">STRIPE_SECRET_KEY</code>, and{' '}
              <code className="text-white">PAYMENT_WEBHOOK_SECRET</code> in your
              server environment secrets before enabling live card checkout.
            </span>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-rose-500/40 bg-rose-950/40 px-3.5 py-2.5 text-xs font-medium text-rose-200"
            >
              {error}
            </p>
          )}
          {savedNotice && (
            <p
              role="status"
              className="rounded-xl border border-emerald-500/40 bg-emerald-950/35 px-3.5 py-2.5 text-xs font-medium text-emerald-200"
            >
              {savedNotice}
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex min-h-[46px] items-center justify-center rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-6 text-sm font-semibold text-white shadow-[0_8px_22px_-6px_rgba(0,198,232,0.55)] hover:brightness-110 disabled:opacity-50"
            >
              {isSaving ? 'Saving...' : 'Save Gateway Settings'}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}

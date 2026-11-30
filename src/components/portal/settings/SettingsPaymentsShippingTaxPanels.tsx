import {
  AlertTriangle,
  Check,
  CreditCard,
  Percent,
  Settings2,
  ShieldAlert,
  Truck,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import type {
  PaymentGatewayConfig,
  PaymentGatewayId,
  ShippingCostSettings,
  TaxSettings,
} from '../../../types/accountSettings';
import { isValidOptionalGstin } from '../../../utils/accountSettingsStorage';

interface PaymentGatewaySettingsPanelProps {
  gateways: PaymentGatewayConfig[];
  onChangeGateways: (next: PaymentGatewayConfig[]) => void;
  onNotify: (msg: string) => void;
}

export function PaymentGatewaySettingsPanel({
  gateways,
  onChangeGateways,
  onNotify,
}: PaymentGatewaySettingsPanelProps) {
  const [editingGatewayId, setEditingGatewayId] =
    useState<PaymentGatewayId | null>(null);
  const [merchantId, setMerchantId] = useState('');
  const [keyId, setKeyId] = useState('');
  // Ephemeral in-memory only; cleared immediately when modal closes and never saved to localStorage
  const [ephemeralSecretKey, setEphemeralSecretKey] = useState('');
  const [webhookUrl, setWebhookUrl] = useState('');
  const [testMode, setTestMode] = useState(true);

  const activeGateway =
    gateways.find((g) => g.gatewayId === editingGatewayId) ?? null;

  useEffect(() => {
    return () => {
      setEphemeralSecretKey('');
    };
  }, []);

  const openConfigureModal = (gw: PaymentGatewayConfig) => {
    setEditingGatewayId(gw.gatewayId);
    setMerchantId(gw.merchantId);
    setKeyId(gw.keyId);
    setEphemeralSecretKey('');
    setWebhookUrl(gw.webhookUrl);
    setTestMode(gw.testMode);
  };

  const closeConfigureModal = () => {
    setEditingGatewayId(null);
    setEphemeralSecretKey('');
  };

  const handleToggleEnabled = (gw: PaymentGatewayConfig) => {
    onChangeGateways(
      gateways.map((item) =>
        item.gatewayId === gw.gatewayId
          ? { ...item, enabled: !item.enabled }
          : item
      )
    );
    onNotify(
      `${gw.name} ${gw.enabled ? 'disabled' : 'enabled'} in local demo preferences.`
    );
  };

  const handleSaveConfig = (e: FormEvent) => {
    e.preventDefault();
    if (!activeGateway) return;

    const cleanMerchantId = merchantId.trim();
    const cleanKeyId = keyId.trim();
    const cleanWebhook = webhookUrl.trim();

    onChangeGateways(
      gateways.map((item) =>
        item.gatewayId === activeGateway.gatewayId
          ? {
              ...item,
              merchantId: cleanMerchantId,
              keyId: cleanKeyId,
              webhookUrl: cleanWebhook,
              testMode,
              configured: Boolean(cleanMerchantId || cleanKeyId),
              enabled: Boolean(cleanMerchantId || cleanKeyId)
                ? true
                : item.enabled,
            }
          : item
      )
    );
    setEphemeralSecretKey('');
    setEditingGatewayId(null);
    onNotify(
      `Saved ${activeGateway.name} non-secret preferences locally (demo only).`
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1261FF]/20 text-[#00C6E8]">
            <CreditCard className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              Payment Gateway Settings
            </h2>
            <p className="mt-0.5 text-xs text-[#94A3B8]">
              Configure payment provider layout preferences for Razorpay, Cashfree, PhonePe, and PayU.
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-start gap-3 rounded-2xl border border-amber-500/40 bg-amber-950/25 p-4 text-xs text-amber-200">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
        <p>
          <span className="font-bold">Frontend Demo Configuration Only:</span>{' '}
          Secret keys entered inside configuration drawers are never stored in browser storage, never transmitted, and do not activate real payment gateway transactions.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {gateways.map((gw) => (
          <section
            key={gw.gatewayId}
            className="flex flex-col justify-between rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-base font-bold text-white">
                    {gw.name}
                  </h3>
                  <span
                    className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                      gw.enabled
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'bg-[#0D1729] text-[#94A3B8]'
                    }`}
                  >
                    {gw.enabled ? 'Enabled (Demo)' : 'Disabled'}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#94A3B8]">{gw.tagline}</p>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[#94A3B8]">
                <input
                  type="checkbox"
                  checked={gw.enabled}
                  onChange={() => handleToggleEnabled(gw)}
                  aria-label={`Enable ${gw.name}`}
                  className="h-4 w-4 rounded border-[#1E2D47] bg-[#0D1729] accent-[#1261FF]"
                />
              </label>
            </div>

            <div className="rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-xs text-[#94A3B8] flex items-center justify-between">
              <span>
                Status:{' '}
                <strong className="text-white">
                  {gw.configured ? 'Configured (Demo)' : 'Not Connected'}
                </strong>
              </span>
              <span className="text-[11px]">
                {gw.testMode ? 'Test Mode' : 'Live UI Mode'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => openConfigureModal(gw)}
              className="inline-flex min-h-[38px] w-full items-center justify-center gap-2 rounded-xl border border-[#1E2D47] bg-[#0D1729] text-xs font-semibold text-white hover:border-[#00C6E8]"
            >
              <Settings2 className="h-3.5 w-3.5 text-[#00C6E8]" />
              <span>Configure {gw.name}</span>
            </button>
          </section>
        ))}
      </div>

      {activeGateway && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Configure ${activeGateway.name}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleSaveConfig}
            className="w-full max-w-lg rounded-2xl border border-[#1E2D47] bg-[#101C32] p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-bold text-white">
                  Configure {activeGateway.name}
                </h3>
                <p className="text-xs text-[#94A3B8]">
                  Demo merchant configuration UI — secret keys are masked and discarded on close.
                </p>
              </div>
              <button
                type="button"
                onClick={closeConfigureModal}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#94A3B8] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
                  Merchant ID
                </label>
                <input
                  type="text"
                  value={merchantId}
                  onChange={(e) => setMerchantId(e.target.value)}
                  placeholder="MERCH_DEMO_102"
                  className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2 text-sm text-white placeholder-[#64748B] focus:border-[#00C6E8] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
                  Public Key ID (Optional)
                </label>
                <input
                  type="text"
                  value={keyId}
                  onChange={(e) => setKeyId(e.target.value)}
                  placeholder="rzp_test_demo_key"
                  className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2 text-sm text-white placeholder-[#64748B] focus:border-[#00C6E8] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
                Secret Key (Masked · Never Stored)
              </label>
              <input
                type="password"
                autoComplete="off"
                value={ephemeralSecretKey}
                onChange={(e) => setEphemeralSecretKey(e.target.value)}
                placeholder="Entered only in memory for UI preview"
                className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2 text-sm text-white placeholder-[#64748B] focus:border-[#00C6E8] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
                Webhook Callback URL
              </label>
              <input
                type="url"
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                placeholder="https://example.com/webhooks/payments"
                className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2 text-sm text-white placeholder-[#64748B] focus:border-[#00C6E8] focus:outline-none"
              />
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#1E2D47] bg-[#0D1729] px-4 py-3 text-xs font-semibold text-white">
              <span>Test / Sandbox Mode</span>
              <input
                type="checkbox"
                checked={testMode}
                onChange={(e) => setTestMode(e.target.checked)}
                className="h-4 w-4 rounded border-[#1E2D47] bg-[#101C32] accent-[#1261FF]"
              />
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={closeConfigureModal}
                className="inline-flex min-h-[38px] items-center rounded-xl border border-[#1E2D47] bg-[#0D1729] px-4 text-xs font-semibold text-[#94A3B8]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#1261FF] px-4 text-xs font-semibold text-white hover:bg-[#1D6BFF]"
              >
                <Check className="h-3.5 w-3.5" />
                <span>Save Demo Config</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

interface ShippingCostSettingsPanelProps {
  shipping: ShippingCostSettings;
  onSaveShipping: (next: ShippingCostSettings) => void;
}

export function ShippingCostSettingsPanel({
  shipping,
  onSaveShipping,
}: ShippingCostSettingsPanelProps) {
  const [form, setForm] = useState<ShippingCostSettings>(shipping);

  useEffect(() => {
    setForm(shipping);
  }, [shipping]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSaveShipping(form);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1261FF]/20 text-[#00C6E8]">
            <Truck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              Shipping Cost Settings
            </h2>
            <p className="mt-0.5 text-xs text-[#94A3B8]">
              Define freight, carton delivery rates, and free-shipping thresholds saved locally for your store.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Free Shipping */}
        <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 space-y-4">
          <label className="flex cursor-pointer items-center justify-between">
            <span className="font-display text-sm font-bold text-white">
              Free Shipping
            </span>
            <input
              type="checkbox"
              checked={form.freeShippingEnabled}
              onChange={(e) =>
                setForm({ ...form, freeShippingEnabled: e.target.checked })
              }
              className="h-4 w-4 accent-[#1261FF]"
            />
          </label>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
              Minimum Order Amount for Free Shipping (₹)
            </label>
            <input
              type="number"
              min={0}
              value={form.freeShippingMinOrderAmount}
              onChange={(e) =>
                setForm({
                  ...form,
                  freeShippingMinOrderAmount: Math.max(
                    0,
                    Number(e.target.value) || 0
                  ),
                })
              }
              className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
            />
          </div>
        </section>

        {/* Flat Rate */}
        <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 space-y-4">
          <label className="flex cursor-pointer items-center justify-between">
            <span className="font-display text-sm font-bold text-white">
              Flat Rate Shipping
            </span>
            <input
              type="checkbox"
              checked={form.flatRateEnabled}
              onChange={(e) =>
                setForm({ ...form, flatRateEnabled: e.target.checked })
              }
              className="h-4 w-4 accent-[#1261FF]"
            />
          </label>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
              Flat Delivery Charge (₹)
            </label>
            <input
              type="number"
              min={0}
              value={form.flatRateAmount}
              onChange={(e) =>
                setForm({
                  ...form,
                  flatRateAmount: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
            />
          </div>
        </section>

        {/* Weight-Based */}
        <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 space-y-4">
          <label className="flex cursor-pointer items-center justify-between">
            <span className="font-display text-sm font-bold text-white">
              Weight-Based Shipping
            </span>
            <input
              type="checkbox"
              checked={form.weightBasedEnabled}
              onChange={(e) =>
                setForm({ ...form, weightBasedEnabled: e.target.checked })
              }
              className="h-4 w-4 accent-[#1261FF]"
            />
          </label>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
              Rate per Kg (₹)
            </label>
            <input
              type="number"
              min={0}
              value={form.weightRatePerKg}
              onChange={(e) =>
                setForm({
                  ...form,
                  weightRatePerKg: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
            />
          </div>
        </section>

        {/* Order Value-Based */}
        <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 space-y-4">
          <label className="flex cursor-pointer items-center justify-between">
            <span className="font-display text-sm font-bold text-white">
              Order Value-Based Shipping
            </span>
            <input
              type="checkbox"
              checked={form.orderValueBasedEnabled}
              onChange={(e) =>
                setForm({ ...form, orderValueBasedEnabled: e.target.checked })
              }
              className="h-4 w-4 accent-[#1261FF]"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#94A3B8]">
                Below Value (₹)
              </label>
              <input
                type="number"
                min={0}
                value={form.lowOrderThreshold}
                onChange={(e) =>
                  setForm({
                    ...form,
                    lowOrderThreshold: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 py-2 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#94A3B8]">
                Fee Charged (₹)
              </label>
              <input
                type="number"
                min={0}
                value={form.lowOrderFee}
                onChange={(e) =>
                  setForm({
                    ...form,
                    lowOrderFee: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 py-2 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
              />
            </div>
          </div>
        </section>
      </div>

      {/* Local Delivery */}
      <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 space-y-4">
        <label className="flex cursor-pointer items-center justify-between">
          <div>
            <span className="font-display text-sm font-bold text-white">
              Local Delivery Options
            </span>
            <p className="text-xs text-[#94A3B8]">
              Offer same-day van or tempo dispatch within your city radius.
            </p>
          </div>
          <input
            type="checkbox"
            checked={form.localDeliveryEnabled}
            onChange={(e) =>
              setForm({ ...form, localDeliveryEnabled: e.target.checked })
            }
            className="h-4 w-4 accent-[#1261FF]"
          />
        </label>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
              Local Delivery Fee (₹)
            </label>
            <input
              type="number"
              min={0}
              value={form.localDeliveryFee}
              onChange={(e) =>
                setForm({
                  ...form,
                  localDeliveryFee: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
              Coverage Radius (Km)
            </label>
            <input
              type="number"
              min={1}
              value={form.localDeliveryRadiusKm}
              onChange={(e) =>
                setForm({
                  ...form,
                  localDeliveryRadiusKm: Math.max(
                    1,
                    Number(e.target.value) || 1
                  ),
                })
              }
              className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
            />
          </div>
        </div>
      </section>

      <div className="flex justify-end">
        <button
          type="submit"
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#1261FF] px-5 text-sm font-semibold text-white hover:bg-[#1D6BFF]"
        >
          <Check className="h-4 w-4" />
          <span>Save Shipping Settings</span>
        </button>
      </div>
    </form>
  );
}

interface TaxSettingsPanelProps {
  tax: TaxSettings;
  onSaveTax: (next: TaxSettings) => void;
}

export function TaxSettingsPanel({ tax, onSaveTax }: TaxSettingsPanelProps) {
  const [form, setForm] = useState<TaxSettings>(tax);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setForm(tax);
  }, [tax]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!isValidOptionalGstin(form.gstin)) {
      setError('Enter a valid 15-character GSTIN or leave it empty.');
      return;
    }
    onSaveTax({ ...form, gstin: form.gstin.trim().toUpperCase() });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1261FF]/20 text-[#00C6E8]">
            <Percent className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              Tax Settings
            </h2>
            <p className="mt-0.5 text-xs text-[#94A3B8]">
              Configure GST display rates, inclusive/exclusive pricing preference, and CGST/SGST/IGST defaults.
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-start gap-3 rounded-2xl border border-amber-500/40 bg-amber-950/25 p-4 text-xs text-amber-200">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
        <p>
          These settings store local display preferences only and do not compute, verify, or file official GST tax returns.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/45 bg-rose-950/35 px-4 py-3 text-xs font-medium text-rose-200">
          {error}
        </div>
      )}

      <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6 space-y-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#1E2D47] bg-[#0D1729] px-4 py-3 text-xs font-semibold text-white">
            <span>Enable Tax Calculations</span>
            <input
              type="checkbox"
              checked={form.taxEnabled}
              onChange={(e) =>
                setForm({ ...form, taxEnabled: e.target.checked })
              }
              className="h-4 w-4 accent-[#1261FF]"
            />
          </label>
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#1E2D47] bg-[#0D1729] px-4 py-3 text-xs font-semibold text-white">
            <span>GST Registration Status</span>
            <input
              type="checkbox"
              checked={form.gstRegistered}
              onChange={(e) =>
                setForm({ ...form, gstRegistered: e.target.checked })
              }
              className="h-4 w-4 accent-[#1261FF]"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
              GSTIN Number
            </label>
            <input
              type="text"
              maxLength={15}
              value={form.gstin}
              onChange={(e) =>
                setForm({ ...form, gstin: e.target.value.toUpperCase() })
              }
              placeholder="27AAAAA0000A1Z5"
              className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-sm uppercase text-white placeholder-[#64748B] focus:border-[#00C6E8] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
              Tax Pricing Mode
            </label>
            <select
              value={form.pricingMode}
              onChange={(e) =>
                setForm({
                  ...form,
                  pricingMode: e.target.value as 'exclusive' | 'inclusive',
                })
              }
              className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
            >
              <option value="exclusive">Exclusive of Tax (Added at checkout)</option>
              <option value="inclusive">Inclusive of Tax (Included in price)</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
              Default Tax Rate (%)
            </label>
            <input
              type="number"
              min={0}
              max={100}
              step="0.5"
              value={form.defaultTaxRate}
              onChange={(e) =>
                setForm({
                  ...form,
                  defaultTaxRate: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
            />
          </div>
        </div>

        <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#1E2D47] bg-[#0D1729] px-4 py-3 text-xs font-semibold text-white">
          <span>Allow Product-Level Tax Overrides</span>
          <input
            type="checkbox"
            checked={form.productLevelTaxEnabled}
            onChange={(e) =>
              setForm({ ...form, productLevelTaxEnabled: e.target.checked })
            }
            className="h-4 w-4 accent-[#1261FF]"
          />
        </label>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
              CGST (%)
            </label>
            <input
              type="number"
              min={0}
              max={50}
              step="0.5"
              value={form.cgstPercent}
              onChange={(e) =>
                setForm({
                  ...form,
                  cgstPercent: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
              SGST (%)
            </label>
            <input
              type="number"
              min={0}
              max={50}
              step="0.5"
              value={form.sgstPercent}
              onChange={(e) =>
                setForm({
                  ...form,
                  sgstPercent: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
              IGST (%)
            </label>
            <input
              type="number"
              min={0}
              max={100}
              step="0.5"
              value={form.igstPercent}
              onChange={(e) =>
                setForm({
                  ...form,
                  igstPercent: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
            />
          </div>
        </div>
      </section>

      <div className="flex justify-end">
        <button
          type="submit"
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#1261FF] px-5 text-sm font-semibold text-white hover:bg-[#1D6BFF]"
        >
          <Check className="h-4 w-4" />
          <span>Save Tax Settings</span>
        </button>
      </div>
    </form>
  );
}

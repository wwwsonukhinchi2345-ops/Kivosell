import {
  BellRing,
  Copy,
  Download,
  Plus,
  QrCode,
  RefreshCw,
  Send,
  TicketPercent,
} from 'lucide-react';
import { useState } from 'react';
import type { CompanyDetailsData } from '../../types/settings';
import type { StoreState, StoreSubPageId } from '../../types/store';
import {
  SettingsSaveFooter,
  SettingsSubPageShell,
  SettingsToggleRow,
} from '../settings/SettingsFormControls';

export type StorePart2Id = Extract<
  StoreSubPageId,
  | 'push-notifications'
  | 'coupons'
  | 'qr-code'
  | 'facebook-pixel'
  | 'reports'
  | 'general-settings'
  | 'taxes'
  | 'sms'
  | 'inventory'
  | 'checkout'
  | 'payments'
  | 'shipping'
  | 'developer-api'
>;

interface StoreSubPagesPart2Props {
  pageId: StorePart2Id;
  store: StoreState;
  companyDetails: CompanyDetailsData;
  publishedCount: number;
  onUpdateStore: (updater: (prev: StoreState) => StoreState) => void;
  onPersistStore?: (
    nextStore?: StoreState
  ) => Promise<{ ok: boolean; error?: string }> | void;
  onBack: () => void;
  onNotify: (msg: string) => void;
}

export function StoreSubPagesPart2({
  pageId,
  store,
  companyDetails,
  publishedCount,
  onUpdateStore,
  onPersistStore,
  onBack,
  onNotify,
}: StoreSubPagesPart2Props) {
  const [localToast, setLocalToast] = useState<string | null>(null);
  const [notifTitle, setNotifTitle] = useState('');
  const [notifMessage, setNotifMessage] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [couponPercent, setCouponPercent] = useState('10');
  const [couponMinOrder, setCouponMinOrder] = useState('499');
  const [reportRange, setReportRange] = useState('Last 30 Days');

  const notifySaved = async (msg: string) => {
    try {
      const result = await onPersistStore?.(store);
      if (result && !result.ok) {
        const errorMessage = result.error || 'Unable to save changes.';
        setLocalToast(errorMessage);
        onNotify(errorMessage);
        return;
      }
      setLocalToast(msg);
      onNotify(msg);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unable to save changes.';
      setLocalToast(errorMessage);
      onNotify(errorMessage);
    }
  };

  const storeWebsiteUrl = `https://${store.domain}`;

  const handleCopy = (value: string, label: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(value).catch(() => {});
    }
    setLocalToast(`${label} copied.`);
  };

  const renderPage = () => {
    switch (pageId) {
      case 'push-notifications':
        return {
          title: 'Push Notifications',
          subtitle: 'Send storefront updates and alerts to customers',
          body: (
            <div className="space-y-5">
              <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5 sm:p-6 space-y-4">
                <h2 className="font-display text-base font-bold text-white">
                  Compose Store Notification
                </h2>
                <input
                  type="text"
                  value={notifTitle}
                  onChange={(e) => setNotifTitle(e.target.value)}
                  placeholder="Notification title (e.g. New Festive Collection Live)"
                  className="h-11 w-full rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                />
                <textarea
                  rows={3}
                  value={notifMessage}
                  onChange={(e) => setNotifMessage(e.target.value)}
                  placeholder="Notification message for your buyers..."
                  className="w-full rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      if (!notifTitle.trim() || !notifMessage.trim()) {
                        setLocalToast(
                          'Enter both a notification title and message.'
                        );
                        return;
                      }
                      onUpdateStore((prev) => ({
                        ...prev,
                        notifications: [
                          {
                            id: `notif-${Date.now()}`,
                            title: notifTitle.trim(),
                            message: notifMessage.trim(),
                            sentAt: 'Just now (demo)',
                          },
                          ...prev.notifications,
                        ],
                      }));
                      setNotifTitle('');
                      setNotifMessage('');
                      notifySaved('Push notification queued (demo).');
                    }}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-5 text-sm font-bold text-white"
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                    <span>Send Notification</span>
                  </button>
                </div>
              </div>

              <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5">
                <h3 className="font-display text-sm font-bold text-white">
                  Sent Notifications ({store.notifications.length})
                </h3>
                {store.notifications.length === 0 ? (
                  <div className="mt-3 rounded-2xl border border-dashed border-[#1E355E] bg-[#081020] px-4 py-6 text-center">
                    <BellRing
                      className="mx-auto h-6 w-6 text-[#00C6E8]"
                      aria-hidden="true"
                    />
                    <p className="mt-2 text-xs text-[#94A3B8]">
                      No notifications sent yet.
                    </p>
                  </div>
                ) : (
                  <div className="mt-3 divide-y divide-[#162747]">
                    {store.notifications.map((n) => (
                      <div key={n.id} className="py-3">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-white">
                            {n.title}
                          </p>
                          <span className="text-[11px] text-[#94A3B8]">
                            {n.sentAt}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#94A3B8]">
                          {n.message}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ),
        };

      case 'coupons':
        return {
          title: 'Coupons',
          subtitle: 'Create and manage promotional storefront discount codes',
          body: (
            <div className="space-y-5">
              <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5">
                <h2 className="font-display text-base font-bold text-white">
                  Store Coupons ({store.coupons.length})
                </h2>
                {store.coupons.length === 0 ? (
                  <div className="mt-4 rounded-2xl border border-dashed border-[#1E355E] bg-[#081020] px-4 py-7 text-center">
                    <TicketPercent
                      className="mx-auto h-7 w-7 text-[#00C6E8]"
                      aria-hidden="true"
                    />
                    <p className="mt-2.5 text-sm font-semibold text-white">
                      No coupons created yet
                    </p>
                    <p className="mt-1 text-xs text-[#94A3B8]">
                      Add a coupon code below to offer discounts on your store.
                    </p>
                  </div>
                ) : (
                  <div className="mt-2 divide-y divide-[#162747]">
                    {store.coupons.map((cp) => (
                      <SettingsToggleRow
                        key={cp.id}
                        label={`${cp.code} — ${cp.discountPercent}% OFF`}
                        description={`Minimum order ₹${cp.minOrderAmount}`}
                        checked={cp.active}
                        onChange={(val) =>
                          onUpdateStore((prev) => ({
                            ...prev,
                            coupons: prev.coupons.map((c) =>
                              c.id === cp.id ? { ...c, active: val } : c
                            ),
                          }))
                        }
                      />
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5">
                <h3 className="font-display text-sm font-bold text-white">
                  Create Coupon
                </h3>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) =>
                      setCouponCode(e.target.value.toUpperCase())
                    }
                    placeholder="Coupon code"
                    className="h-11 rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm uppercase text-white focus:border-[#00C6E8] focus:outline-none"
                  />
                  <input
                    type="number"
                    min={1}
                    max={90}
                    value={couponPercent}
                    onChange={(e) => setCouponPercent(e.target.value)}
                    placeholder="Discount %"
                    className="h-11 rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm tabular-nums text-white focus:border-[#00C6E8] focus:outline-none"
                  />
                  <input
                    type="number"
                    min={0}
                    value={couponMinOrder}
                    onChange={(e) => setCouponMinOrder(e.target.value)}
                    placeholder="Min order ₹"
                    className="h-11 rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm tabular-nums text-white focus:border-[#00C6E8] focus:outline-none"
                  />
                </div>
                <div className="mt-4 flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      if (!couponCode.trim()) {
                        setLocalToast('Enter a coupon code.');
                        return;
                      }
                      onUpdateStore((prev) => ({
                        ...prev,
                        coupons: [
                          ...prev.coupons,
                          {
                            id: `scp-${Date.now()}`,
                            code: couponCode.trim().toUpperCase(),
                            discountPercent: Number(couponPercent) || 10,
                            minOrderAmount: Number(couponMinOrder) || 0,
                            active: true,
                          },
                        ],
                      }));
                      setCouponCode('');
                      notifySaved('Coupon added to store.');
                    }}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-4 text-sm font-bold text-white"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>Add Coupon</span>
                  </button>
                </div>
              </div>
            </div>
          ),
        };

      case 'qr-code':
        return {
          title: 'QR Code',
          subtitle: 'Share your storefront QR poster with buyers',
          body: (
            <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-6 text-center">
              <p className="font-display text-lg font-bold text-white">
                {companyDetails.companyName.trim() || 'Your KivoSell Store'}
              </p>
              <p className="mt-0.5 text-xs text-[#94A3B8]">{storeWebsiteUrl}</p>

              <div className="mx-auto my-6 flex h-52 w-52 items-center justify-center rounded-3xl border border-[#1E355E] bg-white p-4 shadow-xl">
                <QrCode
                  className="h-40 w-40 text-[#050B18]"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(storeWebsiteUrl, 'Store website URL')
                  }
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#1E355E] bg-[#081020] px-4 text-sm font-semibold text-white"
                >
                  <Copy className="h-4 w-4 text-[#00C6E8]" aria-hidden="true" />
                  <span>Copy Store URL</span>
                </button>
                <button
                  type="button"
                  onClick={() => notifySaved('Store QR poster ready (demo).')}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-5 text-sm font-bold text-white"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>Download QR</span>
                </button>
              </div>
            </div>
          ),
        };

      case 'facebook-pixel':
        return {
          title: 'Facebook Pixel',
          subtitle: 'Connect Meta Pixel events to your store website',
          body: (
            <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5 sm:p-6">
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                Facebook Pixel ID
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={store.facebookPixelId}
                onChange={(e) =>
                  onUpdateStore((prev) => ({
                    ...prev,
                    facebookPixelId: e.target.value,
                  }))
                }
                placeholder="Enter Meta Pixel ID"
                className="h-12 w-full rounded-xl border border-[#1E355E] bg-[#071021] px-4 text-sm tabular-nums text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
              />

              <div className="mt-4 divide-y divide-[#162747]">
                <SettingsToggleRow
                  label="Track ViewContent"
                  checked={store.pixelViewContent}
                  onChange={(val) =>
                    onUpdateStore((prev) => ({
                      ...prev,
                      pixelViewContent: val,
                    }))
                  }
                />
                <SettingsToggleRow
                  label="Track AddToCart"
                  checked={store.pixelAddToCart}
                  onChange={(val) =>
                    onUpdateStore((prev) => ({ ...prev, pixelAddToCart: val }))
                  }
                />
                <SettingsToggleRow
                  label="Track Purchase"
                  checked={store.pixelPurchase}
                  onChange={(val) =>
                    onUpdateStore((prev) => ({ ...prev, pixelPurchase: val }))
                  }
                />
              </div>

              <SettingsSaveFooter
                onSave={() => notifySaved('Facebook Pixel settings saved.')}
              />
            </div>
          ),
        };

      case 'reports':
        return {
          title: 'Reports',
          subtitle: 'Storefront traffic and published catalogue insights',
          body: (
            <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <select
                  value={reportRange}
                  onChange={(e) => setReportRange(e.target.value)}
                  className="h-11 rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                >
                  <option value="Today">Today</option>
                  <option value="Last 7 Days">Last 7 Days</option>
                  <option value="Last 30 Days">Last 30 Days</option>
                  <option value="All Time">All Time</option>
                </select>
                <button
                  type="button"
                  onClick={() =>
                    notifySaved(`Prepared ${reportRange} store report (demo).`)
                  }
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-4 text-xs sm:text-sm font-bold text-white"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>Export Report</span>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {[
                  { label: 'Store Visitors', value: '0' },
                  { label: 'Published Catalogues', value: String(publishedCount) },
                  { label: 'Store Orders', value: '0' },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-2xl border border-[#1B2E52] bg-[#081020] p-4"
                  >
                    <p className="text-xs text-[#94A3B8]">{stat.label}</p>
                    <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-white">
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ),
        };

      case 'general-settings':
        return {
          title: 'General Settings',
          subtitle: 'Order numbering, timezone and storefront availability',
          body: (
            <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5 sm:p-6 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                    Order ID Prefix
                  </label>
                  <input
                    type="text"
                    value={store.orderIdPrefix}
                    onChange={(e) =>
                      onUpdateStore((prev) => ({
                        ...prev,
                        orderIdPrefix: e.target.value,
                      }))
                    }
                    className="h-11 w-full rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                    Timezone
                  </label>
                  <select
                    value={store.timezone}
                    onChange={(e) =>
                      onUpdateStore((prev) => ({
                        ...prev,
                        timezone: e.target.value,
                      }))
                    }
                    className="h-11 w-full rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                  >
                    <option value="Asia/Kolkata (IST)">
                      Asia/Kolkata (IST)
                    </option>
                    <option value="UTC">UTC</option>
                    <option value="Asia/Dubai (GST)">Asia/Dubai (GST)</option>
                  </select>
                </div>
              </div>

              <SettingsToggleRow
                label="Store Maintenance Mode"
                description="Temporarily pause incoming orders while updating catalogues"
                checked={store.maintenanceMode}
                onChange={(val) =>
                  onUpdateStore((prev) => ({ ...prev, maintenanceMode: val }))
                }
              />

              <SettingsSaveFooter
                onSave={() => notifySaved('General store settings saved.')}
              />
            </div>
          ),
        };

      case 'taxes':
        return {
          title: 'Taxes',
          subtitle: 'Configure GSTIN and product tax calculation rules',
          body: (
            <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5 sm:p-6">
              <div className="divide-y divide-[#162747]">
                <SettingsToggleRow
                  label="Enable Tax / GST Calculation"
                  checked={store.taxEnabled}
                  onChange={(val) =>
                    onUpdateStore((prev) => ({ ...prev, taxEnabled: val }))
                  }
                />
                <SettingsToggleRow
                  label="Catalogue Prices Include Tax"
                  checked={store.pricesIncludeTax}
                  onChange={(val) =>
                    onUpdateStore((prev) => ({
                      ...prev,
                      pricesIncludeTax: val,
                    }))
                  }
                />
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                    GSTIN
                  </label>
                  <input
                    type="text"
                    value={store.gstin}
                    onChange={(e) =>
                      onUpdateStore((prev) => ({
                        ...prev,
                        gstin: e.target.value.toUpperCase(),
                      }))
                    }
                    placeholder="Enter 15-digit GSTIN"
                    className="h-11 w-full rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm uppercase text-white focus:border-[#00C6E8] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                    Default Tax Rate (%)
                  </label>
                  <select
                    value={store.taxRate}
                    onChange={(e) =>
                      onUpdateStore((prev) => ({
                        ...prev,
                        taxRate: e.target.value,
                      }))
                    }
                    className="h-11 w-full rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                  >
                    {['0', '5', '12', '18', '28'].map((rate) => (
                      <option key={rate} value={rate}>
                        {rate}% GST
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <SettingsSaveFooter
                onSave={() => notifySaved('Store tax settings saved.')}
              />
            </div>
          ),
        };

      case 'sms':
        return {
          title: 'SMS',
          subtitle: 'Configure store notification templates (demo preview)',
          body: (
            <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5 sm:p-6">
              <div className="divide-y divide-[#162747]">
                <SettingsToggleRow
                  label="Order Confirmation Alert"
                  description="Trigger alert preview when a buyer submits an order"
                  checked={store.smsOrderConfirm}
                  onChange={(val) =>
                    onUpdateStore((prev) => ({
                      ...prev,
                      smsOrderConfirm: val,
                    }))
                  }
                />
                <SettingsToggleRow
                  label="Order Dispatch Alert"
                  description="Trigger alert preview when an order is marked dispatched"
                  checked={store.smsOrderDispatch}
                  onChange={(val) =>
                    onUpdateStore((prev) => ({
                      ...prev,
                      smsOrderDispatch: val,
                    }))
                  }
                />
              </div>

              <div className="mt-4">
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                  Sender Header ID
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={store.smsSenderId}
                  onChange={(e) =>
                    onUpdateStore((prev) => ({
                      ...prev,
                      smsSenderId: e.target.value.toUpperCase(),
                    }))
                  }
                  className="h-11 w-full rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm uppercase text-white focus:border-[#00C6E8] focus:outline-none"
                />
              </div>

              <SettingsSaveFooter
                onSave={() => notifySaved('SMS preferences saved.')}
              />
            </div>
          ),
        };

      case 'inventory':
        return {
          title: 'Inventory',
          subtitle: 'Manage storefront stock tracking and availability',
          body: (
            <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5 sm:p-6">
              <div className="divide-y divide-[#162747]">
                <SettingsToggleRow
                  label="Track Product Stock Quantities"
                  checked={store.trackInventory}
                  onChange={(val) =>
                    onUpdateStore((prev) => ({ ...prev, trackInventory: val }))
                  }
                />
                <SettingsToggleRow
                  label="Hide Out-of-Stock Products"
                  checked={store.hideOutOfStock}
                  onChange={(val) =>
                    onUpdateStore((prev) => ({ ...prev, hideOutOfStock: val }))
                  }
                />
              </div>

              <div className="mt-4">
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                  Low Stock Warning Threshold
                </label>
                <input
                  type="number"
                  min={1}
                  value={store.lowStockThreshold}
                  onChange={(e) =>
                    onUpdateStore((prev) => ({
                      ...prev,
                      lowStockThreshold: e.target.value,
                    }))
                  }
                  className="h-11 w-full rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm tabular-nums text-white focus:border-[#00C6E8] focus:outline-none"
                />
              </div>

              <SettingsSaveFooter
                onSave={() => notifySaved('Inventory settings saved.')}
              />
            </div>
          ),
        };

      case 'checkout':
        return {
          title: 'Checkout',
          subtitle: 'Configure buyer form fields and order minimums',
          body: (
            <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5 sm:p-6">
              <div className="divide-y divide-[#162747]">
                <SettingsToggleRow
                  label="Require Email Address"
                  checked={store.requireEmail}
                  onChange={(val) =>
                    onUpdateStore((prev) => ({ ...prev, requireEmail: val }))
                  }
                />
                <SettingsToggleRow
                  label="Require Delivery PIN Code"
                  checked={store.requirePinCode}
                  onChange={(val) =>
                    onUpdateStore((prev) => ({ ...prev, requirePinCode: val }))
                  }
                />
                <SettingsToggleRow
                  label="Allow Buyer Order Notes"
                  checked={store.allowOrderNotes}
                  onChange={(val) =>
                    onUpdateStore((prev) => ({ ...prev, allowOrderNotes: val }))
                  }
                />
              </div>

              <div className="mt-4">
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                  Minimum Order Value (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={store.minOrderAmount}
                  onChange={(e) =>
                    onUpdateStore((prev) => ({
                      ...prev,
                      minOrderAmount: e.target.value,
                    }))
                  }
                  className="h-11 w-full rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm tabular-nums text-white focus:border-[#00C6E8] focus:outline-none"
                />
              </div>

              <SettingsSaveFooter
                onSave={() => notifySaved('Checkout settings saved.')}
              />
            </div>
          ),
        };

      case 'payments':
        return {
          title: 'Payments',
          subtitle: 'Configure storefront checkout payment options (demo)',
          body: (
            <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5 sm:p-6">
              <div className="divide-y divide-[#162747]">
                <SettingsToggleRow
                  label="Cash on Delivery (COD)"
                  checked={store.codEnabled}
                  onChange={(val) =>
                    onUpdateStore((prev) => ({ ...prev, codEnabled: val }))
                  }
                />
                <SettingsToggleRow
                  label="Direct UPI Payments"
                  checked={store.upiEnabled}
                  onChange={(val) =>
                    onUpdateStore((prev) => ({ ...prev, upiEnabled: val }))
                  }
                />
                <SettingsToggleRow
                  label="Online Card / Netbanking"
                  description="Frontend option toggle — live gateway setup added later"
                  checked={store.onlinePayEnabled}
                  onChange={(val) =>
                    onUpdateStore((prev) => ({
                      ...prev,
                      onlinePayEnabled: val,
                    }))
                  }
                />
              </div>

              <div className="mt-4">
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                  Business UPI ID
                </label>
                <input
                  type="text"
                  value={store.merchantUpiId}
                  onChange={(e) =>
                    onUpdateStore((prev) => ({
                      ...prev,
                      merchantUpiId: e.target.value,
                    }))
                  }
                  placeholder="yourbusiness@upi"
                  className="h-11 w-full rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                />
              </div>

              <SettingsSaveFooter
                onSave={() => notifySaved('Payment preferences saved.')}
              />
            </div>
          ),
        };

      case 'shipping':
        return {
          title: 'Shipping',
          subtitle: 'Configure delivery rates and free-shipping thresholds',
          body: (
            <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5 sm:p-6 space-y-4">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {(
                  [
                    { id: 'free', label: 'Free Shipping' },
                    { id: 'flat', label: 'Flat Fee' },
                    { id: 'threshold', label: 'Order Threshold' },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() =>
                      onUpdateStore((prev) => ({
                        ...prev,
                        shippingMode: mode.id,
                      }))
                    }
                    className={`min-h-[46px] rounded-xl border px-3 text-xs sm:text-sm font-semibold ${
                      store.shippingMode === mode.id
                        ? 'border-[#00C6E8] bg-[#122446] text-white'
                        : 'border-[#1E355E] bg-[#081020] text-[#94A3B8]'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>

              {store.shippingMode !== 'free' && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                      Flat Delivery Fee (₹)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={store.flatShippingRate}
                      onChange={(e) =>
                        onUpdateStore((prev) => ({
                          ...prev,
                          flatShippingRate: e.target.value,
                        }))
                      }
                      className="h-11 w-full rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm tabular-nums text-white focus:border-[#00C6E8] focus:outline-none"
                    />
                  </div>
                  {store.shippingMode === 'threshold' && (
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                        Free Shipping Above (₹)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={store.freeShippingAbove}
                        onChange={(e) =>
                          onUpdateStore((prev) => ({
                            ...prev,
                            freeShippingAbove: e.target.value,
                          }))
                        }
                        className="h-11 w-full rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm tabular-nums text-white focus:border-[#00C6E8] focus:outline-none"
                      />
                    </div>
                  )}
                </div>
              )}

              <SettingsSaveFooter
                onSave={() => notifySaved('Shipping settings saved.')}
              />
            </div>
          ),
        };

      case 'developer-api':
        return {
          title: 'Developer API',
          subtitle: 'API credentials and webhook configuration (demo)',
          body: (
            <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5 sm:p-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                  Store API Key (Preview)
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={store.apiKey}
                    className="h-11 flex-1 rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 font-mono text-xs sm:text-sm text-[#00C6E8]"
                  />
                  <button
                    type="button"
                    onClick={() => handleCopy(store.apiKey, 'API key')}
                    className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-[#1E355E] bg-[#081020] px-3.5 text-xs font-semibold text-white"
                  >
                    <Copy className="h-4 w-4 text-[#00C6E8]" />
                    <span>Copy</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const nextKey = `kivo_live_demo_${Math.random()
                        .toString(36)
                        .slice(2, 14)}`;
                      onUpdateStore((prev) => ({ ...prev, apiKey: nextKey }));
                      notifySaved('Demo API key regenerated.');
                    }}
                    className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-[#1E355E] bg-[#081020] px-3.5 text-xs font-semibold text-[#00C6E8]"
                  >
                    <RefreshCw className="h-4 w-4" />
                    <span>Regenerate</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                  Webhook Endpoint URL
                </label>
                <input
                  type="url"
                  value={store.webhookUrl}
                  onChange={(e) =>
                    onUpdateStore((prev) => ({
                      ...prev,
                      webhookUrl: e.target.value,
                    }))
                  }
                  placeholder="https://api.yourapp.com/kivosell-webhook"
                  className="h-11 w-full rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                />
              </div>

              <SettingsToggleRow
                label="Send Order Webhooks"
                description="Dispatch webhook events when orders are created or updated"
                checked={store.webhookOrdersEnabled}
                onChange={(val) =>
                  onUpdateStore((prev) => ({
                    ...prev,
                    webhookOrdersEnabled: val,
                  }))
                }
              />

              <SettingsSaveFooter
                onSave={() => notifySaved('Developer API settings saved.')}
              />
            </div>
          ),
        };
    }
  };

  const view = renderPage();

  return (
    <SettingsSubPageShell
      title={view.title}
      subtitle={view.subtitle}
      onBack={onBack}
      toastMessage={localToast}
      onDismissToast={() => setLocalToast(null)}
    >
      {view.body}
    </SettingsSubPageShell>
  );
}

import {
  BarChart3,
  Check,
  Edit3,
  Megaphone,
  Plus,
  TicketPercent,
  Trash2,
  Users,
  Webhook,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type {
  CouponDefinition,
  CustomerGroupDefinition,
  MarketingTrackingSettings,
  WebhookConfig,
  WebhookEventType,
} from '../../../types/accountSettings';
import type { Catalogue, Order, Product } from '../../../types/portal';
import { isValidWebhookEndpointUrl } from '../../../utils/accountSettingsStorage';

interface CustomerGroupsPanelProps {
  groups: CustomerGroupDefinition[];
  orders: Order[];
  onChangeGroups: (next: CustomerGroupDefinition[]) => void;
  onNotify: (msg: string) => void;
}

export function CustomerGroupsPanel({
  groups,
  orders,
  onChangeGroups,
  onNotify,
}: CustomerGroupsPanelProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedBuyers, setSelectedBuyers] = useState<string[]>([]);

  const buyerDirectory = useMemo(() => {
    const base = new Set<string>([
      'Metro Kitchen Distributors',
      'City Bazaar Wholesale',
      'Patel Home Needs & Hardware',
      'Verma General Stores',
      'National Plastics Traders',
    ]);
    orders.forEach((o) => {
      if (o.customer?.businessName) base.add(o.customer.businessName);
      else if (o.customer?.name) base.add(o.customer.name);
    });
    return Array.from(base);
  }, [orders]);

  const toggleBuyer = (buyer: string) => {
    setSelectedBuyers((prev) =>
      prev.includes(buyer) ? prev.filter((b) => b !== buyer) : [...prev, buyer]
    );
  };

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onChangeGroups([
      ...groups,
      {
        id: `cg-${Date.now()}`,
        name: name.trim(),
        description: description.trim() || 'Wholesale buyer segment',
        assignedCustomerNames: selectedBuyers,
      },
    ]);
    onNotify(`Created customer group "${name.trim()}".`);
    setName('');
    setDescription('');
    setSelectedBuyers([]);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6 flex items-start gap-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1261FF]/20 text-[#00C6E8]">
          <Users className="h-5 w-5" />
        </div>
        <div>
          <h2 className="font-display text-lg font-bold text-white">
            Customer Groups
          </h2>
          <p className="mt-0.5 text-xs text-[#94A3B8]">
            Segment wholesale distributors and repeat retail buyers synced with your active order customer directory.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleCreate}
        className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 space-y-4"
      >
        <h3 className="font-display text-sm font-bold text-white">
          Create New Customer Group
        </h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Group Name (e.g. Regional Stockists)"
            className="rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
          />
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Group pricing or dispatch notes..."
            className="rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
          />
        </div>
        <div>
          <p className="mb-2 text-xs font-semibold text-[#94A3B8]">
            Assign Buyers ({selectedBuyers.length} selected)
          </p>
          <div className="flex flex-wrap gap-2">
            {buyerDirectory.map((buyer) => {
              const active = selectedBuyers.includes(buyer);
              return (
                <button
                  key={buyer}
                  type="button"
                  onClick={() => toggleBuyer(buyer)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'border-[#00C6E8] bg-[#1261FF]/20 text-white'
                      : 'border-[#1E2D47] bg-[#0D1729] text-[#94A3B8]'
                  }`}
                >
                  {buyer}
                </button>
              );
            })}
          </div>
        </div>
        <button
          type="submit"
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#1261FF] px-4 text-xs font-semibold text-white hover:bg-[#1D6BFF]"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Save Customer Group</span>
        </button>
      </form>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {groups.map((grp) => (
          <div
            key={grp.id}
            className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-display text-sm font-bold text-white">
                  {grp.name}
                </h3>
                <p className="mt-0.5 text-xs text-[#94A3B8]">
                  {grp.description}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onChangeGroups(groups.filter((g) => g.id !== grp.id));
                  onNotify(`Deleted customer group "${grp.name}".`);
                }}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#1E2D47] bg-[#0D1729] text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {grp.assignedCustomerNames.length === 0 ? (
                <span className="text-xs text-[#64748B]">
                  No buyers assigned yet
                </span>
              ) : (
                grp.assignedCustomerNames.map((buyer) => (
                  <span
                    key={buyer}
                    className="rounded-lg border border-[#1E2D47] bg-[#0D1729] px-2.5 py-1 text-xs text-[#00C6E8]"
                  >
                    {buyer}
                  </span>
                ))
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

interface CouponsPanelProps {
  coupons: CouponDefinition[];
  onChangeCoupons: (next: CouponDefinition[]) => void;
  onNotify: (msg: string) => void;
}

export function CouponsPanel({
  coupons,
  onChangeCoupons,
  onNotify,
}: CouponsPanelProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<'percentage' | 'flat'>(
    'percentage'
  );
  const [discountValue, setDiscountValue] = useState(5);
  const [minimumOrderValue, setMinimumOrderValue] = useState(5000);
  const [expiryDate, setExpiryDate] = useState('2026-12-31');

  const resetForm = () => {
    setEditingId(null);
    setCode('');
    setDiscountType('percentage');
    setDiscountValue(5);
    setMinimumOrderValue(5000);
    setExpiryDate('2026-12-31');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanCode = code.trim().toUpperCase();
    if (!cleanCode) return;

    if (editingId) {
      onChangeCoupons(
        coupons.map((c) =>
          c.id === editingId
            ? {
                ...c,
                code: cleanCode,
                discountType,
                discountValue,
                minimumOrderValue,
                expiryDate,
              }
            : c
        )
      );
      onNotify(`Updated coupon ${cleanCode}.`);
    } else {
      onChangeCoupons([
        ...coupons,
        {
          id: `cpn-${Date.now()}`,
          code: cleanCode,
          discountType,
          discountValue,
          minimumOrderValue,
          expiryDate,
          isActive: true,
        },
      ]);
      onNotify(`Created coupon ${cleanCode}.`);
    }
    resetForm();
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6 flex items-start gap-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1261FF]/20 text-[#00C6E8]">
          <TicketPercent className="h-5 w-5" />
        </div>
        <div>
          <h2 className="font-display text-lg font-bold text-white">Coupons</h2>
          <p className="mt-0.5 text-xs text-[#94A3B8]">
            Create percentage or flat discount promotional codes stored locally for wholesale campaigns.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 space-y-4"
      >
        <h3 className="font-display text-sm font-bold text-white">
          {editingId ? 'Edit Coupon' : 'Create Coupon'}
        </h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
          <input
            type="text"
            required
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="CODE (e.g. BULK10)"
            className="rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 py-2 text-xs uppercase text-white focus:border-[#00C6E8] focus:outline-none"
          />
          <select
            value={discountType}
            onChange={(e) =>
              setDiscountType(e.target.value as 'percentage' | 'flat')
            }
            className="rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 py-2 text-xs text-white focus:border-[#00C6E8] focus:outline-none"
          >
            <option value="percentage">Percentage (%)</option>
            <option value="flat">Flat Amount (₹)</option>
          </select>
          <input
            type="number"
            min={1}
            value={discountValue}
            onChange={(e) =>
              setDiscountValue(Math.max(1, Number(e.target.value) || 1))
            }
            placeholder="Discount Value"
            className="rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 py-2 text-xs text-white focus:border-[#00C6E8] focus:outline-none"
          />
          <input
            type="number"
            min={0}
            value={minimumOrderValue}
            onChange={(e) =>
              setMinimumOrderValue(Math.max(0, Number(e.target.value) || 0))
            }
            placeholder="Min Order (₹)"
            className="rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 py-2 text-xs text-white focus:border-[#00C6E8] focus:outline-none"
          />
          <input
            type="date"
            value={expiryDate}
            onChange={(e) => setExpiryDate(e.target.value)}
            className="rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 py-2 text-xs text-white focus:border-[#00C6E8] focus:outline-none"
          />
        </div>
        <div className="flex gap-2">
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex min-h-[38px] items-center rounded-xl border border-[#1E2D47] bg-[#0D1729] px-4 text-xs font-semibold text-[#94A3B8]"
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#1261FF] px-4 text-xs font-semibold text-white hover:bg-[#1D6BFF]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{editingId ? 'Save Coupon' : 'Create Coupon'}</span>
          </button>
        </div>
      </form>

      <div className="space-y-3">
        {coupons.map((cpn) => (
          <div
            key={cpn.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#1E2D47] bg-[#101C32] p-4"
          >
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-lg border border-[#00C6E8]/40 bg-[#0D1729] px-2.5 py-0.5 font-mono text-xs font-bold text-[#00C6E8]">
                  {cpn.code}
                </span>
                <span className="text-xs font-semibold text-white">
                  {cpn.discountType === 'percentage'
                    ? `${cpn.discountValue}% OFF`
                    : `₹${cpn.discountValue} OFF`}
                </span>
              </div>
              <p className="mt-1 text-xs text-[#94A3B8]">
                Min order ₹{cpn.minimumOrderValue.toLocaleString('en-IN')} · Expires {cpn.expiryDate}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onChangeCoupons(
                    coupons.map((c) =>
                      c.id === cpn.id ? { ...c, isActive: !c.isActive } : c
                    )
                  )
                }
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                  cpn.isActive
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : 'bg-[#0D1729] text-[#94A3B8]'
                }`}
              >
                {cpn.isActive ? 'Active' : 'Paused'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingId(cpn.id);
                  setCode(cpn.code);
                  setDiscountType(cpn.discountType);
                  setDiscountValue(cpn.discountValue);
                  setMinimumOrderValue(cpn.minimumOrderValue);
                  setExpiryDate(cpn.expiryDate);
                }}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#1E2D47] bg-[#0D1729] text-[#00C6E8]"
              >
                <Edit3 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  onChangeCoupons(coupons.filter((c) => c.id !== cpn.id));
                  onNotify(`Deleted coupon ${cpn.code}.`);
                }}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#1E2D47] bg-[#0D1729] text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

interface ReportsAnalyticsPanelProps {
  orders: Order[];
  products: Product[];
  catalogues: Catalogue[];
}

export function ReportsAnalyticsPanel({
  orders,
  products,
  catalogues,
}: ReportsAnalyticsPanelProps) {
  const [activeReportTab, setActiveReportTab] = useState<
    'sales' | 'orders' | 'products' | 'catalogues' | 'customers' | 'revenue'
  >('sales');

  const totalRevenue = useMemo(
    () =>
      orders
        .filter((o) => o.orderStatus !== 'Rejected')
        .reduce((sum, o) => sum + o.grandTotal, 0),
    [orders]
  );

  const paidRevenue = useMemo(
    () =>
      orders
        .filter((o) => o.paymentStatus === 'Paid')
        .reduce((sum, o) => sum + o.grandTotal, 0),
    [orders]
  );

  const uniqueCustomers = useMemo(() => {
    const names = new Set(
      orders.map((o) => o.customer?.businessName || o.customer?.name || 'Guest')
    );
    return names.size;
  }, [orders]);

  const statusBars = useMemo(() => {
    const statuses = [
      'Completed',
      'Accepted',
      'Confirmed',
      'Unconfirmed',
      'Rejected',
    ] as const;
    return statuses.map((st) => ({
      label: st,
      count: orders.filter((o) => o.orderStatus === st).length,
    }));
  }, [orders]);

  const maxCount = Math.max(1, ...statusBars.map((b) => b.count));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1261FF]/20 text-[#00C6E8]">
            <BarChart3 className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              Reports
            </h2>
            <p className="mt-0.5 text-xs text-[#94A3B8]">
              Demo merchant analytics computed from your live local Orders, Catalogues, and Products records.
            </p>
          </div>
        </div>
        <span className="rounded-full border border-amber-500/35 bg-amber-950/30 px-3 py-1 text-[11px] font-semibold text-amber-200">
          Demo Workspace Analytics
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'sales', label: 'Sales Reports' },
            { id: 'orders', label: 'Order Reports' },
            { id: 'products', label: 'Product Performance' },
            { id: 'catalogues', label: 'Catalogue Performance' },
            { id: 'customers', label: 'Customer Activity' },
            { id: 'revenue', label: 'Revenue Summary' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveReportTab(tab.id)}
            className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
              activeReportTab === tab.id
                ? 'border-[#00C6E8] bg-[#1261FF]/20 text-white'
                : 'border-[#1E2D47] bg-[#101C32] text-[#94A3B8] hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-4">
          <p className="text-xs text-[#94A3B8]">Active Order Value</p>
          <p className="mt-1 font-display text-2xl font-bold text-white">
            ₹{totalRevenue.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-4">
          <p className="text-xs text-[#94A3B8]">Paid Collections</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#00C6E8]">
            ₹{paidRevenue.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-4">
          <p className="text-xs text-[#94A3B8]">Catalogues & Products</p>
          <p className="mt-1 font-display text-2xl font-bold text-white">
            {catalogues.length} / {products.length}
          </p>
        </div>
        <div className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-4">
          <p className="text-xs text-[#94A3B8]">Active Buyers</p>
          <p className="mt-1 font-display text-2xl font-bold text-emerald-400">
            {uniqueCustomers}
          </p>
        </div>
      </div>

      {/* Report Detail Card */}
      <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-sm font-bold text-white capitalize">
            {activeReportTab} Breakdown (Demo Analytics)
          </h3>
          <span className="text-xs text-[#94A3B8]">
            {orders.length} total orders analyzed
          </span>
        </div>

        {(activeReportTab === 'sales' ||
          activeReportTab === 'orders' ||
          activeReportTab === 'revenue') && (
          <div className="space-y-3">
            {statusBars.map((bar) => (
              <div key={bar.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-white">{bar.label}</span>
                  <span className="text-[#94A3B8]">{bar.count} orders</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#0D1729]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#1261FF] to-[#00C6E8]"
                    style={{
                      width: `${Math.max(6, Math.round((bar.count / maxCount) * 100))}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {activeReportTab === 'products' && (
          <div className="space-y-2">
            {products.slice(0, 6).map((prod) => (
              <div
                key={prod.id}
                className="flex items-center justify-between rounded-xl border border-[#1E2D47] bg-[#0D1729] px-4 py-2.5 text-xs"
              >
                <span className="font-semibold text-white">{prod.name}</span>
                <span className="text-[#00C6E8]">
                  ₹{prod.sellingPrice.toLocaleString('en-IN')} · Stock{' '}
                  {prod.stockQuantity ?? 0}
                </span>
              </div>
            ))}
          </div>
        )}

        {activeReportTab === 'catalogues' && (
          <div className="space-y-2">
            {catalogues.slice(0, 6).map((cat) => (
              <div
                key={cat.id}
                className="flex items-center justify-between rounded-xl border border-[#1E2D47] bg-[#0D1729] px-4 py-2.5 text-xs"
              >
                <span className="font-semibold text-white">{cat.name}</span>
                <span className="text-[#94A3B8]">
                  {cat.productCount} products · {cat.visitorCount} visits
                </span>
              </div>
            ))}
          </div>
        )}

        {activeReportTab === 'customers' && (
          <div className="space-y-2">
            {orders.slice(0, 6).map((ord) => (
              <div
                key={ord.id}
                className="flex items-center justify-between rounded-xl border border-[#1E2D47] bg-[#0D1729] px-4 py-2.5 text-xs"
              >
                <span className="font-semibold text-white">
                  {ord.customer.businessName || ord.customer.name}
                </span>
                <span className="text-[#00C6E8]">
                  #{ord.orderNumber} · ₹{ord.grandTotal.toLocaleString('en-IN')}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

interface MarketingTrackingPanelProps {
  channel: 'fb-pixel' | 'ga' | 'gsc';
  marketing: MarketingTrackingSettings;
  onSaveMarketing: (next: MarketingTrackingSettings) => void;
}

export function MarketingTrackingPanel({
  channel,
  marketing,
  onSaveMarketing,
}: MarketingTrackingPanelProps) {
  const [form, setForm] = useState<MarketingTrackingSettings>(marketing);

  useEffect(() => {
    setForm(marketing);
  }, [marketing]);

  const meta =
    channel === 'fb-pixel'
      ? {
          title: 'Facebook Pixel',
          subtitle: 'Meta Ads conversion & catalogue view tracking ID configuration.',
          label: 'Facebook Pixel ID',
          placeholder: 'e.g. 104829481029384',
          idVal: form.facebookPixelId,
          enabledVal: form.facebookPixelEnabled,
          onIdChange: (v: string) => setForm({ ...form, facebookPixelId: v }),
          onToggle: (v: boolean) =>
            setForm({ ...form, facebookPixelEnabled: v }),
        }
      : channel === 'ga'
        ? {
            title: 'Google Analytics',
            subtitle: 'GA4 Measurement ID configuration for storefront traffic.',
            label: 'Google Analytics Measurement ID (GA4)',
            placeholder: 'e.g. G-KIVOSELL01',
            idVal: form.googleAnalyticsId,
            enabledVal: form.googleAnalyticsEnabled,
            onIdChange: (v: string) =>
              setForm({ ...form, googleAnalyticsId: v }),
            onToggle: (v: boolean) =>
              setForm({ ...form, googleAnalyticsEnabled: v }),
          }
        : {
            title: 'Google Search Console',
            subtitle: 'Site ownership verification meta tag code.',
            label: 'Verification Code / Meta Content',
            placeholder: 'e.g. google-site-verification=sample12345',
            idVal: form.googleSearchConsoleCode,
            enabledVal: form.googleSearchConsoleEnabled,
            onIdChange: (v: string) =>
              setForm({ ...form, googleSearchConsoleCode: v }),
            onToggle: (v: boolean) =>
              setForm({ ...form, googleSearchConsoleEnabled: v }),
          };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSaveMarketing(form);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6 flex items-start gap-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1261FF]/20 text-[#00C6E8]">
          <Megaphone className="h-5 w-5" />
        </div>
        <div>
          <h2 className="font-display text-lg font-bold text-white">
            {meta.title}
          </h2>
          <p className="mt-0.5 text-xs text-[#94A3B8]">{meta.subtitle}</p>
        </div>
      </div>

      <div className="rounded-2xl border border-[#00C6E8]/35 bg-[#0D1729] p-4 text-xs text-[#94A3B8]">
        Local configuration only — external tracking scripts, live analytics APIs, and verification tokens are not injected or transmitted from this preview portal.
      </div>

      <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6 space-y-4">
        <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#1E2D47] bg-[#0D1729] px-4 py-3 text-xs font-semibold text-white">
          <span>Enable {meta.title} Tracking Preference</span>
          <input
            type="checkbox"
            checked={meta.enabledVal}
            onChange={(e) => meta.onToggle(e.target.checked)}
            className="h-4 w-4 accent-[#1261FF]"
          />
        </label>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
            {meta.label}
          </label>
          <input
            type="text"
            value={meta.idVal}
            onChange={(e) => meta.onIdChange(e.target.value)}
            placeholder={meta.placeholder}
            className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-sm text-white placeholder-[#64748B] focus:border-[#00C6E8] focus:outline-none"
          />
        </div>
      </section>

      <div className="flex justify-end">
        <button
          type="submit"
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#1261FF] px-5 text-sm font-semibold text-white hover:bg-[#1D6BFF]"
        >
          <Check className="h-4 w-4" />
          <span>Save {meta.title} Config</span>
        </button>
      </div>
    </form>
  );
}

interface WebhooksSettingsPanelProps {
  webhooks: WebhookConfig[];
  onChangeWebhooks: (next: WebhookConfig[]) => void;
  onNotify: (msg: string) => void;
}

const WEBHOOK_EVENTS: WebhookEventType[] = [
  'order.created',
  'order.confirmed',
  'order.completed',
  'product.updated',
  'catalogue.published',
];

export function WebhooksSettingsPanel({
  webhooks,
  onChangeWebhooks,
  onNotify,
}: WebhooksSettingsPanelProps) {
  const [name, setName] = useState('');
  const [endpointUrl, setEndpointUrl] = useState('');
  const [events, setEvents] = useState<WebhookEventType[]>(['order.created']);
  const [error, setError] = useState<string | null>(null);

  const toggleEvent = (ev: WebhookEventType) => {
    setEvents((prev) =>
      prev.includes(ev) ? prev.filter((item) => item !== ev) : [...prev, ev]
    );
  };

  const handleAddWebhook = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError('Webhook name is required.');
      return;
    }
    if (!isValidWebhookEndpointUrl(endpointUrl)) {
      setError('Endpoint URL must start with https:// or http://.');
      return;
    }
    if (events.length === 0) {
      setError('Select at least one webhook event.');
      return;
    }

    onChangeWebhooks([
      ...webhooks,
      {
        id: `wh-${Date.now()}`,
        name: name.trim(),
        endpointUrl: endpointUrl.trim(),
        events,
        isActive: true,
      },
    ]);
    onNotify(`Added webhook "${name.trim()}" locally.`);
    setName('');
    setEndpointUrl('');
    setEvents(['order.created']);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6 flex items-start gap-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1261FF]/20 text-[#00C6E8]">
          <Webhook className="h-5 w-5" />
        </div>
        <div>
          <h2 className="font-display text-lg font-bold text-white">Webhooks</h2>
          <p className="mt-0.5 text-xs text-[#94A3B8]">
            Manage local webhook endpoint configurations for ERP, warehouse, or CRM integration previews.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleAddWebhook}
        className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 space-y-4"
      >
        <h3 className="font-display text-sm font-bold text-white">
          Add Webhook Endpoint (UI Config)
        </h3>
        {error && (
          <p className="rounded-xl border border-rose-500/45 bg-rose-950/35 px-3 py-2 text-xs text-rose-200">
            {error}
          </p>
        )}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Webhook Name (e.g. Tally Dispatch Hook)"
            className="rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
          />
          <input
            type="url"
            value={endpointUrl}
            onChange={(e) => setEndpointUrl(e.target.value)}
            placeholder="https://example.com/webhooks/kivosell"
            className="rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {WEBHOOK_EVENTS.map((ev) => {
            const checked = events.includes(ev);
            return (
              <button
                key={ev}
                type="button"
                onClick={() => toggleEvent(ev)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-mono transition ${
                  checked
                    ? 'border-[#00C6E8] bg-[#1261FF]/20 text-white'
                    : 'border-[#1E2D47] bg-[#0D1729] text-[#94A3B8]'
                }`}
              >
                {ev}
              </button>
            );
          })}
        </div>
        <button
          type="submit"
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#1261FF] px-4 text-xs font-semibold text-white hover:bg-[#1D6BFF]"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add Webhook</span>
        </button>
      </form>

      <div className="space-y-3">
        {webhooks.map((wh) => (
          <div
            key={wh.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#1E2D47] bg-[#101C32] p-4"
          >
            <div className="space-y-1">
              <p className="text-sm font-bold text-white">{wh.name}</p>
              <p className="font-mono text-xs text-[#00C6E8]">
                {wh.endpointUrl}
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {wh.events.map((ev) => (
                  <span
                    key={ev}
                    className="rounded-md bg-[#0D1729] px-2 py-0.5 font-mono text-[11px] text-[#94A3B8]"
                  >
                    {ev}
                  </span>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onChangeWebhooks(
                    webhooks.map((item) =>
                      item.id === wh.id
                        ? { ...item, isActive: !item.isActive }
                        : item
                    )
                  )
                }
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                  wh.isActive
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : 'bg-[#0D1729] text-[#94A3B8]'
                }`}
              >
                {wh.isActive ? 'Active' : 'Disabled'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onChangeWebhooks(webhooks.filter((item) => item.id !== wh.id));
                  onNotify(`Removed webhook "${wh.name}".`);
                }}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#1E2D47] bg-[#0D1729] text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

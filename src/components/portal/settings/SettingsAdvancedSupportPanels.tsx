import {
  AlertTriangle,
  BookOpenCheck,
  Check,
  Code2,
  Coins,
  Copy,
  Crown,
  Gift,
  HelpCircle,
  Info,
  LifeBuoy,
  MessageSquarePlus,
  PlayCircle,
  RefreshCw,
  Search,
  Send,
  Sparkles,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { fetchOwnBillingOverview, type BillingOverview } from '../../../services/billingService';
import type {
  DeveloperApiSettings,
  MetalRateRecord,
  PlanTierId,
  SubscriptionPlanSettings,
  SupportFeedbackEntry,
} from '../../../types/accountSettings';

interface DeveloperApiPanelProps {
  developerApi: DeveloperApiSettings;
  onChangeDeveloperApi: (next: DeveloperApiSettings) => void;
  onNotify: (msg: string) => void;
}

export function DeveloperApiPanel({
  developerApi,
  onChangeDeveloperApi,
  onNotify,
}: DeveloperApiPanelProps) {
  const handleGenerateDemoKey = () => {
    const suffix = Math.random().toString(36).slice(2, 10);
    const nextKey = `kv_demo_pk_${suffix}`;
    onChangeDeveloperApi({ ...developerApi, placeholderKey: nextKey });
    onNotify('Generated a non-functional demo placeholder key.');
  };

  const handleCopyKey = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(developerApi.placeholderKey);
      }
      onNotify('Copied demo key placeholder.');
    } catch {
      onNotify(developerApi.placeholderKey);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6 flex items-start gap-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1261FF]/20 text-[#00C6E8]">
          <Code2 className="h-5 w-5" />
        </div>
        <div>
          <h2 className="font-display text-lg font-bold text-white">
            Developer API
          </h2>
          <p className="mt-0.5 text-xs text-[#94A3B8]">
            API documentation preview, permission scopes, and sample key UI for developer integrations.
          </p>
        </div>
      </div>

      <div className="flex items-start gap-3 rounded-2xl border border-amber-500/40 bg-amber-950/25 p-4 text-xs text-amber-200">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
        <p>
          Developer API Preview Only — No live REST API endpoints, active tokens, or real developer credentials are provisioned by this interface.
        </p>
      </div>

      <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#94A3B8]">
              Demo API Key Placeholder
            </p>
            <p className="mt-1 font-mono text-sm font-bold text-[#00C6E8]">
              {developerApi.placeholderKey}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleCopyKey}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 text-xs font-semibold text-white"
            >
              <Copy className="h-3.5 w-3.5 text-[#00C6E8]" />
              <span>Copy</span>
            </button>
            <button
              type="button"
              onClick={handleGenerateDemoKey}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#1261FF] px-3.5 text-xs font-semibold text-white hover:bg-[#1D6BFF]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Generate Demo Key</span>
            </button>
          </div>
        </div>

        <div className="space-y-2 pt-2">
          <p className="text-xs font-semibold text-[#94A3B8]">
            API Scope Preferences
          </p>
          {(
            [
              { key: 'readCatalogues', label: 'catalogues:read' },
              { key: 'readProducts', label: 'products:read' },
              { key: 'readOrders', label: 'orders:read' },
              { key: 'manageOrders', label: 'orders:write' },
            ] as const
          ).map((scope) => (
            <label
              key={scope.key}
              className="flex cursor-pointer items-center justify-between rounded-xl border border-[#1E2D47] bg-[#0D1729] px-4 py-2.5 text-xs font-mono text-white"
            >
              <span>{scope.label}</span>
              <input
                type="checkbox"
                checked={developerApi.permissions[scope.key]}
                onChange={(e) =>
                  onChangeDeveloperApi({
                    ...developerApi,
                    permissions: {
                      ...developerApi.permissions,
                      [scope.key]: e.target.checked,
                    },
                  })
                }
                className="h-4 w-4 accent-[#1261FF]"
              />
            </label>
          ))}
        </div>

        <div className="rounded-xl border border-[#1E2D47] bg-[#0D1729] p-4 space-y-1.5 text-xs">
          <p className="font-bold text-white">Sample API Reference Endpoints</p>
          <p className="font-mono text-[#94A3B8]">
            GET /v1/merchant/catalogues · Returns published wholesale catalogues
          </p>
          <p className="font-mono text-[#94A3B8]">
            GET /v1/merchant/orders · Lists B2B customer orders & status history
          </p>
          <p className="text-[11px] text-[#00C6E8]">
            Docs Reference: {developerApi.docsUrlPlaceholder}
          </p>
        </div>
      </section>
    </div>
  );
}

interface MetalRatesPanelProps {
  metalRates: MetalRateRecord[];
  onChangeMetalRates: (next: MetalRateRecord[]) => void;
  onNotify: (msg: string) => void;
}

export function MetalRatesPanel({
  metalRates,
  onChangeMetalRates,
  onNotify,
}: MetalRatesPanelProps) {
  const [drafts, setDrafts] = useState<MetalRateRecord[]>(metalRates);

  const updateRate = (id: string, nextVal: number) => {
    setDrafts((prev) =>
      prev.map((m) =>
        m.id === id
          ? {
              ...m,
              ratePerGramInr: Math.max(0, nextVal),
              lastUpdated: `Updated locally · ${new Date().toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })}`,
            }
          : m
      )
    );
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6 flex items-start gap-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1261FF]/20 text-[#00C6E8]">
          <Coins className="h-5 w-5" />
        </div>
        <div>
          <h2 className="font-display text-lg font-bold text-white">
            Metal Rates
          </h2>
          <p className="mt-0.5 text-xs text-[#94A3B8]">
            Maintain editable sample bullion reference rates for jewellery and precious-metal catalogues.
          </p>
        </div>
      </div>

      <div className="flex items-start gap-3 rounded-2xl border border-amber-500/40 bg-amber-950/25 p-4 text-xs text-amber-200">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
        <p>
          Sample Reference Rates Only — Rates are manually edited and stored locally. They are not fetched from live bullion markets.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {drafts.map((item) => (
          <div
            key={item.id}
            className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-white">
                {item.metal}
              </h3>
              <span className="rounded-lg bg-[#0D1729] px-2.5 py-0.5 text-[11px] font-semibold text-[#00C6E8]">
                {item.purity}
              </span>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#94A3B8]">
                Rate (₹ {item.unitLabel})
              </label>
              <input
                type="number"
                min={0}
                value={item.ratePerGramInr}
                onChange={(e) =>
                  updateRate(item.id, Number(e.target.value) || 0)
                }
                className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2 text-base font-bold text-white focus:border-[#00C6E8] focus:outline-none"
              />
            </div>
            <p className="text-[11px] text-[#64748B]">{item.lastUpdated}</p>
          </div>
        ))}
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => {
            onChangeMetalRates(drafts);
            onNotify('Saved sample metal rates locally.');
          }}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#1261FF] px-5 text-sm font-semibold text-white hover:bg-[#1D6BFF]"
        >
          <Check className="h-4 w-4" />
          <span>Save Sample Metal Rates</span>
        </button>
      </div>
    </div>
  );
}

interface PlansAndBillingPanelProps {
  subscription: SubscriptionPlanSettings;
  catalogueCount: number;
  productCount: number;
  teamCount: number;
  onNotify: (msg: string) => void;
}

const PLANS: Array<{
  id: PlanTierId;
  name: string;
  monthlyPrice: string;
  annualPrice: string;
  catLimit: number;
  prodLimit: number;
  teamLimit: number;
  features: string[];
}> = [
  {
    id: 'free',
    name: 'Free',
    monthlyPrice: '₹0',
    annualPrice: '₹0',
    catLimit: 5,
    prodLimit: 50,
    teamLimit: 1,
    features: ['5 Catalogues', '50 Products', 'Standard Storefront Theme'],
  },
  {
    id: 'starter',
    name: 'Starter',
    monthlyPrice: '₹799/mo',
    annualPrice: '₹649/mo',
    catLimit: 25,
    prodLimit: 500,
    teamLimit: 5,
    features: ['25 Catalogues', '500 Products', '5 Team Members', 'Custom Domain UI'],
  },
  {
    id: 'business',
    name: 'Business',
    monthlyPrice: '₹1,999/mo',
    annualPrice: '₹1,599/mo',
    catLimit: 100,
    prodLimit: 2500,
    teamLimit: 15,
    features: ['100 Catalogues', '2,500 Products', 'Customer Groups & Coupons'],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    monthlyPrice: '₹4,999/mo',
    annualPrice: '₹3,999/mo',
    catLimit: 500,
    prodLimit: 25000,
    teamLimit: 50,
    features: ['500 Catalogues', '25,000 Products', 'Dedicated Support UI'],
  },
];

export function PlansAndBillingPanel({
  subscription,
  catalogueCount,
  productCount,
  teamCount,
  onChangeSubscription,
  onNotify,
}: PlansAndBillingPanelProps) {
  const [billing, setBilling] = useState<BillingOverview | null>(null);
  const [billingLoading, setBillingLoading] = useState(true);
  const [billingError, setBillingError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setBillingLoading(true);
    fetchOwnBillingOverview().then((result) => {
      if (!active) return;
      setBillingLoading(false);
      if (!result.ok) {
        setBillingError(result.error || 'Unable to load billing records.');
        return;
      }
      setBilling(result.overview);
      setBillingError(null);
    });
    return () => {
      active = false;
    };
  }, []);

  const activePlan =
    PLANS.find((p) => p.id === subscription.currentPlanId) ?? PLANS[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1261FF]/20 text-[#00C6E8]">
            <Crown className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              Plans and Billing
            </h2>
            <p className="mt-0.5 text-xs text-[#94A3B8]">
              Live subscription and payment records are read from your company account. Plan prices below are display previews only.
            </p>
          </div>
        </div>

        <div className="inline-flex rounded-xl border border-[#1E2D47] bg-[#0D1729] p-1 text-xs">
          {(['monthly', 'annual'] as const).map((cycle) => (
            <button
              key={cycle}
              type="button"
              onClick={() => onNotify('Billing cycle is a display preview only. No subscription change was made.')}
              className={`rounded-lg px-3 py-1.5 font-semibold capitalize ${
                subscription.billingCycle === cycle
                  ? 'bg-[#1261FF] text-white'
                  : 'text-[#94A3B8]'
              }`}
            >
              {cycle}
            </button>
          ))}
        </div>
      </div>

      <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-sm font-bold text-white">Live billing account</h3>
          <button
            type="button"
            onClick={() => {
              setBillingLoading(true);
              fetchOwnBillingOverview().then((result) => {
                setBillingLoading(false);
                if (result.ok) {
                  setBilling(result.overview);
                  setBillingError(null);
                } else {
                  setBillingError(result.error || 'Unable to refresh billing records.');
                }
              });
            }}
            className="rounded-lg border border-[#1E2D47] px-3 py-1.5 text-xs font-semibold text-[#00C6E8]"
          >
            Refresh records
          </button>
        </div>
        {billingLoading ? (
          <p className="text-xs text-[#94A3B8]">Loading billing records from Supabase…</p>
        ) : billingError ? (
          <p role="alert" className="text-xs text-amber-300">{billingError}</p>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-[#0D1729] p-3">
                <p className="text-[11px] text-[#94A3B8]">Subscription</p>
                <p className="mt-1 text-sm font-bold text-white">{billing?.subscription?.status ?? 'No subscription record'}</p>
              </div>
              <div className="rounded-xl bg-[#0D1729] p-3">
                <p className="text-[11px] text-[#94A3B8]">Billing provider</p>
                <p className="mt-1 text-sm font-bold text-white">{billing?.subscription?.billing_provider ?? '—'}</p>
              </div>
              <div className="rounded-xl bg-[#0D1729] p-3">
                <p className="text-[11px] text-[#94A3B8]">Current period ends</p>
                <p className="mt-1 text-sm font-bold text-white">{billing?.subscription?.current_period_end ? new Date(billing.subscription.current_period_end).toLocaleDateString() : '—'}</p>
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-xs font-semibold text-white">Recent transactions</p>
              {billing?.transactions.length ? billing.transactions.map((item) => (
                <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 py-2 text-xs">
                  <div>
                    <p className="font-semibold text-white">{item.provider} · {item.status}</p>
                    <p className="mt-0.5 text-[#94A3B8]">{new Date(item.created_at).toLocaleString()}</p>
                  </div>
                  <span className="font-bold text-white">{item.currency} {Number(item.amount).toLocaleString()}</span>
                  {item.receipt_url && <a href={item.receipt_url} target="_blank" rel="noreferrer" className="text-[#00C6E8] underline">Receipt</a>}
                </div>
              )) : (
                <p className="rounded-xl bg-[#0D1729] p-3 text-xs text-[#94A3B8]">No billing transactions are recorded for this company yet.</p>
              )}
            </div>
          </>
        )}
      </section>

      {/* Usage Meters */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          { label: 'Catalogues Used', used: catalogueCount, limit: activePlan.catLimit },
          { label: 'Products Used', used: productCount, limit: activePlan.prodLimit },
          { label: 'Team Seats', used: teamCount, limit: activePlan.teamLimit },
        ].map((meter) => (
          <div
            key={meter.label}
            className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-4 space-y-2"
          >
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#94A3B8]">{meter.label}</span>
              <span className="font-bold text-white">
                {meter.used} / {meter.limit}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-[#0D1729]">
              <div
                className="h-full rounded-full bg-[#00C6E8]"
                style={{
                  width: `${Math.min(100, Math.round((meter.used / Math.max(1, meter.limit)) * 100))}%`,
                }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {PLANS.map((plan) => {
          const isCurrent = subscription.currentPlanId === plan.id;
          return (
            <div
              key={plan.id}
              className={`flex flex-col justify-between rounded-2xl border p-5 space-y-4 ${
                isCurrent
                  ? 'border-[#00C6E8] bg-[#1261FF]/15'
                  : 'border-[#1E2D47] bg-[#101C32]'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-bold text-white">
                    {plan.name}
                  </h3>
                  {isCurrent && (
                    <span className="rounded-md bg-[#00C6E8]/20 px-2 py-0.5 text-[11px] font-bold text-[#00C6E8]">
                      Current
                    </span>
                  )}
                </div>
                <p className="font-display text-xl font-bold text-white">
                  {subscription.billingCycle === 'monthly'
                    ? plan.monthlyPrice
                    : plan.annualPrice}
                </p>
                <ul className="space-y-1.5 pt-2 text-xs text-[#94A3B8]">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-center gap-1.5">
                      <Check className="h-3.5 w-3.5 text-[#00C6E8]" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                disabled
                title="Plan checkout is not connected yet."
                className="inline-flex min-h-[38px] w-full items-center justify-center rounded-xl bg-[#0D1729] text-xs font-semibold text-[#64748B] cursor-not-allowed"
              >
                {isCurrent ? 'Selected Preview' : 'Checkout unavailable'}
              </button>
            </div>
          );
        })}
      </div>

  </div>
  );
}

interface SupportAndMorePanelProps {
  subNavId:
    | 'set-demo'
    | 'set-refer'
    | 'set-knowledge-center'
    | 'set-help-support'
    | 'set-about'
    | 'set-feedback';
  businessName: string;
  entries: SupportFeedbackEntry[];
  onAddEntry: (entry: SupportFeedbackEntry) => void;
  onNotify: (msg: string) => void;
}

const KNOWLEDGE_ARTICLES = [
  {
    id: 'kb-1',
    title: 'Publishing Your First Wholesale Catalogue',
    category: 'Catalogues',
    summary:
      'Create a catalogue, assign MOQ products, toggle Published status, and generate a public share link.',
  },
  {
    id: 'kb-2',
    title: 'Configuring Product Variants & Bulk Carton Quantities',
    category: 'Products',
    summary:
      'Set size, colour, or capacity variants with independent wholesale prices inside the Products workspace.',
  },
  {
    id: 'kb-3',
    title: 'Managing Order Lifecycle & Dispatch Status',
    category: 'Orders',
    summary:
      'Move incoming buyer enquiries from Unconfirmed through Confirmed, Accepted, and Completed with full audit history.',
  },
  {
    id: 'kb-4',
    title: 'Customizing Storefront Themes, Header Menus & Footer',
    category: 'Store Management',
    summary:
      'Switch between 5 storefront presets, rearrange homepage sections, and preview changes before publishing.',
  },
];

export function SupportAndMorePanel({
  subNavId,
  businessName,
  entries,
  onAddEntry,
  onNotify,
}: SupportAndMorePanelProps) {
  const [kbQuery, setKbQuery] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [activeWalkthrough, setActiveWalkthrough] = useState<number | null>(null);

  const walkthroughs = [
    { title: 'Verify Company Details & Store Logo', instructions: ['Open Company Details from Account Settings.', 'Enter your business name, contact number, address and GST details.', 'Upload your business logo, then save the company profile.'] },
    { title: 'Create Wholesale Catalogues & Add Products', instructions: ['Open Catalogues and create a catalogue with a clear title.', 'Add products with photos, wholesale prices, SKU and minimum order quantity.', 'Review the catalogue and publish it when the details are ready.'] },
    { title: 'Choose a Storefront Theme & Publish', instructions: ['Open Store Builder and choose a theme that suits your business.', 'Customize the storefront profile, sections, navigation and contact details.', 'Preview the storefront, then use Publish when you are ready to make it public.'] },
    { title: 'Process Buyer Orders & Review Reports', instructions: ['Open Orders to review incoming buyer enquiries and order details.', 'Update each order through the available status workflow as it is processed.', 'Open Reports to review order and sales activity for your workspace.'] },
  ];

  const referralCode = `KIVO-${businessName.replace(/[^A-Za-z0-9]/g, '').slice(0, 5).toUpperCase() || 'TRADE'}-26`;
  const referralUrl = `https://kivosell.store/refer/${referralCode}`;

  const handleCopyReferral = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(referralUrl);
      }
      onNotify('Copied referral invite link.');
    } catch {
      onNotify(referralUrl);
    }
  };

  const handleSubmitForm = (
    e: FormEvent,
    type: SupportFeedbackEntry['type']
  ) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    onAddEntry({
      id: `sup-${Date.now()}`,
      type,
      subject: subject.trim(),
      message: message.trim(),
      createdAt: new Date().toISOString(),
    });
    setSubject('');
    setMessage('');
    onNotify(
      type === 'feedback'
        ? 'Thank you — feedback saved to your local log.'
        : 'Support request recorded locally.'
    );
  };

  if (subNavId === 'set-demo') {
    const selectedWalkthrough = activeWalkthrough === null ? null : walkthroughs[activeWalkthrough];
    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-6 flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1261FF]/20 text-[#00C6E8]"><PlayCircle className="h-5 w-5" /></div>
          <div><h2 className="font-display text-lg font-bold text-white">Product Demo</h2><p className="mt-0.5 text-xs text-[#94A3B8]">Follow these interactive, step-by-step guides to set up your KivoSell merchant storefront.</p></div>
        </div>
        {selectedWalkthrough ? (
          <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-xs font-semibold text-[#00C6E8]">Step {activeWalkthrough! + 1} of {walkthroughs.length}</span><button type="button" onClick={() => setActiveWalkthrough(null)} className="text-xs font-semibold text-[#94A3B8] hover:text-white">All walkthroughs</button></div>
            <h3 className="font-display text-lg font-bold text-white">{selectedWalkthrough.title}</h3>
            <ol className="space-y-3">{selectedWalkthrough.instructions.map((instruction,index)=><li key={instruction} className="flex items-start gap-3 rounded-xl border border-[#1E2D47] bg-[#0D1729] p-4"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1261FF]/20 text-xs font-bold text-[#00C6E8]">{index+1}</span><p className="text-sm leading-6 text-[#CBD5E1]">{instruction}</p></li>)}</ol>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1E2D47] pt-4">
              <button type="button" disabled={activeWalkthrough === 0} onClick={() => setActiveWalkthrough(current => current === null ? null : Math.max(0,current-1))} className="min-h-[38px] rounded-xl border border-[#1E2D47] px-4 text-xs font-semibold text-[#94A3B8] disabled:opacity-40">Previous</button>
              {activeWalkthrough! < walkthroughs.length-1 ? <button type="button" onClick={() => setActiveWalkthrough(current => current === null ? null : Math.min(walkthroughs.length-1,current+1))} className="min-h-[38px] rounded-xl bg-[#1261FF] px-5 text-xs font-semibold text-white">Next walkthrough</button> : <button type="button" onClick={() => {setActiveWalkthrough(null);onNotify('You completed the KivoSell setup walkthrough.');}} className="min-h-[38px] rounded-xl bg-[#1261FF] px-5 text-xs font-semibold text-white">Finish walkthrough</button>}
            </div>
          </section>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">{walkthroughs.map((walkthrough,index)=><button key={walkthrough.title} type="button" onClick={()=>setActiveWalkthrough(index)} className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 text-left transition-colors hover:border-[#00C6E8]/60"><div className="flex items-center gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1261FF]/20 text-[#00C6E8]"><Sparkles className="h-4 w-4" /></span><span className="text-xs font-semibold text-[#00C6E8]">Step {index+1} of 4</span></div><p className="mt-3 text-sm font-semibold text-white">{walkthrough.title}</p><p className="mt-2 text-xs text-[#94A3B8]">Open guided instructions</p></button>)}</div>
        )}
      </div>
    );
  }

  if (subNavId === 'set-refer') {
    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-6 flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1261FF]/20 text-[#00C6E8]">
            <Gift className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              Refer a Friend
            </h2>
            <p className="mt-0.5 text-xs text-[#94A3B8]">
              Share your merchant invite code with fellow manufacturers, wholesalers, and distributors.
            </p>
          </div>
        </div>
        <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-6 space-y-4">
          <div className="rounded-xl border border-[#1E2D47] bg-[#0D1729] p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs text-[#94A3B8]">Your Referral Link (Demo)</p>
              <p className="mt-1 font-mono text-sm font-bold text-[#00C6E8]">
                {referralUrl}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyReferral}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#1261FF] px-4 text-xs font-semibold text-white"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>Copy Invite Link</span>
            </button>
          </div>
        </section>
      </div>
    );
  }

  if (subNavId === 'set-knowledge-center') {
    const filtered = KNOWLEDGE_ARTICLES.filter(
      (a) =>
        a.title.toLowerCase().includes(kbQuery.toLowerCase()) ||
        a.summary.toLowerCase().includes(kbQuery.toLowerCase())
    );
    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-6 flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1261FF]/20 text-[#00C6E8]">
            <BookOpenCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              Knowledge Center
            </h2>
            <p className="mt-0.5 text-xs text-[#94A3B8]">
              Search step-by-step merchant guides for KivoSell Web Portal workflows.
            </p>
          </div>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
          <input
            type="text"
            value={kbQuery}
            onChange={(e) => setKbQuery(e.target.value)}
            placeholder="Search merchant guides..."
            className="w-full rounded-xl border border-[#1E2D47] bg-[#101C32] py-2.5 pl-10 pr-4 text-sm text-white placeholder-[#64748B] focus:border-[#00C6E8] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((art) => (
            <div
              key={art.id}
              className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 space-y-2"
            >
              <span className="rounded-md bg-[#0D1729] px-2.5 py-0.5 text-[11px] font-semibold text-[#00C6E8]">
                {art.category}
              </span>
              <h3 className="font-display text-sm font-bold text-white">
                {art.title}
              </h3>
              <p className="text-xs text-[#94A3B8]">{art.summary}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (subNavId === 'set-about') {
    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-6 flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1261FF]/20 text-[#00C6E8]">
            <Info className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              About KivoSell
            </h2>
            <p className="mt-0.5 text-xs text-[#94A3B8]">
              Smart Digital Catalogue & Wholesale Business Management Platform.
            </p>
          </div>
        </div>
        <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-6 space-y-3 text-xs text-[#94A3B8]">
          <p className="text-sm font-bold text-white">
            KivoSell Merchant Web Portal · Workspace Edition
          </p>
          <p>
            Built for Indian manufacturers, wholesalers, and distributors to manage digital catalogues, bulk MOQ product pricing, customer enquiries, and branded web storefronts from one unified workspace.
          </p>
          <p className="text-[#00C6E8]">
            Active Business Workspace: {businessName}
          </p>
        </section>
      </div>
    );
  }

  const isFeedback = subNavId === 'set-feedback';
  const entryType: SupportFeedbackEntry['type'] = isFeedback
    ? 'feedback'
    : 'support';
  const matchingEntries = entries.filter((item) => item.type === entryType);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-6 flex items-start gap-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1261FF]/20 text-[#00C6E8]">
          {isFeedback ? (
            <MessageSquarePlus className="h-5 w-5" />
          ) : (
            <LifeBuoy className="h-5 w-5" />
          )}
        </div>
        <div>
          <h2 className="font-display text-lg font-bold text-white">
            {isFeedback ? 'Suggestions and Feedback' : 'Help and Support'}
          </h2>
          <p className="mt-0.5 text-xs text-[#94A3B8]">
            {isFeedback
              ? 'Share feature ideas or workflow improvements for KivoSell.'
              : 'Submit a merchant support question (saved locally in this demo workspace).'}
          </p>
        </div>
      </div>

      <form
        onSubmit={(e) => handleSubmitForm(e, entryType)}
        className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-6 space-y-4"
      >
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
            Subject
          </label>
          <input
            type="text"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder={
              isFeedback
                ? 'e.g. Bulk WhatsApp invoice PDF template'
                : 'e.g. Need help setting minimum order amounts'
            }
            className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
            Details
          </label>
          <textarea
            rows={4}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Write your message..."
            className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#1261FF] px-5 text-xs font-semibold text-white hover:bg-[#1D6BFF]"
        >
          <Send className="h-3.5 w-3.5" />
          <span>{isFeedback ? 'Submit Feedback' : 'Log Support Ticket'}</span>
        </button>
      </form>

      {matchingEntries.length > 0 && (
        <div className="space-y-2.5">
          <p className="text-xs font-bold uppercase tracking-wider text-[#94A3B8]">
            Submitted Locally ({matchingEntries.length})
          </p>
          {matchingEntries.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-4 space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold text-white">{item.subject}</p>
                <span className="inline-flex items-center gap-1 text-[11px] text-[#00C6E8]">
                  <HelpCircle className="h-3 w-3" />
                  <span>Recorded</span>
                </span>
              </div>
              <p className="text-xs text-[#94A3B8]">{item.message}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Boxes,
  Check,
  Download,
  Languages,
  Lock,
  Settings,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import type {
  CataloguePreferencesSettings,
  CheckoutSettings,
  GeneralSettings,
  InventorySettings,
  LanguageCode,
  LanguageSettings,
  OutOfStockHandling,
  PrivacySettings,
  ProductSortOrder,
} from '../../../types/accountSettings';
import type { Product } from '../../../types/portal';

interface GeneralSettingsPanelProps {
  general: GeneralSettings;
  onSaveGeneral: (next: GeneralSettings) => void;
}

export function GeneralSettingsPanel({
  general,
  onSaveGeneral,
}: GeneralSettingsPanelProps) {
  const [form, setForm] = useState<GeneralSettings>(general);

  useEffect(() => {
    setForm(general);
  }, [general]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSaveGeneral(form);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6 flex items-start gap-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1261FF]/20 text-[#00C6E8]">
          <Settings className="h-5 w-5" />
        </div>
        <div>
          <h2 className="font-display text-lg font-bold text-white">
            General Settings
          </h2>
          <p className="mt-0.5 text-xs text-[#94A3B8]">
            Set store timezone, currency display, date format, and availability status.
          </p>
        </div>
      </div>

      <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6 space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
              Business Time Zone
            </label>
            <select
              value={form.timezone}
              onChange={(e) => setForm({ ...form, timezone: e.target.value })}
              className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
            >
              <option value="Asia/Kolkata (IST · UTC+05:30)">
                Asia/Kolkata (IST · UTC+05:30)
              </option>
              <option value="Asia/Dubai (GST · UTC+04:00)">
                Asia/Dubai (GST · UTC+04:00)
              </option>
              <option value="Europe/London (GMT · UTC+00:00)">
                Europe/London (GMT · UTC+00:00)
              </option>
              <option value="America/New_York (EST · UTC-05:00)">
                America/New_York (EST · UTC-05:00)
              </option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
              Date Format
            </label>
            <select
              value={form.dateFormat}
              onChange={(e) =>
                setForm({
                  ...form,
                  dateFormat: e.target.value as GeneralSettings['dateFormat'],
                })
              }
              className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
            >
              <option value="DD/MM/YYYY">DD/MM/YYYY</option>
              <option value="MM/DD/YYYY">MM/DD/YYYY</option>
              <option value="YYYY-MM-DD">YYYY-MM-DD</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
              Currency Display
            </label>
            <select
              value={form.currencyDisplay}
              onChange={(e) =>
                setForm({
                  ...form,
                  currencyDisplay: e.target
                    .value as GeneralSettings['currencyDisplay'],
                })
              }
              className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
            >
              <option value="INR (₹)">INR (₹)</option>
              <option value="USD ($)">USD ($)</option>
              <option value="EUR (€)">EUR (€)</option>
              <option value="GBP (£)">GBP (£)</option>
              <option value="AED (د.إ)">AED (د.إ)</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
              Store Availability
            </label>
            <select
              value={form.storeAvailability}
              onChange={(e) =>
                setForm({
                  ...form,
                  storeAvailability: e.target
                    .value as GeneralSettings['storeAvailability'],
                })
              }
              className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
            >
              <option value="open">Open for Orders & Enquiries</option>
              <option value="temporarily-paused">
                Temporarily Paused (Catalog View Only)
              </option>
            </select>
          </div>
        </div>

        <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#1E2D47] bg-[#0D1729] px-4 py-3 text-xs font-semibold text-white">
          <span>Storefront Maintenance Mode Banner (Preview UI)</span>
          <input
            type="checkbox"
            checked={form.maintenanceMode}
            onChange={(e) =>
              setForm({ ...form, maintenanceMode: e.target.checked })
            }
            className="h-4 w-4 accent-[#1261FF]"
          />
        </label>

        {form.maintenanceMode && (
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
              Maintenance Notice Message
            </label>
            <input
              type="text"
              value={form.maintenanceMessage}
              onChange={(e) =>
                setForm({ ...form, maintenanceMessage: e.target.value })
              }
              className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
            />
          </div>
        )}
      </section>

      <div className="flex justify-end">
        <button
          type="submit"
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#1261FF] px-5 text-sm font-semibold text-white hover:bg-[#1D6BFF]"
        >
          <Check className="h-4 w-4" />
          <span>Save General Settings</span>
        </button>
      </div>
    </form>
  );
}

interface CatalogueSettingsPanelProps {
  preferences: CataloguePreferencesSettings;
  isLoading?: boolean;
  isSaving?: boolean;
  errorMessage?: string | null;
  onRetry?: () => void;
  onSavePreferences: (next: CataloguePreferencesSettings) => void;
}

export function CatalogueSettingsPanel({
  preferences,
  isLoading = false,
  isSaving = false,
  errorMessage = null,
  onRetry,
  onSavePreferences,
}: CatalogueSettingsPanelProps) {
  const [form, setForm] = useState<CataloguePreferencesSettings>(preferences);

  useEffect(() => {
    setForm(preferences);
  }, [preferences]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isLoading || isSaving) return;
    onSavePreferences(form);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6 flex items-start gap-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1261FF]/20 text-[#00C6E8]">
          <BookOpen className="h-5 w-5" />
        </div>
        <div>
          <h2 className="font-display text-lg font-bold text-white">
            Catalogue Settings
          </h2>
          <p className="mt-0.5 text-xs text-[#94A3B8]">
            Set default catalogue layout, pagination, sorting, and price visibility preferences synced with your storefront.
          </p>
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs sm:text-sm text-rose-200"
        >
          <span className="min-w-0 flex-1">{errorMessage}</span>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="rounded-lg border border-rose-400/40 bg-rose-500/15 px-3 py-1 text-xs font-semibold text-white hover:bg-rose-500/25"
            >
              Retry
            </button>
          )}
        </div>
      )}

      <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6 space-y-4">
        {isLoading ? (
          <div className="space-y-3 py-2" aria-busy="true">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="h-14 animate-pulse rounded-xl bg-[#0D1729]" />
              <div className="h-14 animate-pulse rounded-xl bg-[#0D1729]" />
              <div className="h-14 animate-pulse rounded-xl bg-[#0D1729]" />
              <div className="h-14 animate-pulse rounded-xl bg-[#0D1729]" />
            </div>
            <div className="h-12 animate-pulse rounded-xl bg-[#0D1729]" />
            <div className="h-12 animate-pulse rounded-xl bg-[#0D1729]" />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
                  Default Catalogue Layout
                </label>
                <select
                  value={form.defaultLayout}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      defaultLayout: e.target.value as 'grid' | 'list',
                    })
                  }
                  className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                >
                  <option value="grid">Grid View</option>
                  <option value="list">List View</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
                  Products Per Page
                </label>
                <select
                  value={form.productsPerPage}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      productsPerPage: Number(e.target.value) || 24,
                    })
                  }
                  className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                >
                  <option value={12}>12 Products</option>
                  <option value={24}>24 Products</option>
                  <option value={48}>48 Products</option>
                  <option value={96}>96 Products</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
                  Catalogue Visibility Default
                </label>
                <select
                  value={form.defaultVisibility}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      defaultVisibility: e.target.value as 'published' | 'draft',
                    })
                  }
                  className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                >
                  <option value="published">Published to Storefront</option>
                  <option value="draft">Draft (Merchant Only)</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
                  Default Product Sorting
                </label>
                <select
                  value={form.productSorting}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      productSorting: e.target.value as ProductSortOrder,
                    })
                  }
                  className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                >
                  <option value="newest">Newest Added First</option>
                  <option value="price-low-high">Price: Low to High</option>
                  <option value="price-high-low">Price: High to Low</option>
                  <option value="name-az">Alphabetical (A–Z)</option>
                </select>
              </div>
            </div>

            <div className="space-y-2.5 pt-2">
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#1E2D47] bg-[#0D1729] px-4 py-3 text-xs font-semibold text-white">
                <span>Display Product Count on Storefront Catalogues</span>
                <input
                  type="checkbox"
                  checked={form.displayProductCount}
                  onChange={(e) =>
                    setForm({ ...form, displayProductCount: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#1261FF]"
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#1E2D47] bg-[#0D1729] px-4 py-3 text-xs font-semibold text-white">
                <span>Display Wholesale Prices Publicly</span>
                <input
                  type="checkbox"
                  checked={form.displayProductPrices}
                  onChange={(e) =>
                    setForm({ ...form, displayProductPrices: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#1261FF]"
                />
              </label>
            </div>
          </>
        )}
      </section>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isLoading || isSaving}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#1261FF] px-5 text-sm font-semibold text-white hover:bg-[#1D6BFF] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Check className="h-4 w-4" />
          <span>{isSaving ? 'Saving...' : 'Save & Sync Storefront Display'}</span>
        </button>
      </div>
    </form>
  );
}

interface LanguageSettingsPanelProps {
  language: LanguageSettings;
  onSaveLanguage: (next: LanguageSettings) => void;
}

const LANGUAGE_OPTIONS: Array<{
  code: LanguageCode;
  label: string;
  nativeLabel: string;
  sampleHeading: string;
  sampleCta: string;
}> = [
  {
    code: 'en',
    label: 'English',
    nativeLabel: 'English (Default)',
    sampleHeading: 'Browse Wholesale Catalogues',
    sampleCta: 'Request Bulk Quote',
  },
  {
    code: 'hi',
    label: 'Hindi',
    nativeLabel: 'हिन्दी',
    sampleHeading: 'होलसेल कैटलॉग देखें',
    sampleCta: 'थोक ऑर्डर भेजें',
  },
  {
    code: 'es',
    label: 'Spanish',
    nativeLabel: 'Español',
    sampleHeading: 'Explorar Catálogos Mayoristas',
    sampleCta: 'Solicitar Cotización',
  },
  {
    code: 'fr',
    label: 'French',
    nativeLabel: 'Français',
    sampleHeading: 'Parcourir les Catalogues Pro',
    sampleCta: 'Demander un Devis',
  },
  {
    code: 'ar',
    label: 'Arabic',
    nativeLabel: 'العربية',
    sampleHeading: 'تصفح كتالوجات الجملة',
    sampleCta: 'طلب عرض أسعار',
  },
];

export function LanguageSettingsPanel({
  language,
  onSaveLanguage,
}: LanguageSettingsPanelProps) {
  const [selected, setSelected] = useState<LanguageCode>(
    language.preferredLanguage
  );

  useEffect(() => {
    setSelected(language.preferredLanguage);
  }, [language.preferredLanguage]);

  const activePreview =
    LANGUAGE_OPTIONS.find((l) => l.code === selected) ?? LANGUAGE_OPTIONS[0];

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6 flex items-start gap-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1261FF]/20 text-[#00C6E8]">
          <Languages className="h-5 w-5" />
        </div>
        <div>
          <h2 className="font-display text-lg font-bold text-white">
            Language Settings
          </h2>
          <p className="mt-0.5 text-xs text-[#94A3B8]">
            Choose preferred workspace & storefront locale preference saved locally.
          </p>
        </div>
      </div>

      <div className="flex items-start gap-3 rounded-2xl border border-[#00C6E8]/35 bg-[#0D1729] p-4 text-xs text-[#94A3B8]">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#00C6E8]" />
        <p>
          Selecting a language saves your merchant preference locally and previews localized storefront labels below. Full multi-language translation across every portal screen is not applied dynamically in this build.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {LANGUAGE_OPTIONS.map((opt) => (
          <button
            key={opt.code}
            type="button"
            onClick={() => setSelected(opt.code)}
            className={`flex flex-col items-start rounded-2xl border p-4 text-left transition ${
              selected === opt.code
                ? 'border-[#00C6E8] bg-[#1261FF]/20 text-white'
                : 'border-[#1E2D47] bg-[#101C32] text-[#94A3B8] hover:text-white'
            }`}
          >
            <span className="text-sm font-bold text-white">{opt.label}</span>
            <span className="mt-1 text-xs text-[#00C6E8]">{opt.nativeLabel}</span>
          </button>
        ))}
      </div>

      <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 space-y-3">
        <p className="text-xs font-bold uppercase tracking-wider text-[#94A3B8]">
          Sample Storefront Label Preview ({activePreview.label})
        </p>
        <div
          dir={activePreview.code === 'ar' ? 'rtl' : 'ltr'}
          className="rounded-xl border border-[#1E2D47] bg-[#0D1729] p-4 flex flex-wrap items-center justify-between gap-3"
        >
          <span className="text-sm font-bold text-white">
            {activePreview.sampleHeading}
          </span>
          <span className="rounded-xl bg-[#1261FF] px-4 py-2 text-xs font-semibold text-white">
            {activePreview.sampleCta}
          </span>
        </div>
      </section>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => onSaveLanguage({ preferredLanguage: selected })}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#1261FF] px-5 text-sm font-semibold text-white hover:bg-[#1D6BFF]"
        >
          <Check className="h-4 w-4" />
          <span>Save Language Preference</span>
        </button>
      </div>
    </div>
  );
}

interface CheckoutSettingsPanelProps {
  checkout: CheckoutSettings;
  onSaveCheckout: (next: CheckoutSettings) => void;
}

export function CheckoutSettingsPanel({
  checkout,
  onSaveCheckout,
}: CheckoutSettingsPanelProps) {
  const [form, setForm] = useState<CheckoutSettings>(checkout);

  useEffect(() => {
    setForm(checkout);
  }, [checkout]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSaveCheckout(form);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6 flex items-start gap-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1261FF]/20 text-[#00C6E8]">
          <ShoppingBag className="h-5 w-5" />
        </div>
        <div>
          <h2 className="font-display text-lg font-bold text-white">
            Checkout Settings
          </h2>
          <p className="mt-0.5 text-xs text-[#94A3B8]">
            Control required buyer fields, minimum order value, and confirmation copy with live preview.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 space-y-4 lg:col-span-7">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {[
              { key: 'guestCheckoutEnabled' as const, label: 'Allow Guest Checkout' },
              { key: 'requireCustomerName' as const, label: 'Require Customer Name' },
              { key: 'requireMobileNumber' as const, label: 'Require Mobile Number' },
              { key: 'requireEmail' as const, label: 'Require Email Address' },
              {
                key: 'requireDeliveryAddress' as const,
                label: 'Require Delivery Address',
              },
              { key: 'allowCustomerNotes' as const, label: 'Enable Order Notes Box' },
            ].map((item) => (
              <label
                key={item.key}
                className="flex cursor-pointer items-center justify-between rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-xs font-semibold text-white"
              >
                <span>{item.label}</span>
                <input
                  type="checkbox"
                  checked={form[item.key]}
                  onChange={(e) =>
                    setForm({ ...form, [item.key]: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#1261FF]"
                />
              </label>
            ))}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
              Minimum Order Amount (₹)
            </label>
            <input
              type="number"
              min={0}
              value={form.minimumOrderAmount}
              onChange={(e) =>
                setForm({
                  ...form,
                  minimumOrderAmount: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
              Checkout Instructions
            </label>
            <input
              type="text"
              value={form.checkoutInstructions}
              onChange={(e) =>
                setForm({ ...form, checkoutInstructions: e.target.value })
              }
              className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
              Order Confirmation Message
            </label>
            <textarea
              rows={2}
              value={form.orderConfirmationMessage}
              onChange={(e) =>
                setForm({ ...form, orderConfirmationMessage: e.target.value })
              }
              className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
            />
          </div>
        </section>

        {/* Live Sample Checkout Preview */}
        <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 space-y-3.5 lg:col-span-5">
          <p className="text-xs font-bold uppercase tracking-wider text-[#00C6E8]">
            Live Sample Checkout Preview
          </p>
          <div className="rounded-2xl border border-[#1E2D47] bg-[#0D1729] p-4 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-[#1E2D47] pb-2">
              <span className="font-bold text-white">Wholesale Checkout</span>
              <span className="text-[#00C6E8]">
                {form.guestCheckoutEnabled ? 'Guest Allowed' : 'Sign-in Required'}
              </span>
            </div>
            {form.checkoutInstructions && (
              <p className="rounded-lg border border-[#1261FF]/35 bg-[#1261FF]/10 px-3 py-2 text-[11px] text-[#94A3B8]">
                {form.checkoutInstructions}
              </p>
            )}
            <div className="space-y-2 text-[#94A3B8]">
              <div className="rounded-lg border border-[#1E2D47] bg-[#101C32] px-3 py-2">
                Full Name {form.requireCustomerName ? '*' : '(Optional)'}
              </div>
              <div className="rounded-lg border border-[#1E2D47] bg-[#101C32] px-3 py-2">
                Mobile Number {form.requireMobileNumber ? '*' : '(Optional)'}
              </div>
              {form.requireEmail && (
                <div className="rounded-lg border border-[#1E2D47] bg-[#101C32] px-3 py-2">
                  Business Email *
                </div>
              )}
              {form.requireDeliveryAddress && (
                <div className="rounded-lg border border-[#1E2D47] bg-[#101C32] px-3 py-2">
                  Delivery Address & PIN Code *
                </div>
              )}
              {form.allowCustomerNotes && (
                <div className="rounded-lg border border-[#1E2D47] bg-[#101C32] px-3 py-2">
                  Buyer Dispatch / Transport Notes
                </div>
              )}
            </div>
            {form.minimumOrderAmount > 0 && (
              <p className="text-[11px] text-amber-300">
                Minimum order value: ₹{form.minimumOrderAmount.toLocaleString('en-IN')}
              </p>
            )}
          </div>
        </section>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#1261FF] px-5 text-sm font-semibold text-white hover:bg-[#1D6BFF]"
        >
          <Check className="h-4 w-4" />
          <span>Save Checkout Settings</span>
        </button>
      </div>
    </form>
  );
}

interface PrivacySettingsPanelProps {
  privacy: PrivacySettings;
  onSavePrivacy: (next: PrivacySettings) => void;
  onExportWorkspaceData: () => void;
  onNotify: (msg: string) => void;
}

export function PrivacySettingsPanel({
  privacy,
  onSavePrivacy,
  onExportWorkspaceData,
  onNotify,
}: PrivacySettingsPanelProps) {
  const [form, setForm] = useState<PrivacySettings>(privacy);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  useEffect(() => {
    setForm(privacy);
  }, [privacy]);

  const handleConfirmDeletionDemo = () => {
    if (deleteConfirmText.trim() !== 'DELETE') return;
    const updated: PrivacySettings = {
      ...form,
      dataDeletionRequestedAt: new Date().toISOString(),
    };
    setForm(updated);
    onSavePrivacy(updated);
    setIsDeleteModalOpen(false);
    setDeleteConfirmText('');
    onNotify(
      'Demo deletion confirmation recorded locally (no account credentials were deleted).'
    );
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6 flex items-start gap-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1261FF]/20 text-[#00C6E8]">
          <Lock className="h-5 w-5" />
        </div>
        <div>
          <h2 className="font-display text-lg font-bold text-white">
            Privacy Settings
          </h2>
          <p className="mt-0.5 text-xs text-[#94A3B8]">
            Manage store visibility defaults, customer phone masking, workspace JSON export, and deletion controls.
          </p>
        </div>
      </div>

      <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6 space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
              Public Store Visibility
            </label>
            <select
              value={form.publicStoreVisibility}
              onChange={(e) =>
                setForm({
                  ...form,
                  publicStoreVisibility: e.target
                    .value as PrivacySettings['publicStoreVisibility'],
                })
              }
              className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
            >
              <option value="public">Public (Indexable Storefront)</option>
              <option value="link-only">Unlisted (Direct Share Link Only)</option>
              <option value="private">Private (Merchant Preview Only)</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
              Catalogue Privacy Default
            </label>
            <select
              value={form.defaultCataloguePrivacy}
              onChange={(e) =>
                setForm({
                  ...form,
                  defaultCataloguePrivacy: e.target
                    .value as PrivacySettings['defaultCataloguePrivacy'],
                })
              }
              className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
            >
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </div>
        </div>

        <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#1E2D47] bg-[#0D1729] px-4 py-3 text-xs font-semibold text-white">
          <span>Mask Buyer Phone Numbers in Data Exports</span>
          <input
            type="checkbox"
            checked={form.maskCustomerPhoneInExports}
            onChange={(e) =>
              setForm({ ...form, maskCustomerPhoneInExports: e.target.checked })
            }
            className="h-4 w-4 accent-[#1261FF]"
          />
        </label>

        <div className="rounded-xl border border-[#1E2D47] bg-[#0D1729] p-4 text-xs text-[#94A3B8] space-y-1">
          <p className="font-bold text-white">Customer & Merchant Data Protection</p>
          <p>
            Private product costs, supplier info, and internal notes are stripped before public storefront rendering. All merchant data in this workspace stays inside your local browser storage.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={onExportWorkspaceData}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#00C6E8]/45 bg-[#0D1729] px-4 text-xs font-semibold text-[#00C6E8] hover:bg-[#1261FF]/15"
          >
            <Download className="h-4 w-4" />
            <span>Export Merchant Workspace JSON</span>
          </button>

          <button
            type="button"
            onClick={() => onSavePrivacy(form)}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#1261FF] px-5 text-xs font-semibold text-white hover:bg-[#1D6BFF]"
          >
            <Check className="h-4 w-4" />
            <span>Save Privacy Settings</span>
          </button>
        </div>
      </section>

      <section className="rounded-2xl border border-rose-500/35 bg-rose-950/15 p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-sm font-bold text-rose-200">
            Account Deletion Request (Demo UI)
          </h3>
          <p className="mt-0.5 text-xs text-rose-200/80">
            {form.dataDeletionRequestedAt
              ? `Demo deletion request logged on ${new Date(form.dataDeletionRequestedAt).toLocaleString()}.`
              : 'Request closure of your merchant storefront workspace. Demo confirmation dialog only.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setDeleteConfirmText('');
            setIsDeleteModalOpen(true);
          }}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-rose-500/50 bg-rose-600/20 px-4 text-xs font-semibold text-rose-200 hover:bg-rose-600/30"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>Request Account Deletion</span>
        </button>
      </section>

      {isDeleteModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Account Deletion Request"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-2xl border border-rose-500/45 bg-[#101C32] p-6 space-y-4 shadow-2xl">
            <h3 className="font-display text-base font-bold text-white">
              Confirm Account Deletion Request
            </h3>
            <p className="text-xs text-[#94A3B8]">
              This demo confirmation does not erase live authentication or backend records. Type{' '}
              <strong className="text-white">DELETE</strong> below to log a simulated closure request.
            </p>
            <input
              type="text"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder="Type DELETE to confirm"
              className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-sm text-white focus:border-rose-400 focus:outline-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(false)}
                className="inline-flex min-h-[38px] items-center rounded-xl border border-[#1E2D47] bg-[#0D1729] px-4 text-xs font-semibold text-[#94A3B8]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteConfirmText.trim() !== 'DELETE'}
                onClick={handleConfirmDeletionDemo}
                className="inline-flex min-h-[38px] items-center rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white disabled:opacity-45"
              >
                Confirm Deletion UI
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface InventorySettingsPanelProps {
  inventory: InventorySettings;
  products: Product[];
  onSaveInventory: (next: InventorySettings) => void;
  onOpenProductsWorkspace: () => void;
}

export function InventorySettingsPanel({
  inventory,
  products,
  onSaveInventory,
  onOpenProductsWorkspace,
}: InventorySettingsPanelProps) {
  const [form, setForm] = useState<InventorySettings>(inventory);

  useEffect(() => {
    setForm(inventory);
  }, [inventory]);

  const outOfStockProducts = products.filter(
    (p) => typeof p.stockQuantity === 'number' && p.stockQuantity <= 0
  );
  const lowStockProducts = products.filter(
    (p) =>
      typeof p.stockQuantity === 'number' &&
      p.stockQuantity > 0 &&
      p.stockQuantity <= form.defaultLowStockThreshold
  );
  const inStockCount =
    products.length - outOfStockProducts.length - lowStockProducts.length;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSaveInventory(form);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1261FF]/20 text-[#00C6E8]">
            <Boxes className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              Inventory Settings
            </h2>
            <p className="mt-0.5 text-xs text-[#94A3B8]">
              Configure stock thresholds, SKU auto-generation prefix, and low-stock monitoring connected to your live Phase 3 products.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenProductsWorkspace}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#00C6E8]/45 bg-[#0D1729] px-3.5 text-xs font-semibold text-[#00C6E8] hover:bg-[#1261FF]/15"
        >
          <span>Open Products Inventory</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Live Inventory Health Summary */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-4">
          <p className="text-xs text-[#94A3B8]">Healthy Stock Products</p>
          <p className="mt-1 font-display text-2xl font-bold text-emerald-400">
            {inStockCount}
          </p>
        </div>
        <div className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-4">
          <p className="text-xs text-[#94A3B8]">
            Low Stock (≤ {form.defaultLowStockThreshold} units)
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-amber-400">
            {lowStockProducts.length}
          </p>
        </div>
        <div className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-4">
          <p className="text-xs text-[#94A3B8]">Out of Stock</p>
          <p className="mt-1 font-display text-2xl font-bold text-rose-400">
            {outOfStockProducts.length}
          </p>
        </div>
      </div>

      <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6 space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#1E2D47] bg-[#0D1729] px-4 py-3 text-xs font-semibold text-white">
            <span>Enable Stock Quantity Tracking</span>
            <input
              type="checkbox"
              checked={form.stockTrackingEnabled}
              onChange={(e) =>
                setForm({ ...form, stockTrackingEnabled: e.target.checked })
              }
              className="h-4 w-4 accent-[#1261FF]"
            />
          </label>
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#1E2D47] bg-[#0D1729] px-4 py-3 text-xs font-semibold text-white">
            <span>Low Stock Alerts Enabled</span>
            <input
              type="checkbox"
              checked={form.lowStockAlertsEnabled}
              onChange={(e) =>
                setForm({ ...form, lowStockAlertsEnabled: e.target.checked })
              }
              className="h-4 w-4 accent-[#1261FF]"
            />
          </label>
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#1E2D47] bg-[#0D1729] px-4 py-3 text-xs font-semibold text-white">
            <span>Allow Orders When Out of Stock</span>
            <input
              type="checkbox"
              checked={form.allowOutOfStockOrders}
              onChange={(e) =>
                setForm({ ...form, allowOutOfStockOrders: e.target.checked })
              }
              className="h-4 w-4 accent-[#1261FF]"
            />
          </label>
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#1E2D47] bg-[#0D1729] px-4 py-3 text-xs font-semibold text-white">
            <span>Auto-Generate SKU Prefix</span>
            <input
              type="checkbox"
              checked={form.autoGenerateSku}
              onChange={(e) =>
                setForm({ ...form, autoGenerateSku: e.target.checked })
              }
              className="h-4 w-4 accent-[#1261FF]"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
              Default Low Stock Threshold
            </label>
            <input
              type="number"
              min={0}
              value={form.defaultLowStockThreshold}
              onChange={(e) =>
                setForm({
                  ...form,
                  defaultLowStockThreshold: Math.max(
                    0,
                    Number(e.target.value) || 0
                  ),
                })
              }
              className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
              Out-of-Stock Handling
            </label>
            <select
              value={form.outOfStockHandling}
              onChange={(e) =>
                setForm({
                  ...form,
                  outOfStockHandling: e.target.value as OutOfStockHandling,
                })
              }
              className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
            >
              <option value="show-badge">Show Out of Stock Badge</option>
              <option value="move-to-bottom">Move to Bottom of Listing</option>
              <option value="hide-product">Hide on Storefront</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
              SKU Prefix
            </label>
            <input
              type="text"
              value={form.skuPrefix}
              onChange={(e) =>
                setForm({ ...form, skuPrefix: e.target.value.toUpperCase() })
              }
              className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2 text-sm uppercase text-white focus:border-[#00C6E8] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
            Stock Update Preference
          </label>
          <select
            value={form.stockUpdatePreference}
            onChange={(e) =>
              setForm({
                ...form,
                stockUpdatePreference: e.target
                  .value as InventorySettings['stockUpdatePreference'],
              })
            }
            className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
          >
            <option value="on-order-confirmed">Deduct when order is Confirmed</option>
            <option value="on-order-accepted">Deduct when order is Accepted</option>
            <option value="manual">Manual Stock Adjustments Only</option>
          </select>
        </div>
      </section>

      <div className="flex justify-end">
        <button
          type="submit"
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#1261FF] px-5 text-sm font-semibold text-white hover:bg-[#1D6BFF]"
        >
          <Check className="h-4 w-4" />
          <span>Save Inventory Settings</span>
        </button>
      </div>
    </form>
  );
}

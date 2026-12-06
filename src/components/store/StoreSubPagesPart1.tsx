import {
  ArrowDown,
  ArrowUp,
  Check,
  Edit3,
  Plus,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { CatalogueSettingsData } from '../../services/catalogueSettingsService';
import type { CatalogueItem } from '../../types/dashboard';
import type { CompanyDetailsData } from '../../types/settings';
import type { StoreCustomer, StoreState, StoreSubPageId } from '../../types/store';
import { KivoSellLogo } from '../brand/KivoSellLogo';
import {
  SettingsSaveFooter,
  SettingsSubPageShell,
  SettingsToggleRow,
} from '../settings/SettingsFormControls';

export type StorePart1Id = Extract<
  StoreSubPageId,
  | 'manage-app'
  | 'customer-management'
  | 'themes'
  | 'site-menu'
  | 'basic-details'
  | 'catalogues'
  | 'front-page'
  | 'product-options'
  | 'language'
  | 'catalogue-privacy'
  | 'custom-fields'
  | 'metal-rates'
  | 'product-type'
>;

interface StoreSubPagesPart1Props {
  pageId: StorePart1Id;
  store: StoreState;
  companyDetails: CompanyDetailsData;
  catalogues: CatalogueItem[];
  catalogueSettings?: CatalogueSettingsData;
  onUpdateStore: (updater: (prev: StoreState) => StoreState) => void;
  onUpdateCompanyDetails: (updated: CompanyDetailsData) => void;
  onUploadLogoFile?: (file: File) => Promise<string | null>;
  onSaveBasicDetails?: (
    updated: CompanyDetailsData
  ) => Promise<{ ok: boolean; error?: string }>;
  onPersistStore?: (
    nextStore?: StoreState,
    options?: { syncCatalogues?: boolean; syncFrontPage?: boolean }
  ) => Promise<{ ok: boolean; error?: string }> | void;
  onSaveAppSettings?: (nextStore: StoreState) => Promise<{
    ok: boolean;
    error?: string;
  }>;
  onSaveDesignSettings?: (nextStore: StoreState) => Promise<{
    ok: boolean;
    error?: string;
  }>;
  onAddCustomer?: (input: Omit<StoreCustomer, 'id'>) => Promise<{
    ok: boolean;
    customer?: StoreCustomer;
    error?: string;
  }>;
  onDeleteCustomer?: (customerId: string) => Promise<{
    ok: boolean;
    error?: string;
  }>;
  onBack: () => void;
  onNotify: (msg: string) => void;
}

const THEMES = [
  {
    id: 'kivo-navy' as const,
    name: 'KivoSell Navy',
    swatch: 'from-[#0D1729] to-[#1261FF]',
    desc: 'Classic dark navy storefront with vibrant blue accents',
  },
  {
    id: 'cyan-modern' as const,
    name: 'Cyan Modern',
    swatch: 'from-[#081020] to-[#00C6E8]',
    desc: 'High-contrast cyan highlight cards for fast browsing',
  },
  {
    id: 'minimal-slate' as const,
    name: 'Minimal Slate',
    swatch: 'from-[#0F172A] to-[#38BDF8]',
    desc: 'Clean spacious layout focused on product photography',
  },
  {
    id: 'midnight-luxe' as const,
    name: 'Midnight Luxe',
    swatch: 'from-[#050B18] to-[#2563EB]',
    desc: 'Editorial dark showcase ideal for jewellery and apparel',
  },
];

const LANGUAGES = [
  { code: 'English', label: 'English' },
  { code: 'Hindi', label: 'हिन्दी (Hindi)' },
  { code: 'Gujarati', label: 'ગુજરાતી (Gujarati)' },
  { code: 'Marathi', label: 'मराठी (Marathi)' },
  { code: 'Tamil', label: 'தமிழ் (Tamil)' },
  { code: 'Telugu', label: 'తెలుగు (Telugu)' },
];

export function StoreSubPagesPart1({
  pageId,
  store,
  companyDetails,
  catalogues,
  catalogueSettings,
  onUpdateStore,
  onUpdateCompanyDetails,
  onUploadLogoFile,
  onSaveBasicDetails,
  onPersistStore,
  onSaveAppSettings,
  onSaveDesignSettings,
  onAddCustomer,
  onDeleteCustomer,
  onBack,
  onNotify,
}: StoreSubPagesPart1Props) {
  const [localToast, setLocalToast] = useState<string | null>(null);
  const [isSavingAppSettings, setIsSavingAppSettings] = useState(false);

  // Customer management local input
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custGroup, setCustGroup] = useState('Retail');

  // Site menu local inputs
  const [menuLabel, setMenuLabel] = useState('');
  const [menuTarget, setMenuTarget] = useState('');
  const [editingMenuId, setEditingMenuId] = useState<string | null>(null);

  // Basic details form local copy
  const [basicForm, setBasicForm] = useState<CompanyDetailsData>(companyDetails);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [isSavingBasicDetails, setIsSavingBasicDetails] = useState(false);
  const logoFileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setBasicForm(companyDetails);
  }, [companyDetails]);

  // Product options local input
  const [optionName, setOptionName] = useState('');
  const [optionValuesText, setOptionValuesText] = useState('');

  // Custom fields local input
  const [fieldLabel, setFieldLabel] = useState('');
  const [fieldType, setFieldType] = useState<'Text' | 'Number' | 'Dropdown'>(
    'Text'
  );

  // Metal rates local input
  const [metalName, setMetalName] = useState('');
  const [metalPurity, setMetalPurity] = useState('');
  const [metalPrice, setMetalPrice] = useState('');

  // Product type local input
  const [productTypeName, setProductTypeName] = useState('');

  const notifySaved = async (
    msg: string,
    persistOptions?: { syncCatalogues?: boolean; syncFrontPage?: boolean }
  ) => {
    try {
      const result = await onPersistStore?.(undefined, persistOptions);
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

  const saveDesignSettings = async (message: string, nextStore: StoreState) => {
    try {
      if (!onSaveDesignSettings) {
        throw new Error('Design settings save is not connected. No changes were saved.');
      }
      const result = await onSaveDesignSettings(nextStore);
      if (!result.ok) throw new Error(result.error || 'Unable to save design settings.');
      setLocalToast(message);
      onNotify(message);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unable to save design settings.';
      setLocalToast(errorMessage);
      onNotify(errorMessage);
    }
  };

  const renderPage = () => {
    switch (pageId) {
      case 'manage-app':
        return {
          title: 'Manage App',
          subtitle: 'Configure your storefront Progressive Web App experience',
          body: (
            <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5 sm:p-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                  Store App Name
                </label>
                <input
                  type="text"
                  value={store.appName}
                  onChange={(e) =>
                    onUpdateStore((prev) => ({
                      ...prev,
                      appName: e.target.value,
                    }))
                  }
                  placeholder="Your Store App Name"
                  className="h-12 w-full rounded-xl border border-[#1E355E] bg-[#071021] px-4 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                />
              </div>

              <div className="divide-y divide-[#162747]">
                <SettingsToggleRow
                  label="Enable Store Mobile App"
                  description="Allow buyers to install and browse via your store app link"
                  checked={store.appEnabled}
                  onChange={(val) =>
                    onUpdateStore((prev) => ({ ...prev, appEnabled: val }))
                  }
                />
                <SettingsToggleRow
                  label="Show Install App Banner"
                  description="Prompt mobile visitors to add your storefront to their home screen"
                  checked={store.appInstallBanner}
                  onChange={(val) =>
                    onUpdateStore((prev) => ({
                      ...prev,
                      appInstallBanner: val,
                    }))
                  }
                />
                <SettingsToggleRow
                  label="Enable App Push Alerts"
                  description="Send order updates and new catalogue alerts to app users"
                  checked={store.appPushAlerts}
                  onChange={(val) =>
                    onUpdateStore((prev) => ({ ...prev, appPushAlerts: val }))
                  }
                />
              </div>

              <SettingsSaveFooter
                label={isSavingAppSettings ? 'Saving...' : 'Save Changes'}
                disabled={isSavingAppSettings}
                onSave={async () => {
                  if (isSavingAppSettings) return;
                  setIsSavingAppSettings(true);
                  setLocalToast(null);
                  try {
                    if (!onSaveAppSettings) {
                      throw new Error('App settings save is not connected. No changes were saved.');
                    }
                    const result = await onSaveAppSettings(store);
                    if (!result.ok) {
                      throw new Error(result.error || 'Unable to save app settings.');
                    }
                    setLocalToast('Store app settings saved.');
                    onNotify('Store app settings saved.');
                  } catch (error) {
                    const message =
                      error instanceof Error ? error.message : 'Unable to save app settings.';
                    setLocalToast(message);
                    onNotify(message);
                  } finally {
                    setIsSavingAppSettings(false);
                  }
                }}
              />
            </div>
          ),
        };

      case 'customer-management':
        return {
          title: 'Customer Management',
          subtitle: 'Add and manage store buyers and groups',
          body: (
            <div className="space-y-5">
              <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5">
                <h2 className="font-display text-base font-bold text-white">
                  Customers ({store.customers.length})
                </h2>

                {store.customers.length === 0 ? (
                  <div className="mt-4 rounded-2xl border border-dashed border-[#1E355E] bg-[#081020] px-4 py-8 text-center">
                    <Users
                      className="mx-auto h-7 w-7 text-[#00C6E8]"
                      aria-hidden="true"
                    />
                    <p className="mt-2.5 text-sm font-semibold text-white">
                      No customers added yet
                    </p>
                    <p className="mt-1 text-xs text-[#94A3B8]">
                      Add buyers below to organize customer contacts and pricing
                      tiers.
                    </p>
                  </div>
                ) : (
                  <div className="mt-3 divide-y divide-[#162747]">
                    {store.customers.map((cust) => (
                      <div
                        key={cust.id}
                        className="flex items-center justify-between gap-3 py-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-white truncate">
                            {cust.name}
                          </p>
                          <p className="text-xs tabular-nums text-[#94A3B8]">
                            {cust.phone} · {cust.group}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            if (onDeleteCustomer) {
                              const result = await onDeleteCustomer(cust.id);
                              if (!result.ok) {
                                setLocalToast(result.error || 'Unable to remove customer.');
                                return;
                              }
                            }
                            onUpdateStore((prev) => ({
                              ...prev,
                              customers: prev.customers.filter(
                                (c) => c.id !== cust.id
                              ),
                            }));
                            setLocalToast(`Removed ${cust.name}.`);
                            onNotify(`Removed ${cust.name}.`);
                          }}
                          aria-label={`Remove ${cust.name}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#1B2E52] bg-[#081020] text-[#94A3B8] hover:text-rose-300"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5">
                <h3 className="font-display text-sm font-bold text-white">
                  Add Customer
                </h3>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <input
                    type="text"
                    value={custName}
                    onChange={(e) => setCustName(e.target.value)}
                    placeholder="Customer name"
                    className="h-11 rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                  />
                  <input
                    type="tel"
                    value={custPhone}
                    onChange={(e) => setCustPhone(e.target.value)}
                    placeholder="Phone number"
                    className="h-11 rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                  />
                  <select
                    value={custGroup}
                    onChange={(e) => setCustGroup(e.target.value)}
                    className="h-11 rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                  >
                    <option value="Retail">Retail</option>
                    <option value="Wholesale">Wholesale</option>
                    <option value="VIP">VIP</option>
                  </select>
                </div>
                <div className="mt-4 flex justify-end">
                  <button
                    type="button"
                    onClick={async () => {
                      if (!custName.trim() || !custPhone.trim()) {
                        setLocalToast('Enter customer name and phone number.');
                        return;
                      }

                      const input = {
                        name: custName.trim(),
                        phone: custPhone.trim(),
                        group: custGroup,
                      };
                      if (onAddCustomer) {
                        const result = await onAddCustomer(input);
                        if (!result.ok || !result.customer) {
                          setLocalToast(result.error || 'Unable to add customer.');
                          return;
                        }
                        onUpdateStore((prev) => ({
                          ...prev,
                          customers: [result.customer!, ...prev.customers],
                        }));
                      } else {
                        onUpdateStore((prev) => ({
                          ...prev,
                          customers: [
                            ...prev.customers,
                            { id: `cust-${Date.now()}`, ...input },
                          ],
                        }));
                      }

                      setCustName('');
                      setCustPhone('');
                      setLocalToast('Customer added.');
                      onNotify('Customer added.');
                    }}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-4 text-sm font-bold text-white"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>Add Customer</span>
                  </button>
                </div>
              </div>
            </div>
          ),
        };

      case 'themes':
        return {
          title: 'Themes',
          subtitle: 'Select and customize your online store theme',
          body: (
            <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5 sm:p-6 space-y-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {THEMES.map((theme) => {
                  const selected = store.selectedThemeId === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() =>
                        onUpdateStore((prev) => ({
                          ...prev,
                          selectedThemeId: theme.id,
                        }))
                      }
                      className={`flex flex-col rounded-2xl border p-4 text-left transition-colors ${
                        selected
                          ? 'border-[#00C6E8] bg-[#122446]'
                          : 'border-[#1B2E52] bg-[#081020] hover:border-[#2C4B84]'
                      }`}
                    >
                      <div
                        className={`h-14 w-full rounded-xl bg-gradient-to-r ${theme.swatch}`}
                      />
                      <div className="mt-3 flex items-center justify-between gap-2">
                        <p className="font-display text-sm font-bold text-white">
                          {theme.name}
                        </p>
                        {selected && (
                          <Check className="h-4 w-4 text-[#00C6E8]" />
                        )}
                      </div>
                      <p className="mt-1 text-xs text-[#94A3B8]">
                        {theme.desc}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                    Header Layout
                  </label>
                  <select
                    value={store.headerStyle}
                    onChange={(e) =>
                      onUpdateStore((prev) => ({
                        ...prev,
                        headerStyle: e.target.value as 'centered' | 'compact',
                      }))
                    }
                    className="h-11 w-full rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                  >
                    <option value="centered">Centered Logo & Title</option>
                    <option value="compact">Compact Top Bar</option>
                  </select>
                </div>

                <div className="flex items-end">
                  <div className="w-full">
                    <SettingsToggleRow
                      label="Show Store Top Banner"
                      checked={store.showStoreBanner}
                      onChange={(val) =>
                        onUpdateStore((prev) => ({
                          ...prev,
                          showStoreBanner: val,
                        }))
                      }
                    />
                  </div>
                </div>
              </div>

              <SettingsSaveFooter
                label="Apply Theme"
                onSave={() => saveDesignSettings('Store theme customization saved.', store)}
              />
            </div>
          ),
        };

      case 'site-menu':
        return {
          title: 'Site Menu',
          subtitle: 'Create, edit, reorder and delete store navigation links',
          body: (
            <div className="space-y-5">
              <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5">
                <h2 className="font-display text-base font-bold text-white">
                  Website Menu Items ({store.siteMenuItems.length})
                </h2>
                <div className="mt-3 divide-y divide-[#162747]">
                  {store.siteMenuItems.map((item, idx) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-3"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-white truncate">
                          {item.label}
                        </p>
                        <p className="text-xs text-[#94A3B8] truncate">
                          {item.target}
                        </p>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          aria-label={`Move ${item.label} up`}
                          onClick={() => {
                            const nextItems = [...store.siteMenuItems];
                            const temp = nextItems[idx - 1];
                            nextItems[idx - 1] = nextItems[idx];
                            nextItems[idx] = temp;
                            const nextStore = { ...store, siteMenuItems: nextItems };
                            onUpdateStore(() => nextStore);
                            void saveDesignSettings('Menu order saved.', nextStore);
                          }}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#1B2E52] bg-[#081020] text-[#CBD5E1] disabled:opacity-35 hover:text-white"
                        >
                          <ArrowUp className="h-4 w-4" aria-hidden="true" />
                        </button>

                        <button
                          type="button"
                          disabled={idx === store.siteMenuItems.length - 1}
                          aria-label={`Move ${item.label} down`}
                          onClick={() => {
                            const nextItems = [...store.siteMenuItems];
                            const temp = nextItems[idx + 1];
                            nextItems[idx + 1] = nextItems[idx];
                            nextItems[idx] = temp;
                            const nextStore = { ...store, siteMenuItems: nextItems };
                            onUpdateStore(() => nextStore);
                            void saveDesignSettings('Menu order saved.', nextStore);
                          }}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#1B2E52] bg-[#081020] text-[#CBD5E1] disabled:opacity-35 hover:text-white"
                        >
                          <ArrowDown className="h-4 w-4" aria-hidden="true" />
                        </button>

                        <button
                          type="button"
                          aria-label={`Edit ${item.label}`}
                          onClick={() => {
                            setEditingMenuId(item.id);
                            setMenuLabel(item.label);
                            setMenuTarget(item.target);
                          }}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#1B2E52] bg-[#081020] text-[#00C6E8] hover:border-[#00C6E8]/60"
                        >
                          <Edit3 className="h-4 w-4" aria-hidden="true" />
                        </button>

                        <button
                          type="button"
                          aria-label={`Delete ${item.label}`}
                          onClick={() => {
                            const nextStore = {
                              ...store,
                              siteMenuItems: store.siteMenuItems.filter((m) => m.id !== item.id),
                            };
                            onUpdateStore(() => nextStore);
                            void saveDesignSettings(`Deleted menu item "${item.label}".`, nextStore);
                          }}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#1B2E52] bg-[#081020] text-[#94A3B8] hover:text-rose-300"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5">
                <h3 className="font-display text-sm font-bold text-white">
                  {editingMenuId ? 'Edit Menu Item' : 'Add Menu Item'}
                </h3>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    value={menuLabel}
                    onChange={(e) => setMenuLabel(e.target.value)}
                    placeholder="Menu Label (e.g. New Arrivals)"
                    className="h-11 rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={menuTarget}
                    onChange={(e) => setMenuTarget(e.target.value)}
                    placeholder="Link Path (e.g. /new-arrivals)"
                    className="h-11 rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                  />
                </div>
                <div className="mt-4 flex justify-end gap-2">
                  {editingMenuId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingMenuId(null);
                        setMenuLabel('');
                        setMenuTarget('');
                      }}
                      className="inline-flex min-h-[42px] items-center rounded-xl border border-[#1E355E] bg-[#081020] px-4 text-xs font-semibold text-[#CBD5E1]"
                    >
                      Cancel
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (!menuLabel.trim()) {
                        setLocalToast('Please enter a menu label.');
                        return;
                      }
                      const target =
                        menuTarget.trim() ||
                        `/${menuLabel.trim().toLowerCase().replace(/\s+/g, '-')}`;

                      if (editingMenuId) {
                        const nextStore = {
                          ...store,
                          siteMenuItems: store.siteMenuItems.map((m) =>
                            m.id === editingMenuId
                              ? { ...m, label: menuLabel.trim(), target }
                              : m
                          ),
                        };
                        onUpdateStore(() => nextStore);
                        setEditingMenuId(null);
                        void saveDesignSettings('Menu item updated.', nextStore);
                      } else {
                        const nextStore = {
                          ...store,
                          siteMenuItems: [
                            ...store.siteMenuItems,
                            {
                              id: `menu-${Date.now()}`,
                              label: menuLabel.trim(),
                              target,
                              visible: true,
                            },
                          ],
                        };
                        onUpdateStore(() => nextStore);
                        void saveDesignSettings('Menu item added.', nextStore);
                      }
                      setMenuLabel('');
                      setMenuTarget('');
                    }}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-4 text-sm font-bold text-white"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>{editingMenuId ? 'Update Item' : 'Add Item'}</span>
                  </button>
                </div>
              </div>
            </div>
          ),
        };

      case 'basic-details':
        return {
          title: 'Basic Details',
          subtitle: 'Business identity, contact details and social links',
          body: (
            <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#162747] pb-4">
                <div className="flex items-center gap-3.5">
                  {basicForm.businessLogoUrl ? (
                    <img
                      src={basicForm.businessLogoUrl}
                      alt={basicForm.companyName || 'Logo'}
                      className="h-14 w-14 rounded-2xl border border-[#1E355E] object-cover"
                    />
                  ) : (
                    <KivoSellLogo showWordmark={false} size="md" />
                  )}
                  <div>
                    <p className="text-sm font-bold text-white">Store Logo</p>
                    <p className="text-xs text-[#94A3B8]">
                      Shown in website header and shared previews
                    </p>
                  </div>
                </div>
                <input
                  ref={logoFileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file) return;
                    if (onUploadLogoFile) {
                      setIsUploadingLogo(true);
                      try {
                        const uploadedUrl = await onUploadLogoFile(file);
                        if (uploadedUrl) {
                          setBasicForm((prev) => ({
                            ...prev,
                            businessLogoUrl: uploadedUrl,
                          }));
                          setLocalToast('Store logo uploaded.');
                        }
                      } catch (err) {
                        setLocalToast(
                          err instanceof Error
                            ? err.message
                            : 'Unable to upload logo file.'
                        );
                      } finally {
                        setIsUploadingLogo(false);
                      }
                      return;
                    }
                    const reader = new FileReader();
                    reader.onload = () => {
                      if (typeof reader.result === 'string') {
                        setBasicForm((prev) => ({
                          ...prev,
                          businessLogoUrl: reader.result as string,
                        }));
                      }
                    };
                    reader.readAsDataURL(file);
                  }}
                  className="sr-only"
                />
                <button
                  type="button"
                  disabled={isUploadingLogo || isSavingBasicDetails}
                  onClick={() => logoFileRef.current?.click()}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#1E355E] bg-[#081020] px-3.5 text-xs font-semibold text-[#00C6E8] hover:border-[#00C6E8]/60 disabled:opacity-60"
                >
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {isUploadingLogo ? 'Uploading...' : 'Upload Logo'}
                  </span>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                    Business Name
                  </label>
                  <input
                    type="text"
                    value={basicForm.companyName}
                    onChange={(e) =>
                      setBasicForm((prev) => ({
                        ...prev,
                        companyName: e.target.value,
                      }))
                    }
                    placeholder="Enter business name"
                    className="h-11 w-full rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                    Phone
                  </label>
                  <input
                    type="tel"
                    value={basicForm.mobileNumber}
                    onChange={(e) =>
                      setBasicForm((prev) => ({
                        ...prev,
                        mobileNumber: e.target.value,
                      }))
                    }
                    placeholder="Enter phone number"
                    className="h-11 w-full rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                    Email
                  </label>
                  <input
                    type="email"
                    value={basicForm.emailAddress}
                    onChange={(e) =>
                      setBasicForm((prev) => ({
                        ...prev,
                        emailAddress: e.target.value,
                      }))
                    }
                    placeholder="Enter email address"
                    className="h-11 w-full rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                    Instagram
                  </label>
                  <input
                    type="text"
                    value={basicForm.instagram}
                    onChange={(e) =>
                      setBasicForm((prev) => ({
                        ...prev,
                        instagram: e.target.value,
                      }))
                    }
                    placeholder="@yourstore"
                    className="h-11 w-full rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                    Address
                  </label>
                  <input
                    type="text"
                    value={basicForm.businessAddress}
                    onChange={(e) =>
                      setBasicForm((prev) => ({
                        ...prev,
                        businessAddress: e.target.value,
                      }))
                    }
                    placeholder="Business street address"
                    className="h-11 w-full rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                    Store Description
                  </label>
                  <textarea
                    rows={3}
                    value={basicForm.aboutYou}
                    onChange={(e) =>
                      setBasicForm((prev) => ({
                        ...prev,
                        aboutYou: e.target.value,
                      }))
                    }
                    placeholder="Short description about your business"
                    className="w-full rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 py-2.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                    Facebook Page
                  </label>
                  <input
                    type="url"
                    value={basicForm.facebookPage}
                    onChange={(e) =>
                      setBasicForm((prev) => ({
                        ...prev,
                        facebookPage: e.target.value,
                      }))
                    }
                    placeholder="facebook.com/yourpage"
                    className="h-11 w-full rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                    WhatsApp Number
                  </label>
                  <input
                    type="tel"
                    value={basicForm.whatsappBusinessNumber}
                    onChange={(e) =>
                      setBasicForm((prev) => ({
                        ...prev,
                        whatsappBusinessNumber: e.target.value,
                      }))
                    }
                    placeholder="+91 98765 43210"
                    className="h-11 w-full rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                  />
                </div>
              </div>

              <SettingsSaveFooter
                label={isSavingBasicDetails ? 'Saving...' : 'Save'}
                onSave={() => {
                  if (isSavingBasicDetails) return;
                  if (!onSaveBasicDetails) {
                    onUpdateCompanyDetails(basicForm);
                    notifySaved('Store basic details saved.');
                    return;
                  }
                  setIsSavingBasicDetails(true);
                  void onSaveBasicDetails(basicForm).then((res) => {
                    setIsSavingBasicDetails(false);
                    if (!res.ok) {
                      setLocalToast(
                        res.error || 'Unable to save store basic details.'
                      );
                      return;
                    }
                    setLocalToast('Store basic details saved and synced.');
                    onNotify('Store basic details saved and synced.');
                  });
                }}
              />
            </div>
          ),
        };

      case 'catalogues':
        return {
          title: 'Store Catalogues',
          subtitle: 'Select which catalogues are published on your store website',
          body: (
            <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5 sm:p-6">
              {catalogues.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#1E355E] bg-[#081020] px-4 py-10 text-center">
                  <p className="text-sm font-semibold text-white">
                    No catalogues available to publish
                  </p>
                  <p className="mt-1 text-xs text-[#94A3B8]">
                    Create a catalogue in the Catalogues tab first, then toggle
                    its visibility here.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[#162747]">
                  {catalogues.map((cat) => {
                    const isPublished = store.publishedCatalogueIds.includes(
                      cat.id
                    );
                    const countPrefix =
                      catalogueSettings?.displayProductCount === false
                        ? ''
                        : `${cat.productCount} ${
                            cat.productCount === 1 ? 'product' : 'products'
                          } · `;
                    return (
                      <SettingsToggleRow
                        key={cat.id}
                        label={cat.name}
                        description={`${countPrefix}${
                          isPublished ? 'Published' : 'Hidden from store'
                        }`}
                        checked={isPublished}
                        onChange={(val) =>
                          onUpdateStore((prev) => ({
                            ...prev,
                            publishedCatalogueIds: val
                              ? [...prev.publishedCatalogueIds, cat.id]
                              : prev.publishedCatalogueIds.filter(
                                  (id) => id !== cat.id
                                ),
                          }))
                        }
                      />
                    );
                  })}
                </div>
              )}

              <SettingsSaveFooter
                label="Save Published Catalogues"
                onSave={() =>
                  notifySaved(
                    `${store.publishedCatalogueIds.length} catalogue${
                      store.publishedCatalogueIds.length === 1 ? '' : 's'
                    } published on store.`,
                    { syncCatalogues: true }
                  )
                }
              />
            </div>
          ),
        };

      case 'front-page':
        return {
          title: 'Front Page',
          subtitle: 'Customize homepage hero copy and storefront sections',
          body: (
            <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5 sm:p-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                  Hero Heading
                </label>
                <input
                  type="text"
                  value={store.heroTitle}
                  onChange={(e) =>
                    onUpdateStore((prev) => ({
                      ...prev,
                      heroTitle: e.target.value,
                    }))
                  }
                  className="h-11 w-full rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                  Hero Subtitle
                </label>
                <textarea
                  rows={2}
                  value={store.heroSubtitle}
                  onChange={(e) =>
                    onUpdateStore((prev) => ({
                      ...prev,
                      heroSubtitle: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 py-2.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                />
              </div>

              <div className="divide-y divide-[#162747]">
                <SettingsToggleRow
                  label="Featured Catalogues Section"
                  checked={store.showFeaturedCatalogues}
                  onChange={(val) =>
                    onUpdateStore((prev) => ({
                      ...prev,
                      showFeaturedCatalogues: val,
                    }))
                  }
                />
                <SettingsToggleRow
                  label="New Arrivals Section"
                  checked={store.showNewArrivals}
                  onChange={(val) =>
                    onUpdateStore((prev) => ({
                      ...prev,
                      showNewArrivals: val,
                    }))
                  }
                />
                <SettingsToggleRow
                  label="About Business Section"
                  checked={store.showAboutSection}
                  onChange={(val) =>
                    onUpdateStore((prev) => ({
                      ...prev,
                      showAboutSection: val,
                    }))
                  }
                />
                <SettingsToggleRow
                  label="Floating WhatsApp Button"
                  checked={store.showWhatsappButton}
                  onChange={(val) =>
                    onUpdateStore((prev) => ({
                      ...prev,
                      showWhatsappButton: val,
                    }))
                  }
                />
              </div>

              <SettingsSaveFooter
                onSave={() =>
                  notifySaved('Front Page layout saved.', {
                    syncFrontPage: true,
                  })
                }
              />
            </div>
          ),
        };

      case 'product-options':
        return {
          title: 'Product Options',
          subtitle: 'Manage reusable product variants and option sets',
          body: (
            <div className="space-y-5">
              <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5">
                <h2 className="font-display text-base font-bold text-white">
                  Option Sets ({store.productOptions.length})
                </h2>
                <div className="mt-3 divide-y divide-[#162747]">
                  {store.productOptions.map((opt) => (
                    <div
                      key={opt.id}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <div>
                        <p className="text-sm font-semibold text-white">
                          {opt.name}
                        </p>
                        <p className="mt-0.5 text-xs text-[#94A3B8]">
                          {opt.values.join(', ')}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateStore((prev) => ({
                            ...prev,
                            productOptions: prev.productOptions.filter(
                              (p) => p.id !== opt.id
                            ),
                          }));
                          notifySaved(`Removed option "${opt.name}".`);
                        }}
                        aria-label={`Delete ${opt.name}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#1B2E52] bg-[#081020] text-[#94A3B8] hover:text-rose-300"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5">
                <h3 className="font-display text-sm font-bold text-white">
                  Add Product Option
                </h3>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    value={optionName}
                    onChange={(e) => setOptionName(e.target.value)}
                    placeholder="Option name (e.g. Finish)"
                    className="h-11 rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={optionValuesText}
                    onChange={(e) => setOptionValuesText(e.target.value)}
                    placeholder="Values comma-separated (e.g. Matte, Glossy)"
                    className="h-11 rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                  />
                </div>
                <div className="mt-4 flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      const values = optionValuesText
                        .split(',')
                        .map((v) => v.trim())
                        .filter(Boolean);
                      if (!optionName.trim() || values.length === 0) {
                        setLocalToast('Enter an option name and values.');
                        return;
                      }
                      onUpdateStore((prev) => ({
                        ...prev,
                        productOptions: [
                          ...prev.productOptions,
                          {
                            id: `opt-${Date.now()}`,
                            name: optionName.trim(),
                            values,
                          },
                        ],
                      }));
                      setOptionName('');
                      setOptionValuesText('');
                      notifySaved('Product option added.');
                    }}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-4 text-sm font-bold text-white"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>Add Option</span>
                  </button>
                </div>
              </div>
            </div>
          ),
        };

      case 'language':
        return {
          title: 'Language',
          subtitle: 'Select the default language of your online storefront',
          body: (
            <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5 sm:p-6">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {LANGUAGES.map((lang) => {
                  const selected = store.storeLanguage === lang.code;
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() =>
                        onUpdateStore((prev) => ({
                          ...prev,
                          storeLanguage: lang.code,
                        }))
                      }
                      className={`flex min-h-[50px] items-center justify-between rounded-xl border px-4 text-left ${
                        selected
                          ? 'border-[#00C6E8] bg-[#122446] text-white'
                          : 'border-[#1E355E] bg-[#081020] text-[#CBD5E1]'
                      }`}
                    >
                      <span className="text-sm font-semibold">{lang.label}</span>
                      {selected && (
                        <Check className="h-4 w-4 text-[#00C6E8]" />
                      )}
                    </button>
                  );
                })}
              </div>
              <SettingsSaveFooter
                onSave={() =>
                  notifySaved(`Store language set to ${store.storeLanguage}.`)
                }
              />
            </div>
          ),
        };

      case 'catalogue-privacy':
        return {
          title: 'Catalogue Privacy',
          subtitle: 'Control who can view and request access to catalogues',
          body: (
            <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5 sm:p-6 space-y-4">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {(
                  [
                    { id: 'public', label: 'Public Storefront' },
                    { id: 'link-only', label: 'Shared Link Only' },
                    { id: 'private', label: 'Private Access' },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() =>
                      onUpdateStore((prev) => ({
                        ...prev,
                        cataloguePrivacyMode: mode.id,
                      }))
                    }
                    className={`min-h-[46px] rounded-xl border px-3 text-xs sm:text-sm font-semibold ${
                      store.cataloguePrivacyMode === mode.id
                        ? 'border-[#00C6E8] bg-[#122446] text-white'
                        : 'border-[#1E355E] bg-[#081020] text-[#94A3B8]'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>

              <SettingsToggleRow
                label="Require Buyer Approval"
                description="Review buyer access requests before showing wholesale prices"
                checked={store.requireBuyerApproval}
                onChange={(val) =>
                  onUpdateStore((prev) => ({
                    ...prev,
                    requireBuyerApproval: val,
                  }))
                }
              />

              <SettingsSaveFooter
                onSave={() => notifySaved('Catalogue privacy settings saved.')}
              />
            </div>
          ),
        };

      case 'custom-fields':
        return {
          title: 'Custom Fields',
          subtitle: 'Add extra product attributes shown on your store',
          body: (
            <div className="space-y-5">
              <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5">
                <h2 className="font-display text-base font-bold text-white">
                  Store Product Fields ({store.customFields.length})
                </h2>
                <div className="mt-3 divide-y divide-[#162747]">
                  {store.customFields.map((cf) => (
                    <div
                      key={cf.id}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <div>
                        <p className="text-sm font-semibold text-white">
                          {cf.label}
                        </p>
                        <p className="text-xs text-[#94A3B8]">
                          {cf.type} · {cf.required ? 'Required' : 'Optional'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateStore((prev) => ({
                            ...prev,
                            customFields: prev.customFields.filter(
                              (item) => item.id !== cf.id
                            ),
                          }));
                          notifySaved(`Removed field "${cf.label}".`);
                        }}
                        aria-label={`Remove ${cf.label}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#1B2E52] bg-[#081020] text-[#94A3B8] hover:text-rose-300"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5">
                <h3 className="font-display text-sm font-bold text-white">
                  Add Custom Field
                </h3>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <input
                    type="text"
                    value={fieldLabel}
                    onChange={(e) => setFieldLabel(e.target.value)}
                    placeholder="Field label"
                    className="h-11 rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none sm:col-span-2"
                  />
                  <select
                    value={fieldType}
                    onChange={(e) =>
                      setFieldType(
                        e.target.value as 'Text' | 'Number' | 'Dropdown'
                      )
                    }
                    className="h-11 rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                  >
                    <option value="Text">Text</option>
                    <option value="Number">Number</option>
                    <option value="Dropdown">Dropdown</option>
                  </select>
                </div>
                <div className="mt-4 flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      if (!fieldLabel.trim()) {
                        setLocalToast('Enter a field label.');
                        return;
                      }
                      onUpdateStore((prev) => ({
                        ...prev,
                        customFields: [
                          ...prev.customFields,
                          {
                            id: `scf-${Date.now()}`,
                            label: fieldLabel.trim(),
                            type: fieldType,
                            required: false,
                          },
                        ],
                      }));
                      setFieldLabel('');
                      notifySaved('Custom field added.');
                    }}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-4 text-sm font-bold text-white"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>Add Field</span>
                  </button>
                </div>
              </div>
            </div>
          ),
        };

      case 'metal-rates':
        return {
          title: 'Metal Rates',
          subtitle: 'Manage daily gold, silver and bullion prices per gram',
          body: (
            <div className="space-y-5">
              <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5 sm:p-6">
                <SettingsToggleRow
                  label="Display Live Metal Rates on Store"
                  description="Show configured metal rates banner to buyers"
                  checked={store.showMetalRatesOnStore}
                  onChange={(val) =>
                    onUpdateStore((prev) => ({
                      ...prev,
                      showMetalRatesOnStore: val,
                    }))
                  }
                />

                <div className="mt-3 space-y-3">
                  {store.metalRates.map((rate) => (
                    <div
                      key={rate.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#1B2E52] bg-[#081020] p-3.5"
                    >
                      <div>
                        <p className="text-sm font-semibold text-white">
                          {rate.metalName} · {rate.purity}
                        </p>
                        <p className="text-xs text-[#94A3B8]">Per 1 gram</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-[#00C6E8]">
                          ₹
                        </span>
                        <input
                          type="number"
                          value={rate.pricePerGram}
                          onChange={(e) =>
                            onUpdateStore((prev) => ({
                              ...prev,
                              metalRates: prev.metalRates.map((m) =>
                                m.id === rate.id
                                  ? { ...m, pricePerGram: e.target.value }
                                  : m
                              ),
                            }))
                          }
                          className="h-10 w-28 rounded-xl border border-[#1E355E] bg-[#071021] px-3 text-sm tabular-nums text-white focus:border-[#00C6E8] focus:outline-none"
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <SettingsSaveFooter
                  label="Save Metal Rates"
                  onSave={() => notifySaved('Metal rates updated.')}
                />
              </div>

              <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5">
                <h3 className="font-display text-sm font-bold text-white">
                  Add Metal Rate
                </h3>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <input
                    type="text"
                    value={metalName}
                    onChange={(e) => setMetalName(e.target.value)}
                    placeholder="Metal (e.g. Platinum)"
                    className="h-11 rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={metalPurity}
                    onChange={(e) => setMetalPurity(e.target.value)}
                    placeholder="Purity (e.g. 950)"
                    className="h-11 rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                  />
                  <input
                    type="number"
                    value={metalPrice}
                    onChange={(e) => setMetalPrice(e.target.value)}
                    placeholder="Price / gram (₹)"
                    className="h-11 rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm tabular-nums text-white focus:border-[#00C6E8] focus:outline-none"
                  />
                </div>
                <div className="mt-4 flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      if (!metalName.trim() || !metalPrice.trim()) {
                        setLocalToast('Enter metal name and price per gram.');
                        return;
                      }
                      onUpdateStore((prev) => ({
                        ...prev,
                        metalRates: [
                          ...prev.metalRates,
                          {
                            id: `mr-${Date.now()}`,
                            metalName: metalName.trim(),
                            purity: metalPurity.trim() || 'Standard',
                            pricePerGram: metalPrice.trim(),
                          },
                        ],
                      }));
                      setMetalName('');
                      setMetalPurity('');
                      setMetalPrice('');
                      notifySaved('Metal rate added.');
                    }}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-4 text-sm font-bold text-white"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>Add Rate</span>
                  </button>
                </div>
              </div>
            </div>
          ),
        };

      case 'product-type':
        return {
          title: 'Product Type',
          subtitle: 'Manage store product types and categories',
          body: (
            <div className="space-y-5">
              <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5">
                <h2 className="font-display text-base font-bold text-white">
                  Product Types ({store.productTypes.length})
                </h2>
                <div className="mt-2 divide-y divide-[#162747]">
                  {store.productTypes.map((pt) => (
                    <SettingsToggleRow
                      key={pt.id}
                      label={pt.name}
                      checked={pt.active}
                      onChange={(val) =>
                        onUpdateStore((prev) => ({
                          ...prev,
                          productTypes: prev.productTypes.map((item) =>
                            item.id === pt.id ? { ...item, active: val } : item
                          ),
                        }))
                      }
                    />
                  ))}
                </div>
                <SettingsSaveFooter
                  onSave={() => notifySaved('Product types updated.')}
                />
              </div>

              <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5">
                <h3 className="font-display text-sm font-bold text-white">
                  Add Product Type
                </h3>
                <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                  <input
                    type="text"
                    value={productTypeName}
                    onChange={(e) => setProductTypeName(e.target.value)}
                    placeholder="Category / Product type name"
                    className="h-11 flex-1 rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!productTypeName.trim()) {
                        setLocalToast('Enter a product type name.');
                        return;
                      }
                      onUpdateStore((prev) => ({
                        ...prev,
                        productTypes: [
                          ...prev.productTypes,
                          {
                            id: `pt-${Date.now()}`,
                            name: productTypeName.trim(),
                            active: true,
                          },
                        ],
                      }));
                      setProductTypeName('');
                      notifySaved('Product type added.');
                    }}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-4 text-sm font-bold text-white"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>Add Type</span>
                  </button>
                </div>
              </div>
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
      toastPosition={pageId === 'manage-app' ? 'top' : 'bottom'}
      onDismissToast={() => setLocalToast(null)}
    >
      {view.body}
    </SettingsSubPageShell>
  );
}

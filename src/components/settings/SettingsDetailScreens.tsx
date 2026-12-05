import {
  Check,
  ChevronDown,
  Copy,
  Download,
  ExternalLink,
  Play,
  Plus,
  QrCode,
  Star,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import type { CustomFieldRecord, CustomFieldUiType } from '../../services/customFieldsService';
import type { CouponRecord } from '../../services/couponsService';
import type { ShippingSettings } from '../../services/shippingSettingsService';
import type { CustomerGroupRecord } from '../../services/customerGroupsService';
import type { TaxSettings } from '../../services/taxSettingsService';
import type { CheckoutSettings } from '../../services/checkoutSettingsService';
import type { PrivacySettings } from '../../services/languagePrivacySettingsService';
import type { InventorySettings } from '../../services/inventorySettingsService';
import type { ReportPeriod, ReportSummary } from '../../services/reportsFeedbackService';
import type { ReferralSummary } from '../../services/referralSettingsService';
import type {
  CompanyDetailsData,
  SettingsDemoState,
  SettingsSectionId,
} from '../../types/settings';
import { KivoSellLogo } from '../brand/KivoSellLogo';
import {
  SettingsSaveFooter,
  SettingsSubPageShell,
  SettingsToggleRow,
} from './SettingsFormControls';

interface SettingsDetailScreenProps {
  sectionId: Exclude<SettingsSectionId, 'company-details' | 'logout'>;
  company: CompanyDetailsData;
  demoState: SettingsDemoState;
  onUpdateDemoState: (updater: (prev: SettingsDemoState) => SettingsDemoState) => void;
  onBack: () => void;
  onSuccessToast: (message: string) => void;
  catalogueSettingsLoading?: boolean;
  catalogueSettingsSaving?: boolean;
  catalogueSettingsError?: string | null;
  onRetryLoadCatalogueSettings?: () => void;
  onSaveCatalogueSettings?: (payload: {
    showPrices: boolean;
    showSku: boolean;
    whatsappEnquiry: boolean;
    catalogueLayout: 'grid' | 'list';
  }) => Promise<{ ok: boolean; error?: string }>;
  resellerSettingsLoading?: boolean;
  resellerSettingsSaving?: boolean;
  resellerSettingsError?: string | null;
  onRetryLoadResellerSettings?: () => void;
  onSaveResellerSettings?: (payload: {
    isEnabled: boolean;
    autoApproveRequests: boolean;
    defaultResellerMargin: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  customFields?: CustomFieldRecord[];
  customFieldsLoading?: boolean;
  customFieldsSaving?: boolean;
  customFieldsError?: string | null;
  onRetryLoadCustomFields?: () => void;
  onUpdateCustomFields?: (fields: CustomFieldRecord[]) => void;
  onCreateCustomField?: (payload: { label: string; type: CustomFieldUiType }) => Promise<{ ok: boolean; error?: string }>;
  onSaveCustomFields?: () => Promise<{ ok: boolean; error?: string }>;
  coupons?: CouponRecord[];
  couponsLoading?: boolean;
  couponsSaving?: boolean;
  couponsError?: string | null;
  onRetryLoadCoupons?: () => void;
  onUpdateCoupons?: (coupons: CouponRecord[]) => void;
  onCreateCoupon?: (payload: { code: string; discountPercent: number | string; minOrderAmount: number | string }) => Promise<{ ok: boolean; error?: string }>;
  onSaveCoupons?: () => Promise<{ ok: boolean; error?: string }>;
  shippingLoading?: boolean;
  shippingSaving?: boolean;
  shippingError?: string | null;
  onRetryLoadShipping?: () => void;
  onSaveShipping?: (settings: ShippingSettings) => Promise<{ ok: boolean; error?: string }>;
  facebookPixelLoading?: boolean;
  facebookPixelSaving?: boolean;
  facebookPixelError?: string | null;
  onRetryLoadFacebookPixel?: () => void;
  onSaveFacebookPixel?: (settings: { pixelId: string; trackViewContent: boolean; trackAddToCart: boolean; trackPurchase: boolean }) => Promise<{ ok: boolean; error?: string }>;
  paymentGatewayLoading?: boolean;
  paymentGatewaySaving?: boolean;
  paymentGatewayError?: string | null;
  onRetryLoadPaymentGateway?: () => void;
  onSavePaymentGateway?: (settings: { codEnabled: boolean; upiEnabled: boolean; onlineEnabled: boolean; upiId: string }) => Promise<{ ok: boolean; error?: string }>;
  taxSettingsLoading?: boolean;
  taxSettingsSaving?: boolean;
  taxSettingsError?: string | null;
  onRetryLoadTaxSettings?: () => void;
  onSaveTaxSettings?: (settings: TaxSettings) => Promise<{ ok: boolean; error?: string }>;
  checkoutSettingsLoading?: boolean;
  checkoutSettingsSaving?: boolean;
  checkoutSettingsError?: string | null;
  onRetryLoadCheckoutSettings?: () => void;
  onSaveCheckoutSettings?: (settings: CheckoutSettings) => Promise<{ ok: boolean; error?: string }>;
  languageSettingsLoading?: boolean;
  languageSettingsSaving?: boolean;
  languageSettingsError?: string | null;
  onRetryLoadLanguageSettings?: () => void;
  onSaveLanguageSettings?: (language: string) => Promise<{ ok: boolean; error?: string }>;
  privacySettingsLoading?: boolean;
  privacySettingsSaving?: boolean;
  privacySettingsError?: string | null;
  onRetryLoadPrivacySettings?: () => void;
  onSavePrivacySettings?: (settings: Partial<PrivacySettings>) => Promise<{ ok: boolean; error?: string }>;
  inventorySettingsLoading?: boolean;
  inventorySettingsSaving?: boolean;
  inventorySettingsError?: string | null;
  onRetryLoadInventorySettings?: () => void;
  onSaveInventorySettings?: (settings: InventorySettings) => Promise<{ ok: boolean; error?: string }>;
  customerGroups?: CustomerGroupRecord[];
  customerGroupsLoading?: boolean;
  customerGroupsSaving?: boolean;
  customerGroupsError?: string | null;
  onRetryLoadCustomerGroups?: () => void;
  onCreateCustomerGroup?: (input: { name: string; discountPercent: number | string }) => Promise<{ ok: boolean; error?: string }>;
  onDeleteCustomerGroup?: (groupId: string) => Promise<{ ok: boolean; error?: string }>;
  reportSummary?: ReportSummary;
  reportLoading?: boolean;
  reportError?: string | null;
  onLoadReportSummary?: (period: ReportPeriod) => Promise<void>;
  feedbackSaving?: boolean;
  feedbackError?: string | null;
  onSubmitFeedback?: (input: { category: string; message: string; rating?: number }) => Promise<{ ok: boolean; error?: string }>;
  referralSummary?: ReferralSummary;
  referralLoading?: boolean;
  referralSaving?: boolean;
  referralError?: string | null;
  onRetryLoadReferral?: () => void;
  onSaveReferral?: (input: { enabled: boolean; rewardType: string; rewardValue: number; terms: string }) => Promise<{ ok: boolean; error?: string }>;
  onCreateReferralInvite?: (email: string) => Promise<{ ok: boolean; error?: string }>;
  productDemoSaving?: boolean;
  productDemoError?: string | null;
  onSubmitProductDemo?: (input: { requestedBy: string; contactEmail: string; contactPhone?: string; preferredDate?: string; preferredChannel: 'video-call' | 'phone' | 'in-person'; message?: string }) => Promise<{ ok: boolean; error?: string }>;
}

const LANGUAGES = [
  { code: 'English', native: 'English' },
  { code: 'Hindi', native: 'हिन्दी' },
  { code: 'Gujarati', native: 'ગુજરાતી' },
  { code: 'Marathi', native: 'मराठी' },
  { code: 'Tamil', native: 'தமிழ்' },
  { code: 'Telugu', native: 'తెలుగు' },
];

const KNOWLEDGE_GUIDES = [
  {
    id: 'guide-1',
    title: 'How to create and organize your first digital catalogue',
    body: 'Use the + button on the Dashboard to create a catalogue, set a clear title, and add products from your camera, gallery, or product library.',
  },
  {
    id: 'guide-2',
    title: 'Sharing catalogues directly on WhatsApp',
    body: 'Tap the WhatsApp share icon on any catalogue card to share a clean mobile-ready storefront link with your buyers or reseller network.',
  },
  {
    id: 'guide-3',
    title: 'Configuring customer groups and reseller margins',
    body: 'Use Reseller Channel and Customer Groups in Business Management & Store Configuration to set wholesale tiers and custom discounts.',
  },
];

export function SettingsDetailScreen({
  sectionId,
  company,
  demoState,
  onUpdateDemoState,
  onBack,
  onSuccessToast,
  catalogueSettingsLoading = false,
  catalogueSettingsSaving = false,
  catalogueSettingsError = null,
  onRetryLoadCatalogueSettings,
  onSaveCatalogueSettings,
  resellerSettingsLoading = false,
  resellerSettingsSaving = false,
  resellerSettingsError = null,
  onRetryLoadResellerSettings,
  onSaveResellerSettings,
  customFields = [],
  customFieldsLoading = false,
  customFieldsSaving = false,
  customFieldsError = null,
  onRetryLoadCustomFields,
  onUpdateCustomFields,
  onCreateCustomField,
  onSaveCustomFields,
  coupons = [],
  couponsLoading = false,
  couponsSaving = false,
  couponsError = null,
  onRetryLoadCoupons,
  onUpdateCoupons,
  onCreateCoupon,
  onSaveCoupons,
  shippingLoading = false,
  shippingSaving = false,
  shippingError = null,
  onRetryLoadShipping,
  onSaveShipping,
  facebookPixelLoading = false,
  facebookPixelSaving = false,
  facebookPixelError = null,
  onRetryLoadFacebookPixel,
  onSaveFacebookPixel,
  paymentGatewayLoading = false,
  paymentGatewaySaving = false,
  paymentGatewayError = null,
  onRetryLoadPaymentGateway,
  onSavePaymentGateway,
  taxSettingsLoading = false,
  taxSettingsSaving = false,
  taxSettingsError = null,
  onRetryLoadTaxSettings,
  onSaveTaxSettings,
  checkoutSettingsLoading = false,
  checkoutSettingsSaving = false,
  checkoutSettingsError = null,
  onRetryLoadCheckoutSettings,
  onSaveCheckoutSettings,
  languageSettingsLoading = false,
  languageSettingsSaving = false,
  languageSettingsError = null,
  onRetryLoadLanguageSettings,
  onSaveLanguageSettings,
  privacySettingsLoading = false,
  privacySettingsSaving = false,
  privacySettingsError = null,
  onRetryLoadPrivacySettings,
  onSavePrivacySettings,
  inventorySettingsLoading = false,
  inventorySettingsSaving = false,
  inventorySettingsError = null,
  onRetryLoadInventorySettings,
  onSaveInventorySettings,
  customerGroups = demoState.customerGroups,
  customerGroupsLoading = false,
  customerGroupsSaving = false,
  customerGroupsError = null,
  onRetryLoadCustomerGroups,
  onCreateCustomerGroup,
  onDeleteCustomerGroup,
  reportSummary = { orderCount: 0, grossSales: 0, amountCollected: 0, outstandingAmount: 0 },
  reportLoading = false,
  reportError = null,
  onLoadReportSummary,
  feedbackSaving = false,
  feedbackError = null,
  onSubmitFeedback,
  productDemoSaving = false,
  productDemoError = null,
  onSubmitProductDemo,
  referralSummary = { code: '', enabled: false, rewardType: 'fixed_credit', rewardValue: 0, terms: '', invitedCount: 0, rewardedCount: 0 },
  referralLoading = false,
  referralSaving = false,
  referralError = null,
  onRetryLoadReferral,
  onSaveReferral,
  onCreateReferralInvite,
}: SettingsDetailScreenProps) {
  const [localToast, setLocalToast] = useState<string | null>(null);
  const companyQrCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [companyQrError, setCompanyQrError] = useState<string | null>(null);

  useEffect(() => {
    if (sectionId !== 'company-qr' || !companyQrCanvasRef.current || !storeUrl) return;
    setCompanyQrError(null);
    void QRCode.toCanvas(companyQrCanvasRef.current, storeUrl, {
      width: 256,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#050B18', light: '#FFFFFF' },
    }).catch(() => setCompanyQrError('Unable to generate the store QR code. Please try again.'));
  }, [sectionId, storeUrl]);


  // Local inputs for interactive demo forms
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberPhone, setNewMemberPhone] = useState('');
  const [newMemberRole, setNewMemberRole] = useState<
    'Admin' | 'Catalog Manager' | 'Order Staff'
  >('Catalog Manager');

  const [newFieldLabel, setNewFieldLabel] = useState('');
  const [newFieldType, setNewFieldType] = useState<
    'Text' | 'Number' | 'Dropdown'
  >('Text');

  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponDiscount, setNewCouponDiscount] = useState('10');
  const [newCouponMinOrder, setNewCouponMinOrder] = useState('500');

  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDiscount, setNewGroupDiscount] = useState('10');

  const [feedbackCategory, setFeedbackCategory] = useState('Feature Request');
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [ratingValue, setRatingValue] = useState(5);
  const [ratingNote, setRatingNote] = useState('');
  const [openGuideId, setOpenGuideId] = useState<string>('guide-1');
  const [guideSearch, setGuideSearch] = useState('');
  const [reportPeriod, setReportPeriod] = useState('Last 30 Days');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [demoContactName, setDemoContactName] = useState(company.companyName || '');
  const [demoContactEmail, setDemoContactEmail] = useState('');
  const [demoContactPhone, setDemoContactPhone] = useState(company.mobileNumber || '');
  const [demoPreferredDate, setDemoPreferredDate] = useState('');
  const [demoPreferredChannel, setDemoPreferredChannel] = useState<'video-call' | 'phone' | 'in-person'>('video-call');
  const [demoRequestMessage, setDemoRequestMessage] = useState('');
  const [referralEmail, setReferralEmail] = useState('');
  const [referralRewardValue, setReferralRewardValue] = useState('250');
  const [referralTerms, setReferralTerms] = useState('Reward is issued after the referred merchant completes onboarding and qualifies under the referral programme.');

  const showSaved = (msg: string) => {
    setLocalToast(msg);
    onSuccessToast(msg);
  };

  const handleCopyText = (key: string, text: string, label: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedKey(key);
    setLocalToast(`${label} copied.`);
    window.setTimeout(() => {
      setCopiedKey((curr) => (curr === key ? null : curr));
    }, 1800);
  };

  const storeSlug =
    company.companyName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'your-store';

  const storeUrl = `https://kivosell.app/${storeSlug}`;

  const renderContent = () => {
    switch (sectionId) {
      case 'team-access':
        return {
          title: 'Team Account Access',
          subtitle: 'Manage staff roles and catalogue permissions',
          body: (
            <div className="space-y-5">
              <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5">
                <h2 className="font-display text-base font-bold text-white">
                  Team Members ({demoState.teamMembers.length})
                </h2>
                <div className="mt-3 divide-y divide-[#162747]">
                  {demoState.teamMembers.map((member) => (
                    <div
                      key={member.id}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white truncate">
                          {member.name}
                        </p>
                        <p className="text-xs tabular-nums text-[#94A3B8]">
                          {member.phone} · {member.role}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateDemoState((prev) => ({
                            ...prev,
                            teamMembers: prev.teamMembers.filter(
                              (m) => m.id !== member.id
                            ),
                          }));
                          showSaved(`Removed ${member.name} from team access.`);
                        }}
                        aria-label={`Remove ${member.name}`}
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#1B2E52] bg-[#081020] text-[#94A3B8] hover:border-rose-400/50 hover:text-rose-300"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5">
                <h3 className="font-display text-sm font-bold text-white">
                  Invite New Member
                </h3>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <input
                    type="text"
                    value={newMemberName}
                    onChange={(e) => setNewMemberName(e.target.value)}
                    placeholder="Full name"
                    className="h-11 rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                  />
                  <input
                    type="tel"
                    value={newMemberPhone}
                    onChange={(e) => setNewMemberPhone(e.target.value)}
                    placeholder="+91 98765 00000"
                    className="h-11 rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                  />
                  <select
                    value={newMemberRole}
                    onChange={(e) =>
                      setNewMemberRole(
                        e.target.value as
                          | 'Admin'
                          | 'Catalog Manager'
                          | 'Order Staff'
                      )
                    }
                    className="h-11 rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                  >
                    <option value="Admin">Admin</option>
                    <option value="Catalog Manager">Catalog Manager</option>
                    <option value="Order Staff">Order Staff</option>
                  </select>
                </div>
                <div className="mt-4 flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      if (!newMemberName.trim()) {
                        setLocalToast('Please enter a team member name.');
                        return;
                      }
                      onUpdateDemoState((prev) => ({
                        ...prev,
                        teamMembers: [
                          ...prev.teamMembers,
                          {
                            id: `tm-${Date.now()}`,
                            name: newMemberName.trim(),
                            phone: newMemberPhone.trim() || '+91 98000 00000',
                            role: newMemberRole,
                          },
                        ],
                      }));
                      setNewMemberName('');
                      setNewMemberPhone('');
                      showSaved('Team member added to demo workspace.');
                    }}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-5 text-sm font-bold text-white hover:brightness-110"
                  >
                    <UserPlus className="h-4 w-4" aria-hidden="true" />
                    <span>Add Member</span>
                  </button>
                </div>
              </div>
            </div>
          ),
        };

      case 'refer-friend':
        return {
          title: 'Refer KivoSell to a Friend',
          subtitle: 'Invite merchants and manage your referral rewards',
          body: (
            <div className="space-y-5 rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5 sm:p-6">
              {referralError && <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-200">{referralError} {onRetryLoadReferral && <button type="button" onClick={onRetryLoadReferral} className="ml-2 underline">Retry</button>}</div>}
              {referralLoading ? <p className="text-sm text-[#94A3B8]">Loading referral programme...</p> : <>
                <div className="rounded-2xl border border-[#1261FF]/40 bg-gradient-to-br from-[#0F2142] to-[#09152B] p-5 text-center">
                  <p className="text-xs font-bold uppercase tracking-widest text-[#00C6E8]">YOUR REFERRAL CODE</p>
                  <p className="mt-2 font-display text-3xl font-bold tracking-wider text-white">{referralSummary.code || 'Not created yet'}</p>
                  <p className="mt-1.5 text-xs sm:text-sm text-[#94A3B8]">Reward: {referralSummary.rewardType === 'percentage_discount' ? '' : '₹'}{referralSummary.rewardValue} {referralSummary.rewardType === 'percentage_discount' ? '%' : 'store credit'} per qualified referral</p>
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                    <button type="button" disabled={!referralSummary.code} onClick={() => handleCopyText('ref-code', referralSummary.code, 'Referral code')} className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#1E355E] bg-[#081020] px-4 text-xs sm:text-sm font-semibold text-white disabled:opacity-40"><Copy className="h-4 w-4 text-[#00C6E8]" />Copy Code</button>
                    <button type="button" disabled={!referralSummary.code} onClick={() => handleCopyText('ref-link', `${storeUrl}?ref=${referralSummary.code}`, 'Invite link')} className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-4 text-xs sm:text-sm font-bold text-white disabled:opacity-40">Copy Invite Link</button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 text-center">
                  <div className="rounded-2xl border border-[#1B2E52] bg-[#081020] p-4"><p className="text-xs text-[#94A3B8]">Friends Invited</p><p className="mt-1 font-display text-2xl font-bold text-white">{referralSummary.invitedCount}</p></div>
                  <div className="rounded-2xl border border-[#1B2E52] bg-[#081020] p-4"><p className="text-xs text-[#94A3B8]">Rewards Issued</p><p className="mt-1 font-display text-2xl font-bold text-[#00C6E8]">{referralSummary.rewardedCount}</p></div>
                </div>
                <SettingsToggleRow label="Enable Referral Programme" description="Allow your referral code to be used for new merchant invitations" checked={referralSummary.enabled} onChange={async (enabled) => { if (!onSaveReferral) return; const result = await onSaveReferral({ enabled, rewardType: referralSummary.rewardType, rewardValue: referralSummary.rewardValue, terms: referralSummary.terms }); if (!result.ok) setLocalToast(result.error || 'Unable to update referral programme.'); }} />
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-[#94A3B8]">Reward value</label>
                  <input type="number" min="0" max="1000000" value={referralRewardValue} onChange={(e) => setReferralRewardValue(e.target.value)} className="h-11 w-full rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm text-white" />
                  <textarea value={referralTerms} onChange={(e) => setReferralTerms(e.target.value)} rows={3} maxLength={1000} className="w-full rounded-xl border border-[#1E355E] bg-[#071021] p-3.5 text-sm text-white" />
                  <button type="button" disabled={referralSaving || !onSaveReferral} onClick={async () => { if (!onSaveReferral) return; const result = await onSaveReferral({ enabled: referralSummary.enabled, rewardType: referralSummary.rewardType || 'fixed_credit', rewardValue: Number(referralRewardValue), terms: referralTerms }); if (result.ok) showSaved('Referral programme saved.'); else setLocalToast(result.error || 'Unable to save referral programme.'); }} className="inline-flex min-h-[42px] w-full items-center justify-center rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-4 text-sm font-bold text-white disabled:opacity-50">{referralSaving ? 'Saving...' : 'Save Referral Programme'}</button>
                </div>
                <div className="space-y-2 border-t border-[#162747] pt-4">
                  <h3 className="text-sm font-bold text-white">Record an invitation</h3>
                  <input type="email" value={referralEmail} onChange={(e) => setReferralEmail(e.target.value)} placeholder="Friend's email address" className="h-11 w-full rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm text-white" />
                  <button type="button" disabled={!referralSummary.enabled || referralSaving || !onCreateReferralInvite} onClick={async () => { if (!onCreateReferralInvite) return; const result = await onCreateReferralInvite(referralEmail); if (result.ok) { setReferralEmail(''); showSaved('Invitation recorded. Share the copied invite link with your friend.'); } else setLocalToast(result.error || 'Unable to record invitation.'); }} className="inline-flex min-h-[42px] w-full items-center justify-center rounded-xl border border-[#1E355E] bg-[#081020] px-4 text-sm font-semibold text-[#00C6E8] disabled:opacity-50">Record Invitation</button>
                  <p className="text-xs text-[#94A3B8]">This records the invite in KivoSell; it does not send an email automatically.</p>
                </div>
              </>}
            </div>
          ),
        };

      case 'product-demo':
        return {
          title: 'Product Demo',
          subtitle: 'Guided feature walkthroughs for your storefront',
          body: (
            <div className="space-y-4 rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5 sm:p-6">
              {[
                {
                  title: '1. Creating Digital Catalogues in 60 Seconds',
                  duration: '2 min walkthrough',
                },
                {
                  title: '2. Sharing WhatsApp Ready Product Links',
                  duration: '3 min walkthrough',
                },
                {
                  title: '3. Managing Reseller Margins & Enquiries',
                  duration: '4 min walkthrough',
                },
              ].map((video) => (
                <div
                  key={video.title}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[#1B2E52] bg-[#081020] p-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white">
                      {video.title}
                    </p>
                    <p className="mt-0.5 text-xs text-[#94A3B8]">
                      {video.duration}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setLocalToast(`Playing preview: ${video.title}`)
                    }
                    aria-label={`Play ${video.title}`}
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] text-white"
                  >
                    <Play className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              ))}

              {productDemoError && <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-200">{productDemoError}</div>}
              <div className="space-y-3 border-t border-[#162747] pt-4">
                <h3 className="text-sm font-bold text-white">Request a personal demo</h3>
                <input value={demoContactName} onChange={(e) => setDemoContactName(e.target.value)} placeholder="Your name" maxLength={100} className="h-11 w-full rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm text-white" />
                <input type="email" value={demoContactEmail} onChange={(e) => setDemoContactEmail(e.target.value)} placeholder="Contact email" maxLength={254} className="h-11 w-full rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm text-white" />
                <input type="tel" value={demoContactPhone} onChange={(e) => setDemoContactPhone(e.target.value)} placeholder="Contact phone (optional)" maxLength={30} className="h-11 w-full rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm text-white" />
                <label className="block text-xs font-semibold text-[#94A3B8]">Preferred date (optional)</label>
                <input type="datetime-local" value={demoPreferredDate} onChange={(e) => setDemoPreferredDate(e.target.value)} min={new Date().toISOString().slice(0,16)} className="h-11 w-full rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm text-white" />
                <select value={demoPreferredChannel} onChange={(e) => setDemoPreferredChannel(e.target.value as typeof demoPreferredChannel)} className="h-11 w-full rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm text-white">
                  <option value="video-call">Video call</option><option value="phone">Phone call</option><option value="in-person">In person</option>
                </select>
                <textarea value={demoRequestMessage} onChange={(e) => setDemoRequestMessage(e.target.value)} placeholder="What would you like us to cover? (optional)" rows={3} maxLength={1000} className="w-full rounded-xl border border-[#1E355E] bg-[#071021] p-3.5 text-sm text-white" />
                <button type="button" disabled={productDemoSaving || !onSubmitProductDemo} onClick={async () => { if (!onSubmitProductDemo || productDemoSaving) return; const result = await onSubmitProductDemo({ requestedBy: demoContactName, contactEmail: demoContactEmail, contactPhone: demoContactPhone, preferredDate: demoPreferredDate ? new Date(demoPreferredDate).toISOString() : undefined, preferredChannel: demoPreferredChannel, message: demoRequestMessage }); if (result.ok) { setDemoRequestMessage(''); showSaved('Demo request submitted. Our team can follow up using your contact details.'); } else setLocalToast(result.error || 'Unable to submit demo request.'); }} className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-5 text-sm font-bold text-white disabled:opacity-50">{productDemoSaving ? 'Submitting...' : 'Submit Demo Request'}</button>
              </div>
            </div>
          ),
        };

      case 'follow-us':
        return {
          title: 'Follow Us',
          subtitle: 'Stay updated with KivoSell releases and merchant tips',
          body: (
            <div className="space-y-3 rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5">
              {[
                { platform: 'Instagram', handle: '@kivosell.app' },
                { platform: 'YouTube', handle: 'KivoSell Official' },
                { platform: 'LinkedIn', handle: 'KivoSell Commerce' },
                { platform: 'X (Twitter)', handle: '@kivosell' },
              ].map((social) => (
                <div
                  key={social.platform}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[#1B2E52] bg-[#081020] px-4 py-3.5"
                >
                  <div>
                    <p className="text-sm font-semibold text-white">
                      {social.platform}
                    </p>
                    <p className="text-xs text-[#94A3B8]">{social.handle}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyText(
                        social.platform,
                        social.handle,
                        `${social.platform} handle`
                      )
                    }
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#1E355E] bg-[#0D1729] px-3 text-xs font-semibold text-[#00C6E8] hover:border-[#00C6E8]/60"
                  >
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy Handle</span>
                  </button>
                </div>
              ))}
            </div>
          ),
        };

      case 'knowledge-center': {
        const filteredGuides = KNOWLEDGE_GUIDES.filter((g) =>
          g.title.toLowerCase().includes(guideSearch.trim().toLowerCase())
        );
        return {
          title: 'Knowledge Center',
          subtitle: 'Help articles and merchant best practices',
          body: (
            <div className="space-y-4 rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5">
              <input
                type="search"
                value={guideSearch}
                onChange={(e) => setGuideSearch(e.target.value)}
                placeholder="Search help articles..."
                className="h-11 w-full rounded-xl border border-[#1E355E] bg-[#071021] px-4 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
              />
              <div className="divide-y divide-[#162747]">
                {filteredGuides.map((guide) => {
                  const isOpen = openGuideId === guide.id;
                  return (
                    <div key={guide.id} className="py-3">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenGuideId(isOpen ? '' : guide.id)
                        }
                        className="flex w-full items-center justify-between gap-3 text-left"
                      >
                        <span className="text-sm font-semibold text-white">
                          {guide.title}
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-[#00C6E8] transition-transform ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[#94A3B8]">
                          {guide.body}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ),
        };
      }

      case 'reseller-channel':
        return {
          title: 'Reseller Channel',
          subtitle: 'Control reseller onboarding and margins',
          body: (
            <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5 sm:p-6">
              {resellerSettingsError && (
                <div
                  role="alert"
                  className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs sm:text-sm text-rose-200"
                >
                  <span className="min-w-0 flex-1">{resellerSettingsError}</span>
                  {onRetryLoadResellerSettings && (
                    <button
                      type="button"
                      onClick={onRetryLoadResellerSettings}
                      className="rounded-lg border border-rose-400/40 bg-rose-500/15 px-3 py-1 text-xs font-semibold text-white hover:bg-rose-500/25"
                    >
                      Retry
                    </button>
                  )}
                </div>
              )}

              {resellerSettingsLoading ? (
                <div className="space-y-3 py-2" aria-busy="true">
                  <div className="h-14 animate-pulse rounded-xl bg-[#132240]" />
                  <div className="h-14 animate-pulse rounded-xl bg-[#132240]" />
                  <div className="h-12 animate-pulse rounded-xl bg-[#132240]" />
                </div>
              ) : (
                <>
                  <div className="divide-y divide-[#162747]">
                    <SettingsToggleRow
                      label="Enable Reseller Channel"
                      description="Allow approved resellers to share and sell your catalogues"
                      checked={demoState.resellerEnabled}
                      onChange={(val) =>
                        onUpdateDemoState((prev) => ({
                          ...prev,
                          resellerEnabled: val,
                        }))
                      }
                    />
                    <SettingsToggleRow
                      label="Auto-Approve Reseller Requests"
                      description="Immediately grant access when resellers sign up"
                      checked={demoState.resellerAutoApprove}
                      onChange={(val) =>
                        onUpdateDemoState((prev) => ({
                          ...prev,
                          resellerAutoApprove: val,
                        }))
                      }
                    />
                  </div>

                  <div className="mt-4">
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                      Default Reseller Margin (%)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={80}
                      value={demoState.resellerMarginPercent}
                      onChange={(e) =>
                        onUpdateDemoState((prev) => ({
                          ...prev,
                          resellerMarginPercent: e.target.value,
                        }))
                      }
                      className="h-12 w-full rounded-xl border border-[#1E355E] bg-[#071021] px-4 text-sm tabular-nums text-white focus:border-[#00C6E8] focus:outline-none"
                    />
                  </div>
                </>
              )}

              <SettingsSaveFooter
                label={resellerSettingsSaving ? 'Saving...' : 'Save Changes'}
                disabled={resellerSettingsLoading || resellerSettingsSaving}
                onSave={() => {
                  setLocalToast(null);
                  if (!onSaveResellerSettings) {
                    showSaved('Reseller channel settings saved.');
                    return;
                  }
                  void onSaveResellerSettings({
                    isEnabled: demoState.resellerEnabled,
                    autoApproveRequests: demoState.resellerAutoApprove,
                    defaultResellerMargin: demoState.resellerMarginPercent,
                  }).then((res) => {
                    if (res.ok) {
                      showSaved('Reseller channel settings saved.');
                    }
                  });
                }}
              />
            </div>
          ),
        };

      case 'custom-fields':
        return {
          title: 'Custom Fields',
          subtitle: 'Customize product attributes shown in catalogues',
          body: (
            <div className="space-y-5">
              {customFieldsError && (
                <div role="alert" className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
                  <p>{customFieldsError}</p>
                  {onRetryLoadCustomFields && (
                    <button type="button" onClick={onRetryLoadCustomFields} className="mt-2 font-semibold underline">
                      Try again
                    </button>
                  )}
                </div>
              )}
              <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5">
                <h2 className="font-display text-base font-bold text-white">
                  Active Product Fields
                </h2>
                {customFieldsLoading ? (
                  <p className="py-5 text-sm text-[#94A3B8]">Loading custom fields...</p>
                ) : customFields.length === 0 ? (
                  <p className="py-5 text-sm text-[#94A3B8]">No custom product fields yet. Add your first field below.</p>
                ) : (
                  <div className="mt-2 divide-y divide-[#162747]">
                    {customFields.map((field) => (
                      <SettingsToggleRow
                        key={field.id}
                        label={field.label}
                        description={`Input type: ${field.type}`}
                        checked={field.enabled}
                        onChange={(val) => onUpdateCustomFields?.(
                          customFields.map((item) => item.id === field.id ? { ...item, enabled: val } : item)
                        )}
                      />
                    ))}
                  </div>
                )}
                <SettingsSaveFooter
                  label={customFieldsSaving ? 'Saving...' : 'Save Changes'}
                  disabled={customFieldsLoading || customFieldsSaving || customFields.length === 0 || !onSaveCustomFields}
                  onSave={async () => {
                    const result = await onSaveCustomFields?.();
                    if (result?.ok) showSaved('Custom fields saved to Supabase.');
                    else if (result?.error) setLocalToast(result.error);
                  }}
                />
              </div>

              <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5">
                <h3 className="font-display text-sm font-bold text-white">
                  Add Custom Field
                </h3>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <input
                    type="text"
                    value={newFieldLabel}
                    onChange={(e) => setNewFieldLabel(e.target.value)}
                    placeholder="Field name (e.g. Warranty)"
                    className="h-11 rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none sm:col-span-2"
                  />
                  <select
                    value={newFieldType}
                    onChange={(e) => setNewFieldType(e.target.value as CustomFieldUiType)}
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
                    disabled={customFieldsSaving || !onCreateCustomField}
                    onClick={async () => {
                      if (!newFieldLabel.trim()) {
                        setLocalToast('Please enter a custom field name.');
                        return;
                      }
                      const result = await onCreateCustomField?.({
                        label: newFieldLabel.trim(),
                        type: newFieldType,
                      });
                      if (result?.ok) {
                        setNewFieldLabel('');
                        showSaved('Custom field added to Supabase.');
                      } else if (result?.error) {
                        setLocalToast(result.error);
                      }
                    }}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-4 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>{customFieldsSaving ? 'Saving...' : 'Add Field'}</span>
                  </button>
                </div>
              </div>
            </div>
          ),
        };

      case 'company-qr':
        return {
          title: 'Company QR Code',
          subtitle: 'Let buyers scan to open your digital catalogue',
          body: (
            <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-6 text-center">
              <p className="font-display text-lg font-bold text-white">
                {company.companyName.trim() || 'Your KivoSell Store'}
              </p>
              <p className="mt-0.5 text-xs text-[#94A3B8]">{storeUrl}</p>

              <div className="mx-auto my-6 flex min-h-52 w-52 items-center justify-center rounded-3xl border border-[#1E355E] bg-white p-3 shadow-xl">
                <canvas
                  ref={companyQrCanvasRef}
                  aria-label={`QR code for ${company.companyName.trim() || 'your KivoSell Store'}`}
                  className="h-48 w-48 max-w-full"
                />
              </div>
              {companyQrError && <p role="alert" className="mb-3 text-xs text-rose-300">{companyQrError}</p>}

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    handleCopyText('qr-url', storeUrl, 'Storefront link')
                  }
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#1E355E] bg-[#081020] px-4 text-sm font-semibold text-white hover:border-[#00C6E8]/60"
                >
                  <Copy className="h-4 w-4 text-[#00C6E8]" aria-hidden="true" />
                  <span>Copy Store Link</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const canvas = companyQrCanvasRef.current;
                    if (!canvas || !storeUrl) {
                      setCompanyQrError('QR code is not ready yet. Please try again.');
                      return;
                    }
                    const link = document.createElement('a');
                    link.href = canvas.toDataURL('image/png');
                    link.download = 'kivosell-store-qr.png';
                    link.click();
                    showSaved('Store QR code downloaded.');
                  }}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-5 text-sm font-bold text-white hover:brightness-110"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>Download QR</span>
                </button>
              </div>
            </div>
          ),
        };

      case 'reports':
        return {
          title: 'Reports',
          subtitle: 'Catalogue engagement and order summaries',
          body: (
            <div className="space-y-4 rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <select
                  value={reportPeriod}
                  onChange={(e) => { const next = e.target.value as ReportPeriod; setReportPeriod(next); void onLoadReportSummary?.(next); }}
                  className="h-11 rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                >
                  <option value="Today">Today</option>
                  <option value="Last 7 Days">Last 7 Days</option>
                  <option value="Last 30 Days">Last 30 Days</option>
                  <option value="All Time">All Time</option>
                </select>
                <button
                  type="button"
                  onClick={() => {
                    const csv = ['Metric,Value', `Orders,${reportSummary.orderCount}`, `Gross Sales,${reportSummary.grossSales}`, `Collected,${reportSummary.amountCollected}`, `Outstanding,${reportSummary.outstandingAmount}`].join('\n');
                    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
                    const link = document.createElement('a');
                    link.href = url;
                    link.download = `kivosell-report-${reportPeriod.toLowerCase().replaceAll(' ', '-')}.csv`;
                    link.click();
                    URL.revokeObjectURL(url);
                  }}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-4 text-xs sm:text-sm font-bold text-white"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>Export Report</span>
                </button>
              </div>

              {reportError && <p role="alert" className="text-sm text-rose-300">{reportError}</p>}
              {reportLoading && <p className="text-xs text-[#94A3B8]">Loading report data…</p>}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {[
                  { label: 'Orders Received', value: String(reportSummary.orderCount) },
                  { label: 'Gross Sales', value: reportSummary.grossSales.toLocaleString('en-IN', { style: 'currency', currency: 'INR' }) },
                  { label: 'Amount Collected', value: reportSummary.amountCollected.toLocaleString('en-IN', { style: 'currency', currency: 'INR' }) },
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

      case 'plans-billing':
        return {
          title: 'Plans & Billing',
          subtitle: 'Manage your KivoSell subscription tier',
          body: (
            <div className="space-y-4">
              <div className="rounded-3xl border border-[#1261FF]/45 bg-gradient-to-r from-[#0D1729] to-[#102347] p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#00C6E8]">
                  CURRENT PLAN
                </p>
                <p className="mt-1 font-display text-xl font-bold text-white">
                  KivoSell Premium Plan Trial
                </p>
                <p className="mt-1 text-xs sm:text-sm text-[#94A3B8]">
                  14 days remaining · Selected tier: {demoState.selectedDemoPlan}
                </p>
              </div>

              <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-white">
                    Billing Cycle
                  </span>
                  <div className="inline-flex rounded-xl border border-[#1E355E] bg-[#081020] p-1">
                    {(['monthly', 'yearly'] as const).map((cycle) => (
                      <button
                        key={cycle}
                        type="button"
                        onClick={() =>
                          onUpdateDemoState((prev) => ({
                            ...prev,
                            billingCycle: cycle,
                          }))
                        }
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize ${
                          demoState.billingCycle === cycle
                            ? 'bg-gradient-to-r from-[#1261FF] to-[#00C6E8] text-white'
                            : 'text-[#94A3B8]'
                        }`}
                      >
                        {cycle}
                      </button>
                    ))}
                  </div>
                </div>

                {(
                  [
                    {
                      name: 'Starter',
                      price:
                        demoState.billingCycle === 'monthly'
                          ? '₹499/mo'
                          : '₹4,999/yr',
                      desc: 'Up to 10 catalogues & WhatsApp sharing',
                    },
                    {
                      name: 'Growth',
                      price:
                        demoState.billingCycle === 'monthly'
                          ? '₹999/mo'
                          : '₹9,999/yr',
                      desc: 'Unlimited catalogues, reseller channel & labels',
                    },
                    {
                      name: 'Enterprise',
                      price:
                        demoState.billingCycle === 'monthly'
                          ? '₹2,499/mo'
                          : '₹24,999/yr',
                      desc: 'Multi-team access, custom domain & priority support',
                    },
                  ] as const
                ).map((plan) => {
                  const selected = demoState.selectedDemoPlan === plan.name;
                  return (
                    <button
                      key={plan.name}
                      type="button"
                      onClick={() =>
                        onUpdateDemoState((prev) => ({
                          ...prev,
                          selectedDemoPlan: plan.name,
                        }))
                      }
                      className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-4 text-left transition-colors ${
                        selected
                          ? 'border-[#00C6E8] bg-[#122446]'
                          : 'border-[#1B2E52] bg-[#081020] hover:border-[#2C4B84]'
                      }`}
                    >
                      <div>
                        <p className="font-display text-sm font-bold text-white">
                          {plan.name}
                        </p>
                        <p className="mt-0.5 text-xs text-[#94A3B8]">
                          {plan.desc}
                        </p>
                      </div>
                      <span className="shrink-0 font-display text-sm font-bold text-[#00C6E8] tabular-nums">
                        {plan.price}
                      </span>
                    </button>
                  );
                })}

                <SettingsSaveFooter
                  label="Save Plan Preference"
                  onSave={() =>
                    showSaved(
                      `Selected ${demoState.selectedDemoPlan} (${demoState.billingCycle}) plan preview.`
                    )
                  }
                />
              </div>
            </div>
          ),
        };

      case 'tax-settings':
        return {
          title: 'Tax Settings',
          subtitle: 'Configure GST registration and tax rules',
          body: (
            <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5 sm:p-6">
              {taxSettingsError && <div role="alert" className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-200">{taxSettingsError} {onRetryLoadTaxSettings && <button type="button" onClick={onRetryLoadTaxSettings} className="ml-2 underline">Retry</button>}</div>}
              {taxSettingsLoading ? <p className="text-sm text-[#94A3B8]">Loading tax settings...</p> : <>
              <div className="divide-y divide-[#162747]">
                <SettingsToggleRow
                  label="Enable GST / Tax Calculation"
                  description="Apply configured tax rate to catalogue orders"
                  checked={demoState.taxEnabled}
                  onChange={(val) =>
                    onUpdateDemoState((prev) => ({ ...prev, taxEnabled: val }))
                  }
                />
                <SettingsToggleRow
                  label="Product Prices Include Tax"
                  description="Display tax-inclusive pricing to buyers"
                  checked={demoState.pricesIncludeTax}
                  onChange={(val) =>
                    onUpdateDemoState((prev) => ({
                      ...prev,
                      pricesIncludeTax: val,
                    }))
                  }
                />
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                    GSTIN Number
                  </label>
                  <input
                    type="text"
                    value={demoState.gstNumber}
                    onChange={(e) =>
                      onUpdateDemoState((prev) => ({
                        ...prev,
                        gstNumber: e.target.value.toUpperCase(),
                      }))
                    }
                    placeholder="27AABCK4821L1Z5"
                    className="h-12 w-full rounded-xl border border-[#1E355E] bg-[#071021] px-4 text-sm uppercase text-white focus:border-[#00C6E8] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                    Default Tax Slab (%)
                  </label>
                  <select
                    value={demoState.defaultTaxRate}
                    onChange={(e) =>
                      onUpdateDemoState((prev) => ({
                        ...prev,
                        defaultTaxRate: e.target.value,
                      }))
                    }
                    className="h-12 w-full rounded-xl border border-[#1E355E] bg-[#071021] px-4 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                  >
                    {['0', '5', '12', '18', '28'].map((rate) => (
                      <option key={rate} value={rate}>
                        {rate}% GST
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <SettingsSaveFooter disabled={taxSettingsSaving || taxSettingsLoading} onSave={async () => { if (!onSaveTaxSettings) return; const result = await onSaveTaxSettings({ enabled: demoState.taxEnabled, taxName: 'GST', gstNumber: demoState.gstNumber, defaultRate: demoState.defaultTaxRate, pricesIncludeTax: demoState.pricesIncludeTax }); if (result.ok) showSaved('Tax settings saved.'); else setLocalToast(result.error || 'Unable to save tax settings.'); }} />
              </>}
            </div>
          ),
        };

      case 'payment-gateway':
        return {
          title: 'Payment Gateway Settings',
          subtitle: 'Configure storefront checkout payment preferences',
          body: (
            <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5 sm:p-6">
              {paymentGatewayError && (
                <div role="alert" className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-200">
                  {paymentGatewayError}
                  {onRetryLoadPaymentGateway && <button type="button" onClick={onRetryLoadPaymentGateway} className="ml-2 underline">Retry</button>}
                </div>
              )}
              {paymentGatewayLoading ? <p className="text-sm text-[#94A3B8]">Loading payment preferences...</p> : (
                <>
                  <div className="divide-y divide-[#162747]">
                    <SettingsToggleRow
                      label="Cash on Delivery (COD)"
                      description="Allow customers to pay upon order delivery"
                      checked={demoState.paymentCodEnabled}
                      onChange={(val) => onUpdateDemoState((prev) => ({ ...prev, paymentCodEnabled: val }))}
                    />
                    <SettingsToggleRow
                      label="UPI / QR Payments"
                      description="Save your business UPI details for direct transfers"
                      checked={demoState.paymentUpiEnabled}
                      onChange={(val) => onUpdateDemoState((prev) => ({ ...prev, paymentUpiEnabled: val }))}
                    />
                    <SettingsToggleRow
                      label="Online Card & Netbanking"
                      description="Save checkout preference; a live gateway and verified credentials are still required to process payments"
                      checked={demoState.paymentOnlineEnabled}
                      onChange={(val) => onUpdateDemoState((prev) => ({ ...prev, paymentOnlineEnabled: val }))}
                    />
                  </div>
                  <div className="mt-4">
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                      Merchant UPI ID
                    </label>
                    <input
                      type="text"
                      value={demoState.upiId}
                      onChange={(e) => onUpdateDemoState((prev) => ({ ...prev, upiId: e.target.value }))}
                      placeholder="yourstore@upi"
                      autoComplete="off"
                      className="h-12 w-full rounded-xl border border-[#1E355E] bg-[#071021] px-4 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                    />
                  </div>
                  <SettingsSaveFooter
                    label={paymentGatewaySaving ? 'Saving...' : 'Save Changes'}
                    disabled={paymentGatewaySaving}
                    onSave={async () => {
                      if (!onSavePaymentGateway || paymentGatewaySaving) return;
                      const result = await onSavePaymentGateway({
                        codEnabled: demoState.paymentCodEnabled,
                        upiEnabled: demoState.paymentUpiEnabled,
                        onlineEnabled: demoState.paymentOnlineEnabled,
                        upiId: demoState.upiId,
                      });
                      if (result.ok) showSaved('Payment preferences saved.');
                      else setLocalToast(result.error || 'Unable to save payment preferences.');
                    }}
                  />
                  <p className="mt-3 text-xs leading-relaxed text-[#94A3B8]">
                    These are checkout preferences only. Online payment collection remains inactive until a supported gateway is connected and its credentials are securely configured.
                  </p>
                </>
              )}
            </div>
          ),
        };

      case 'shipping-cost':
        return {
          title: 'Shipping Cost Settings',
          subtitle: 'Define delivery fees and free-shipping rules',
          body: (
            <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5 sm:p-6 space-y-4">
              {shippingError && (
                <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-200">
                  {shippingError}
                  {onRetryLoadShipping && <button type="button" onClick={onRetryLoadShipping} className="ml-2 underline">Retry</button>}
                </div>
              )}
              {shippingLoading ? <p className="text-sm text-[#94A3B8]">Loading shipping settings...</p> : (
                <>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    {([
                      { id: 'free', label: 'Free Shipping' },
                      { id: 'flat', label: 'Flat Rate' },
                      { id: 'threshold', label: 'Order Threshold' },
                    ] as const).map((mode) => (
                      <button key={mode.id} type="button" onClick={() => onUpdateDemoState((prev) => ({ ...prev, shippingMode: mode.id }))} className={`min-h-[46px] rounded-xl border px-3 text-sm font-semibold transition-colors ${demoState.shippingMode === mode.id ? 'border-[#00C6E8] bg-gradient-to-r from-[#1261FF]/25 to-[#00C6E8]/20 text-white' : 'border-[#1E355E] bg-[#081020] text-[#94A3B8] hover:text-white'}`}>
                        {mode.label}
                      </button>
                    ))}
                  </div>
                  {demoState.shippingMode !== 'free' && (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">Flat Delivery Fee (₹)</label>
                        <input type="number" min={0} value={demoState.flatShippingFee} onChange={(e) => onUpdateDemoState((prev) => ({ ...prev, flatShippingFee: e.target.value }))} className="h-12 w-full rounded-xl border border-[#1E355E] bg-[#071021] px-4 text-sm tabular-nums text-white focus:border-[#00C6E8] focus:outline-none" />
                      </div>
                      {demoState.shippingMode === 'threshold' && (
                        <div>
                          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">Free Shipping Above (₹)</label>
                          <input type="number" min={0} value={demoState.freeShippingThreshold} onChange={(e) => onUpdateDemoState((prev) => ({ ...prev, freeShippingThreshold: e.target.value }))} className="h-12 w-full rounded-xl border border-[#1E355E] bg-[#071021] px-4 text-sm tabular-nums text-white focus:border-[#00C6E8] focus:outline-none" />
                        </div>
                      )}
                    </div>
                  )}
                  <SettingsSaveFooter label={shippingSaving ? 'Saving...' : 'Save Changes'} disabled={shippingSaving} onSave={async () => {
                    if (!onSaveShipping || shippingSaving) return;
                    const result = await onSaveShipping({ mode: demoState.shippingMode, flatFee: demoState.flatShippingFee, freeThreshold: demoState.freeShippingThreshold });
                    if (result.ok) showSaved('Shipping cost settings saved.');
                    else setLocalToast(result.error || 'Unable to save shipping settings.');
                  }} />
                </>
              )}
            </div>
          ),
        };

      case 'coupons':
        return {
          title: 'Coupons',
          subtitle: 'Manage storefront promo codes and discounts',
          body: (
            <div className="space-y-5">
              {couponsError && (
                <div role="alert" className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
                  <p>{couponsError}</p>
                  {onRetryLoadCoupons && <button type="button" onClick={onRetryLoadCoupons} className="mt-2 font-semibold underline">Try again</button>}
                </div>
              )}
              <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5">
                <h2 className="font-display text-base font-bold text-white">Store Coupons ({coupons.length})</h2>
                {couponsLoading ? <p className="py-5 text-sm text-[#94A3B8]">Loading coupons...</p> : coupons.length === 0 ? <p className="py-5 text-sm text-[#94A3B8]">No coupons created yet.</p> : (
                  <div className="mt-2 divide-y divide-[#162747]">
                    {coupons.map((coupon) => (
                      <SettingsToggleRow key={coupon.id} label={coupon.code + ' — ' + coupon.discountPercent + '% OFF'} description={'Minimum order ₹' + coupon.minOrderAmount} checked={coupon.active} onChange={(val) => onUpdateCoupons?.(coupons.map((c) => c.id === coupon.id ? { ...c, active: val } : c))} />
                    ))}
                  </div>
                )}
                <SettingsSaveFooter label={couponsSaving ? 'Saving...' : 'Save Changes'} onSave={async () => {
                  if (!onSaveCoupons || couponsSaving) return;
                  const result = await onSaveCoupons();
                  if (result.ok) showSaved('Coupon status updated.');
                  else setLocalToast(result.error || 'Unable to save coupon statuses.');
                }} />
              </div>
              <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5">
                <h3 className="font-display text-sm font-bold text-white">Create New Coupon</h3>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <input type="text" value={newCouponCode} onChange={(e) => setNewCouponCode(e.target.value.toUpperCase())} placeholder="CODE20" className="h-11 rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm uppercase text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none" />
                  <input type="number" min={1} max={100} value={newCouponDiscount} onChange={(e) => setNewCouponDiscount(e.target.value)} placeholder="Discount %" className="h-11 rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm tabular-nums text-white focus:border-[#00C6E8] focus:outline-none" />
                  <input type="number" min={0} value={newCouponMinOrder} onChange={(e) => setNewCouponMinOrder(e.target.value)} placeholder="Min Order ₹" className="h-11 rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm tabular-nums text-white focus:border-[#00C6E8] focus:outline-none" />
                </div>
                <div className="mt-4 flex justify-end">
                  <button type="button" disabled={couponsSaving} onClick={async () => {
                    if (!newCouponCode.trim()) { setLocalToast('Please enter a coupon code.'); return; }
                    if (!onCreateCoupon) return;
                    const result = await onCreateCoupon({ code: newCouponCode, discountPercent: newCouponDiscount, minOrderAmount: newCouponMinOrder });
                    if (!result.ok) { setLocalToast(result.error || 'Unable to create coupon.'); return; }
                    setNewCouponCode('');
                    showSaved('New promo coupon added.');
                  }} className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-4 text-sm font-bold text-white disabled:opacity-60">
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>{couponsSaving ? 'Saving...' : 'Add Coupon'}</span>
                  </button>
                </div>
              </div>
            </div>
          ),
        };

      case 'inventory-settings':
        return {
          title: 'Inventory Settings',
          subtitle: 'Manage product stock rules and availability',
          body: (
            <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5 sm:p-6">
              {inventorySettingsError && <div role="alert" className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-200">{inventorySettingsError} {onRetryLoadInventorySettings && <button type="button" onClick={onRetryLoadInventorySettings} className="ml-2 underline">Retry</button>}</div>}
              {inventorySettingsLoading ? <p className="text-sm text-[#94A3B8]">Loading inventory settings...</p> : <>
              <div className="divide-y divide-[#162747]">
                <SettingsToggleRow
                  label="Track Product Stock Quantity"
                  description="Automatically reduce stock when orders are confirmed"
                  checked={demoState.trackInventory}
                  onChange={(val) =>
                    onUpdateDemoState((prev) => ({
                      ...prev,
                      trackInventory: val,
                    }))
                  }
                />
                <SettingsToggleRow
                  label="Hide Out-of-Stock Items"
                  description="Automatically hide sold-out products from buyer view"
                  checked={demoState.hideOutOfStock}
                  onChange={(val) =>
                    onUpdateDemoState((prev) => ({
                      ...prev,
                      hideOutOfStock: val,
                    }))
                  }
                />
              </div>

              <div className="mt-4">
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                  Low Stock Alert Threshold (Units)
                </label>
                <input
                  type="number"
                  min={1}
                  value={demoState.lowStockAlert}
                  onChange={(e) =>
                    onUpdateDemoState((prev) => ({
                      ...prev,
                      lowStockAlert: e.target.value,
                    }))
                  }
                  className="h-12 w-full rounded-xl border border-[#1E355E] bg-[#071021] px-4 text-sm tabular-nums text-white focus:border-[#00C6E8] focus:outline-none"
                />
              </div>

              <SettingsSaveFooter disabled={inventorySettingsSaving || inventorySettingsLoading} onSave={async () => { if (!onSaveInventorySettings) return; const result = await onSaveInventorySettings({ trackInventory: demoState.trackInventory, hideOutOfStock: demoState.hideOutOfStock, lowStockThreshold: demoState.lowStockAlert }); if (result.ok) showSaved('Inventory preferences saved.'); else setLocalToast(result.error || 'Unable to save inventory settings.'); }} />
              </>}
            </div>
          ),
        };

      case 'facebook-pixel':
        return {
          title: 'Facebook Pixel',
          subtitle: 'Connect Meta Pixel events for catalogue ads',
          body: (
            <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5 sm:p-6">
              {facebookPixelError && (
                <div role="alert" className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-200">
                  {facebookPixelError}
                  {onRetryLoadFacebookPixel && <button type="button" onClick={onRetryLoadFacebookPixel} className="ml-2 underline">Retry</button>}
                </div>
              )}
              {facebookPixelLoading ? <p className="text-sm text-[#94A3B8]">Loading Facebook Pixel settings...</p> : (
                <>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                    Meta / Facebook Pixel ID
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={demoState.facebookPixelId}
                    onChange={(e) => onUpdateDemoState((prev) => ({ ...prev, facebookPixelId: e.target.value }))}
                    placeholder="e.g. 142536475869701"
                    className="h-12 w-full rounded-xl border border-[#1E355E] bg-[#071021] px-4 text-sm tabular-nums text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                  />
                  <div className="mt-4 divide-y divide-[#162747]">
                    <SettingsToggleRow
                      label="Track ViewContent"
                      description="Fire event when buyers view a product or catalogue"
                      checked={demoState.trackViewContent}
                      onChange={(val) => onUpdateDemoState((prev) => ({ ...prev, trackViewContent: val }))}
                    />
                    <SettingsToggleRow
                      label="Track AddToCart"
                      description="Fire event when buyers add items to their enquiry cart"
                      checked={demoState.trackAddToCart}
                      onChange={(val) => onUpdateDemoState((prev) => ({ ...prev, trackAddToCart: val }))}
                    />
                    <SettingsToggleRow
                      label="Track Purchase"
                      description="Fire event when an order is placed"
                      checked={demoState.trackPurchase}
                      onChange={(val) => onUpdateDemoState((prev) => ({ ...prev, trackPurchase: val }))}
                    />
                  </div>
                  <SettingsSaveFooter
                    label={facebookPixelSaving ? 'Saving...' : 'Save Changes'}
                    disabled={facebookPixelSaving}
                    onSave={async () => {
                      if (!onSaveFacebookPixel || facebookPixelSaving) return;
                      const result = await onSaveFacebookPixel({
                        pixelId: demoState.facebookPixelId,
                        trackViewContent: demoState.trackViewContent,
                        trackAddToCart: demoState.trackAddToCart,
                        trackPurchase: demoState.trackPurchase,
                      });
                      if (result.ok) showSaved('Facebook Pixel settings saved.');
                      else setLocalToast(result.error || 'Unable to save Facebook Pixel settings.');
                    }}
                  />
                </>
              )}
            </div>
          ),
        };

      case 'language-settings':
        return {
          title: 'Language Settings',
          subtitle: 'Choose your preferred language for KivoSell',
          body: (
            <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5 sm:p-6">
              {languageSettingsError && <div role="alert" className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-200">{languageSettingsError} {onRetryLoadLanguageSettings && <button type="button" onClick={onRetryLoadLanguageSettings} className="ml-2 underline">Retry</button>}</div>}
              {languageSettingsLoading ? <p className="text-sm text-[#94A3B8]">Loading language settings...</p> : <>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {LANGUAGES.map((lang) => {
                  const selected = demoState.language === lang.code;
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() =>
                        onUpdateDemoState((prev) => ({
                          ...prev,
                          language: lang.code,
                        }))
                      }
                      className={`flex min-h-[52px] items-center justify-between rounded-xl border px-4 text-left transition-colors ${
                        selected
                          ? 'border-[#00C6E8] bg-gradient-to-r from-[#1261FF]/25 to-[#00C6E8]/15 text-white'
                          : 'border-[#1E355E] bg-[#081020] text-[#CBD5E1] hover:border-[#2C4B84]'
                      }`}
                    >
                      <div>
                        <p className="text-sm font-semibold text-white">
                          {lang.code}
                        </p>
                        <p className="text-xs text-[#94A3B8]">{lang.native}</p>
                      </div>
                      {selected && (
                        <Check
                          className="h-4 w-4 text-[#00C6E8]"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <SettingsSaveFooter disabled={languageSettingsSaving || languageSettingsLoading} onSave={async () => { if (!onSaveLanguageSettings) return; const result = await onSaveLanguageSettings(demoState.language); if (result.ok) showSaved(`Language updated to ${demoState.language}.`); else setLocalToast(result.error || 'Unable to save language settings.'); }} />
              </>}
            </div>
          ),
        };

      case 'catalogue-settings':
        return {
          title: 'Catalogue Settings',
          subtitle: 'Configure how buyers browse your digital catalogues',
          body: (
            <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5 sm:p-6">
              {catalogueSettingsError && (
                <div
                  role="alert"
                  className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs sm:text-sm text-rose-200"
                >
                  <span className="min-w-0 flex-1">{catalogueSettingsError}</span>
                  {onRetryLoadCatalogueSettings && (
                    <button
                      type="button"
                      onClick={onRetryLoadCatalogueSettings}
                      className="rounded-lg border border-rose-400/40 bg-rose-500/15 px-3 py-1 text-xs font-semibold text-white hover:bg-rose-500/25"
                    >
                      Retry
                    </button>
                  )}
                </div>
              )}

              {catalogueSettingsLoading ? (
                <div className="space-y-3 py-2" aria-busy="true">
                  <div className="h-14 animate-pulse rounded-xl bg-[#132240]" />
                  <div className="h-14 animate-pulse rounded-xl bg-[#132240]" />
                  <div className="h-14 animate-pulse rounded-xl bg-[#132240]" />
                  <div className="h-12 animate-pulse rounded-xl bg-[#132240]" />
                </div>
              ) : (
                <>
                  <div className="divide-y divide-[#162747]">
                    <SettingsToggleRow
                      label="Show Product Prices"
                      description="Display selling price directly on product cards"
                      checked={demoState.showPrices}
                      onChange={(val) =>
                        onUpdateDemoState((prev) => ({ ...prev, showPrices: val }))
                      }
                    />
                    <SettingsToggleRow
                      label="Show Product SKU Codes"
                      description="Helpful for wholesale buyers referencing item codes"
                      checked={demoState.showSku}
                      onChange={(val) =>
                        onUpdateDemoState((prev) => ({ ...prev, showSku: val }))
                      }
                    />
                    <SettingsToggleRow
                      label="Enable WhatsApp Enquiry Button"
                      description="Let buyers message you directly from any product"
                      checked={demoState.whatsappEnquiry}
                      onChange={(val) =>
                        onUpdateDemoState((prev) => ({
                          ...prev,
                          whatsappEnquiry: val,
                        }))
                      }
                    />
                  </div>

                  <div className="mt-4">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                      Default Catalogue View
                    </p>
                    <div className="grid grid-cols-2 gap-2.5">
                      {(['grid', 'list'] as const).map((layout) => (
                        <button
                          key={layout}
                          type="button"
                          onClick={() =>
                            onUpdateDemoState((prev) => ({
                              ...prev,
                              catalogueLayout: layout,
                            }))
                          }
                          className={`min-h-[44px] rounded-xl border text-sm font-semibold capitalize ${
                            demoState.catalogueLayout === layout
                              ? 'border-[#00C6E8] bg-[#122446] text-white'
                              : 'border-[#1E355E] bg-[#081020] text-[#94A3B8]'
                          }`}
                        >
                          {layout} Layout
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              <SettingsSaveFooter
                label={catalogueSettingsSaving ? 'Saving...' : 'Save Changes'}
                disabled={catalogueSettingsLoading || catalogueSettingsSaving}
                onSave={() => {
                  if (!onSaveCatalogueSettings) {
                    showSaved('Catalogue display settings saved.');
                    return;
                  }
                  void onSaveCatalogueSettings({
                    showPrices: demoState.showPrices,
                    showSku: demoState.showSku,
                    whatsappEnquiry: demoState.whatsappEnquiry,
                    catalogueLayout: demoState.catalogueLayout,
                  }).then((res) => {
                    if (res.ok) {
                      showSaved('Catalogue display settings saved.');
                    }
                  });
                }}
              />
            </div>
          ),
        };

      case 'checkout-settings':
        return {
          title: 'Checkout Settings',
          subtitle: 'Customize buyer checkout requirements',
          body: (
            <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5 sm:p-6">
              {checkoutSettingsError && <div role="alert" className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-200">{checkoutSettingsError} {onRetryLoadCheckoutSettings && <button type="button" onClick={onRetryLoadCheckoutSettings} className="ml-2 underline">Retry</button>}</div>}
              {checkoutSettingsLoading ? <p className="text-sm text-[#94A3B8]">Loading checkout settings...</p> : <>
              <div className="divide-y divide-[#162747]">
                <SettingsToggleRow
                  label="Require Customer Email"
                  description="Collect buyer email address for order receipts"
                  checked={demoState.requireEmailAtCheckout}
                  onChange={(val) =>
                    onUpdateDemoState((prev) => ({
                      ...prev,
                      requireEmailAtCheckout: val,
                    }))
                  }
                />
                <SettingsToggleRow
                  label="Require Delivery PIN Code"
                  description="Ensure shipping PIN code is entered before placing orders"
                  checked={demoState.requirePinCode}
                  onChange={(val) =>
                    onUpdateDemoState((prev) => ({
                      ...prev,
                      requirePinCode: val,
                    }))
                  }
                />
                <SettingsToggleRow
                  label="Allow Order Notes"
                  description="Let customers add packaging or customization instructions"
                  checked={demoState.allowOrderNotes}
                  onChange={(val) =>
                    onUpdateDemoState((prev) => ({
                      ...prev,
                      allowOrderNotes: val,
                    }))
                  }
                />
              </div>

              <div className="mt-4">
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                  Minimum Order Amount (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={demoState.minOrderValue}
                  onChange={(e) =>
                    onUpdateDemoState((prev) => ({
                      ...prev,
                      minOrderValue: e.target.value,
                    }))
                  }
                  className="h-12 w-full rounded-xl border border-[#1E355E] bg-[#071021] px-4 text-sm tabular-nums text-white focus:border-[#00C6E8] focus:outline-none"
                />
              </div>

              <SettingsSaveFooter disabled={checkoutSettingsSaving || checkoutSettingsLoading} onSave={async () => { if (!onSaveCheckoutSettings) return; const result = await onSaveCheckoutSettings({ requireEmail: demoState.requireEmailAtCheckout, requirePinCode: demoState.requirePinCode, allowOrderNotes: demoState.allowOrderNotes, minimumOrderAmount: demoState.minOrderValue }); if (result.ok) showSaved('Checkout settings saved.'); else setLocalToast(result.error || 'Unable to save checkout settings.'); }} />
              </>}
            </div>
          ),
        };

      case 'customer-groups':
        return {
          title: 'Customer Groups',
          subtitle: 'Segment buyers for special pricing and access',
          body: (
            <div className="space-y-5">
              {customerGroupsError && (
                <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-200">
                  {customerGroupsError}
                  {onRetryLoadCustomerGroups && <button type="button" onClick={onRetryLoadCustomerGroups} className="ml-2 underline">Retry</button>}
                </div>
              )}
              <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5">
                <h2 className="font-display text-base font-bold text-white">
                  Groups ({customerGroups.length})
                </h2>
                {customerGroupsLoading ? <p className="py-4 text-sm text-[#94A3B8]">Loading customer groups...</p> : (
                  <div className="mt-3 divide-y divide-[#162747]">
                    {customerGroups.length === 0 && <p className="py-4 text-sm text-[#94A3B8]">No customer groups yet.</p>}
                    {customerGroups.map((group) => (
                      <div key={group.id} className="flex items-center justify-between gap-3 py-3">
                        <div>
                          <p className="text-sm font-semibold text-white">{group.name}</p>
                          <p className="text-xs text-[#94A3B8]">{group.discountPercent}% discount · {group.memberCount} customers</p>
                        </div>
                        <button
                          type="button"
                          disabled={customerGroupsSaving}
                          onClick={async () => {
                            if (!onDeleteCustomerGroup || customerGroupsSaving) return;
                            const result = await onDeleteCustomerGroup(group.id);
                            if (result.ok) showSaved(`Removed ${group.name}.`);
                            else setLocalToast(result.error || 'Unable to remove customer group.');
                          }}
                          aria-label={`Remove ${group.name}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#1B2E52] bg-[#081020] text-[#94A3B8] hover:text-rose-300 disabled:opacity-50"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5">
                <h3 className="font-display text-sm font-bold text-white">Create Customer Group</h3>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <input
                    type="text"
                    value={newGroupName}
                    onChange={(e) => setNewGroupName(e.target.value)}
                    placeholder="Group name (e.g. Distributors)"
                    maxLength={80}
                    className="h-11 rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none sm:col-span-2"
                  />
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={newGroupDiscount}
                    onChange={(e) => setNewGroupDiscount(e.target.value)}
                    placeholder="Discount %"
                    className="h-11 rounded-xl border border-[#1E355E] bg-[#071021] px-3.5 text-sm tabular-nums text-white focus:border-[#00C6E8] focus:outline-none"
                  />
                </div>
                <div className="mt-4 flex justify-end">
                  <button
                    type="button"
                    disabled={customerGroupsSaving || customerGroupsLoading}
                    onClick={async () => {
                      if (!newGroupName.trim()) { setLocalToast('Please enter a group name.'); return; }
                      if (!onCreateCustomerGroup || customerGroupsSaving) return;
                      const result = await onCreateCustomerGroup({ name: newGroupName.trim(), discountPercent: newGroupDiscount });
                      if (result.ok) {
                        setNewGroupName('');
                        showSaved('Customer group created.');
                      } else setLocalToast(result.error || 'Unable to create customer group.');
                    }}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-4 text-sm font-bold text-white disabled:opacity-50"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>{customerGroupsSaving ? 'Saving...' : 'Add Group'}</span>
                  </button>
                </div>
              </div>
            </div>
          ),
        };

      case 'privacy-settings':
        return {
          title: 'Privacy Settings',
          subtitle: 'Manage catalogue visibility and customer data controls',
          body: (
            <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5 sm:p-6 space-y-4">
              {privacySettingsError && <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-200">{privacySettingsError} {onRetryLoadPrivacySettings && <button type="button" onClick={onRetryLoadPrivacySettings} className="ml-2 underline">Retry</button>}</div>}
              {privacySettingsLoading ? <p className="text-sm text-[#94A3B8]">Loading privacy settings...</p> : <>
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                  Storefront Visibility
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {(
                    [
                      { id: 'public', label: 'Public Store' },
                      { id: 'link-only', label: 'Shared Link Only' },
                      { id: 'private', label: 'Private (Approved)' },
                    ] as const
                  ).map((vis) => (
                    <button
                      key={vis.id}
                      type="button"
                      onClick={() =>
                        onUpdateDemoState((prev) => ({
                          ...prev,
                          storeVisibility: vis.id,
                        }))
                      }
                      className={`min-h-[44px] rounded-xl border px-3 text-xs sm:text-sm font-semibold ${
                        demoState.storeVisibility === vis.id
                          ? 'border-[#00C6E8] bg-[#122446] text-white'
                          : 'border-[#1E355E] bg-[#081020] text-[#94A3B8]'
                      }`}
                    >
                      {vis.label}
                    </button>
                  ))}
                </div>
              </div>

              <SettingsToggleRow
                label="Hide Store from Search Engines"
                description="Prevent public search engines from indexing your catalogues"
                checked={demoState.hideFromSearchEngines}
                onChange={(val) =>
                  onUpdateDemoState((prev) => ({
                    ...prev,
                    hideFromSearchEngines: val,
                  }))
                }
              />

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                  Order History Retention
                </label>
                <select
                  value={demoState.dataRetentionDays}
                  onChange={(e) =>
                    onUpdateDemoState((prev) => ({
                      ...prev,
                      dataRetentionDays: e.target.value,
                    }))
                  }
                  className="h-12 w-full rounded-xl border border-[#1E355E] bg-[#071021] px-4 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                >
                  <option value="90">90 Days</option>
                  <option value="180">180 Days</option>
                  <option value="365">1 Year</option>
                  <option value="unlimited">Keep Indefinitely</option>
                </select>
              </div>

              <SettingsSaveFooter disabled={privacySettingsSaving || privacySettingsLoading} onSave={async () => { if (!onSavePrivacySettings) return; const result = await onSavePrivacySettings({ visibility: demoState.storeVisibility, hideFromSearchEngines: demoState.hideFromSearchEngines, dataRetentionDays: demoState.dataRetentionDays }); if (result.ok) showSaved('Privacy settings saved.'); else setLocalToast(result.error || 'Unable to save privacy settings.'); }} />
              </>}
            </div>
          ),
        };

      case 'kivosell-web':
        return {
          title: 'KivoSell Web',
          subtitle: 'Manage catalogues and bulk edits on desktop',
          body: (
            <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-6 text-center space-y-4">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[#1E355E] bg-[#081020] text-[#00C6E8]">
                <QrCode className="h-9 w-9" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-white">
                  Open web.kivosell.app on Desktop
                </h2>
                <p className="mt-1.5 text-sm text-[#94A3B8]">
                  Sync your product catalogues, bulk edit pricing, and print
                  invoices directly from your computer browser.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    handleCopyText(
                      'web-url',
                      'https://web.kivosell.app',
                      'KivoSell Web URL'
                    )
                  }
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#1E355E] bg-[#081020] px-4 text-sm font-semibold text-white"
                >
                  <Copy className="h-4 w-4 text-[#00C6E8]" aria-hidden="true" />
                  <span>Copy Web URL</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    showSaved('KivoSell Web pairing session ready (demo).')
                  }
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-5 text-sm font-bold text-white"
                >
                  <span>Start Web Session</span>
                </button>
              </div>
            </div>
          ),
        };

      case 'about-us':
        return {
          title: 'About Us',
          subtitle: 'Platform information and merchant mission',
          body: (
            <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-6 space-y-5">
              <div className="flex flex-col items-center border-b border-[#162747] pb-5">
                <KivoSellLogo showWordmark={true} size="md" />
                <span className="mt-3 rounded-lg border border-[#1E355E] bg-[#081020] px-3 py-1 text-xs font-semibold tabular-nums text-[#00C6E8]">
                  Version 2.4.0
                </span>
              </div>
              <p className="text-sm leading-relaxed text-[#CBD5E1]">
                KivoSell empowers wholesalers, manufacturers, D2C brands, and
                retailers to build interactive digital catalogues, share them
                instantly on WhatsApp, and manage customer orders seamlessly.
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-[#1B2E52] bg-[#081020] p-4">
                  <p className="text-sm font-semibold text-white">
                    Terms of Service
                  </p>
                  <p className="mt-1 text-xs text-[#94A3B8]">
                    Merchant usage guidelines and storefront policies.
                  </p>
                </div>
                <div className="rounded-2xl border border-[#1B2E52] bg-[#081020] p-4">
                  <p className="text-sm font-semibold text-white">
                    Privacy Policy
                  </p>
                  <p className="mt-1 text-xs text-[#94A3B8]">
                    How KivoSell safeguards business and customer records.
                  </p>
                </div>
              </div>
            </div>
          ),
        };

      case 'suggestions-feedback':
        return {
          title: 'Suggestions & Feedback',
          subtitle: 'Tell us what features would help grow your business',
          body: (
            <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5 sm:p-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                  Feedback Topic
                </label>
                <select
                  value={feedbackCategory}
                  onChange={(e) => setFeedbackCategory(e.target.value)}
                  className="h-12 w-full rounded-xl border border-[#1E355E] bg-[#071021] px-4 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                >
                  <option value="Feature Request">Feature Request</option>
                  <option value="Catalogue Experience">
                    Catalogue Experience
                  </option>
                  <option value="UI Improvement">UI Improvement</option>
                  <option value="Bug Report">Bug Report</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                  Your Suggestion
                </label>
                <textarea
                  rows={4}
                  value={feedbackMessage}
                  onChange={(e) => setFeedbackMessage(e.target.value)}
                  placeholder="Describe your idea or feedback..."
                  className="w-full rounded-xl border border-[#1E355E] bg-[#071021] px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                />
              </div>

              <SettingsSaveFooter
                label={feedbackSaving ? "Submitting…" : "Submit Feedback"}
                disabled={feedbackSaving}
                onSave={() => {
                  if (!feedbackMessage.trim()) {
                    setLocalToast('Please enter your suggestion first.');
                    return;
                  }
                  void (async () => {
                    const result = await onSubmitFeedback?.({ category: feedbackCategory, message: feedbackMessage });
                    if (result?.ok) { setFeedbackMessage(''); showSaved('Thank you! Your feedback has been submitted.'); }
                    else setLocalToast(result?.error || 'Unable to submit feedback.');
                  })();
                }}
              />
            </div>
          ),
        };

      case 'rate-us':
        return {
          title: 'Rate Us',
          subtitle: 'Share your rating for the KivoSell experience',
          body: (
            <div className="rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-6 text-center space-y-5">
              <p className="font-display text-base sm:text-lg font-bold text-white">
                How would you rate KivoSell?
              </p>

              <div className="flex items-center justify-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = star <= ratingValue;
                  return (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRatingValue(star)}
                      aria-label={`Rate ${star} out of 5 stars`}
                      className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-[#1B2E52] bg-[#081020] transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8]"
                    >
                      <Star
                        className={`h-6 w-6 ${
                          active
                            ? 'fill-[#00C6E8] text-[#00C6E8]'
                            : 'text-[#475569]'
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>

              <textarea
                rows={3}
                value={ratingNote}
                onChange={(e) => setRatingNote(e.target.value)}
                placeholder="Optional note about what you love..."
                className="w-full rounded-xl border border-[#1E355E] bg-[#071021] px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
              />

              <SettingsSaveFooter
                label={feedbackSaving ? 'Submitting…' : 'Submit Rating'}
                disabled={feedbackSaving}
                onSave={() => {
                  void (async () => {
                    const result = await onSubmitFeedback?.({
                      category: 'rating',
                      rating: ratingValue,
                      message: ratingNote.trim() || `Merchant rated KivoSell ${ratingValue}/5 stars.`,
                    });
                    if (result?.ok) {
                      setRatingNote('');
                      showSaved(`Thank you for rating KivoSell ${ratingValue}/5 stars!`);
                    } else {
                      setLocalToast(result?.error || 'Unable to submit rating.');
                    }
                  })();
                }}
              />
            </div>
          ),
        };
    }
  };

  const view = renderContent();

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

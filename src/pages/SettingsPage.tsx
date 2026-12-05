import { ArrowLeft, ChevronRight, LogOut, Pencil, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { KivoSellLogo } from '../components/brand/KivoSellLogo';
import { LogoutConfirmDialog } from '../components/settings/LogoutConfirmDialog';
import { SettingsDetailScreen } from '../components/settings/SettingsDetailScreens';
import { CompanyProfilePage } from './CompanyProfilePage';
import {
  INITIAL_SETTINGS_DEMO_STATE,
  SETTINGS_MENU_GROUPS,
} from '../constants/settingsMenu';
import {
  fetchOwnCatalogueSettings,
  saveOwnCatalogueSettings,
} from '../services/catalogueSettingsService';
import {
  fetchOwnResellerChannelSettings,
  saveOwnResellerChannelSettings,
} from '../services/resellerChannelSettingsService';
import {
  createOwnCustomField,
  fetchOwnCustomFields,
  saveOwnCustomFieldStatuses,
  type CustomFieldRecord,
  type CustomFieldUiType,
} from '../services/customFieldsService';
import {
  createOwnCoupon,
  fetchOwnCoupons,
  saveOwnCouponStatuses,
  type CouponRecord,
} from '../services/couponsService';
import { fetchOwnShippingSettings, saveOwnShippingSettings, type ShippingSettings } from '../services/shippingSettingsService';
import { fetchOwnFacebookPixelSettings, saveOwnFacebookPixelSettings, type FacebookPixelSettings } from '../services/facebookPixelSettingsService';
import { fetchOwnPaymentGatewayPreferences, saveOwnPaymentGatewayPreferences, type PaymentGatewayPreferences } from '../services/paymentGatewaySettingsService';
import { fetchOwnCustomerGroups, createOwnCustomerGroup, deleteOwnCustomerGroup, type CustomerGroupRecord } from '../services/customerGroupsService';
import { fetchOwnTaxSettings, saveOwnTaxSettings, type TaxSettings } from '../services/taxSettingsService';
import { fetchOwnLanguageSettings, saveOwnLanguageSettings, fetchOwnPrivacySettings, saveOwnPrivacySettings, type PrivacySettings } from '../services/languagePrivacySettingsService';
import { fetchOwnInventorySettings, saveOwnInventorySettings, type InventorySettings } from '../services/inventorySettingsService';
import { fetchOwnCheckoutSettings, saveOwnCheckoutSettings, type CheckoutSettings } from '../services/checkoutSettingsService';
import { fetchOwnReportSummary, submitOwnFeedback, type ReportPeriod, type ReportSummary } from '../services/reportsFeedbackService';
import { submitOwnDemoRequest, type DemoRequestInput } from '../services/productDemoService';
import { fetchOwnReferralSummary, saveOwnReferralProgram, createOwnReferralInvite, type ReferralSummary } from '../services/referralSettingsService';
import type { AccessibleCompanyWorkspace } from '../services/teamAccessService';
import type {
  CompanyDetailsData,
  SettingsDemoState,
  SettingsSectionId,
} from '../types/settings';

interface SettingsPageProps {
  companyDetails: CompanyDetailsData;
  activeWorkspace?: AccessibleCompanyWorkspace | null;
  onUpdateCompanyDetails: (updated: CompanyDetailsData) => void;
  onBackToDashboard: () => void;
  onLogout: () => void;
}

export function SettingsPage({
  companyDetails,
  activeWorkspace = null,
  onUpdateCompanyDetails,
  onBackToDashboard,
  onLogout,
}: SettingsPageProps) {
  const [activeOption, setActiveOption] =
    useState<Exclude<SettingsSectionId, 'logout'> | null>(null);
  const [isLogoutConfirmOpen, setIsLogoutConfirmOpen] = useState(false);
  const [demoState, setDemoState] = useState<SettingsDemoState>(
    INITIAL_SETTINGS_DEMO_STATE
  );
  const [catalogueSettingsLoading, setCatalogueSettingsLoading] =
    useState(false);
  const [catalogueSettingsSaving, setCatalogueSettingsSaving] = useState(false);
  const [catalogueSettingsError, setCatalogueSettingsError] = useState<
    string | null
  >(null);
  const [resellerSettingsLoading, setResellerSettingsLoading] =
    useState(false);
  const [resellerSettingsSaving, setResellerSettingsSaving] = useState(false);
  const [resellerSettingsError, setResellerSettingsError] = useState<
    string | null
  >(null);
  const [customFieldsLoading, setCustomFieldsLoading] = useState(false);
  const [customFieldsSaving, setCustomFieldsSaving] = useState(false);
  const [customFieldsError, setCustomFieldsError] = useState<string | null>(null);
  const [customFields, setCustomFields] = useState<CustomFieldRecord[]>([]);
  const [couponsLoading, setCouponsLoading] = useState(false);
  const [couponsSaving, setCouponsSaving] = useState(false);
  const [couponsError, setCouponsError] = useState<string | null>(null);
  const [coupons, setCoupons] = useState<CouponRecord[]>([]);
  const [shippingLoading, setShippingLoading] = useState(false);
  const [shippingSaving, setShippingSaving] = useState(false);
  const [shippingError, setShippingError] = useState<string | null>(null);
  const [facebookPixelLoading, setFacebookPixelLoading] = useState(false);
  const [facebookPixelSaving, setFacebookPixelSaving] = useState(false);
  const [facebookPixelError, setFacebookPixelError] = useState<string | null>(null);
  const [paymentGatewayLoading, setPaymentGatewayLoading] = useState(false);
  const [paymentGatewaySaving, setPaymentGatewaySaving] = useState(false);
  const [paymentGatewayError, setPaymentGatewayError] = useState<string | null>(null);
  const [customerGroups, setCustomerGroups] = useState<CustomerGroupRecord[]>([]);
  const [customerGroupsLoading, setCustomerGroupsLoading] = useState(false);
  const [customerGroupsSaving, setCustomerGroupsSaving] = useState(false);
  const [customerGroupsError, setCustomerGroupsError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [taxSettingsLoading, setTaxSettingsLoading] = useState(false);
  const [taxSettingsSaving, setTaxSettingsSaving] = useState(false);
  const [taxSettingsError, setTaxSettingsError] = useState<string | null>(null);
  const [languageSettingsLoading,setLanguageSettingsLoading]=useState(false);
  const [languageSettingsSaving,setLanguageSettingsSaving]=useState(false);
  const [languageSettingsError,setLanguageSettingsError]=useState<string|null>(null);
  const [privacySettingsLoading,setPrivacySettingsLoading]=useState(false);
  const [privacySettingsSaving,setPrivacySettingsSaving]=useState(false);
  const [privacySettingsError,setPrivacySettingsError]=useState<string|null>(null);
  const [inventorySettingsLoading,setInventorySettingsLoading]=useState(false);
  const [inventorySettingsSaving,setInventorySettingsSaving]=useState(false);
  const [inventorySettingsError,setInventorySettingsError]=useState<string|null>(null);
  const [checkoutSettingsLoading, setCheckoutSettingsLoading] = useState(false);
  const [checkoutSettingsSaving, setCheckoutSettingsSaving] = useState(false);
  const [checkoutSettingsError, setCheckoutSettingsError] = useState<string | null>(null);
  const [reportSummary, setReportSummary] = useState<ReportSummary>({ orderCount: 0, grossSales: 0, amountCollected: 0, outstandingAmount: 0 });
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const [feedbackSaving, setFeedbackSaving] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [productDemoSaving, setProductDemoSaving] = useState(false);
  const [productDemoError, setProductDemoError] = useState<string | null>(null);
  const [referralSummary, setReferralSummary] = useState<ReferralSummary>({ code: '', enabled: false, rewardType: 'store_credit', rewardValue: 0, terms: '', invitedCount: 0, rewardedCount: 0 });
  const [referralLoading, setReferralLoading] = useState(false);
  const [referralSaving, setReferralSaving] = useState(false);
  const [referralError, setReferralError] = useState<string | null>(null);

  const loadCatalogueSettings = useCallback(async () => {
    setCatalogueSettingsLoading(true);
    setCatalogueSettingsError(null);
    const res = await fetchOwnCatalogueSettings();
    setCatalogueSettingsLoading(false);

    if (!res.ok) {
      if (!res.unauthenticated && !res.notConfigured) {
        setCatalogueSettingsError(
          res.error || 'Unable to load catalogue settings from Supabase.'
        );
      } else {
        setCatalogueSettingsError(res.error || null);
      }
      return;
    }

    setDemoState((prev) => ({
      ...prev,
      showPrices: res.settings.showPrices,
      showSku: res.settings.showSku,
      whatsappEnquiry: res.settings.whatsappEnquiry,
      catalogueLayout: res.settings.catalogueLayout,
    }));
  }, []);

  const loadResellerChannelSettings = useCallback(async () => {
    setResellerSettingsLoading(true);
    setResellerSettingsError(null);
    const res = await fetchOwnResellerChannelSettings();
    setResellerSettingsLoading(false);

    if (!res.ok) {
      setResellerSettingsError(
        res.error || 'Unable to load reseller channel settings from Supabase.'
      );
      setDemoState((prev) => ({
        ...prev,
        resellerEnabled: res.settings.isEnabled,
        resellerAutoApprove: res.settings.autoApproveRequests,
        resellerMarginPercent: String(res.settings.defaultResellerMargin),
      }));
      return;
    }

    setDemoState((prev) => ({
      ...prev,
      resellerEnabled: res.settings.isEnabled,
      resellerAutoApprove: res.settings.autoApproveRequests,
      resellerMarginPercent: String(res.settings.defaultResellerMargin),
    }));
  }, []);

  const loadCustomFields = useCallback(async () => {
    setCustomFieldsLoading(true);
    setCustomFieldsError(null);
    const res = await fetchOwnCustomFields();
    setCustomFieldsLoading(false);
    if (!res.ok) {
      setCustomFieldsError(res.error || 'Unable to load custom fields from Supabase.');
      return;
    }
    setCustomFields(res.fields);
  }, []);

  const loadShippingSettings = useCallback(async () => {
    setShippingLoading(true);
    setShippingError(null);
    const res = await fetchOwnShippingSettings();
    setShippingLoading(false);
    if (!res.ok) { setShippingError(res.error || 'Unable to load shipping settings.'); return; }
    setDemoState((prev) => ({ ...prev, shippingMode: res.settings.mode, flatShippingFee: res.settings.flatFee, freeShippingThreshold: res.settings.freeThreshold }));
  }, []);

  const handleSaveShippingSettings = async (settings: ShippingSettings): Promise<{ ok: boolean; error?: string }> => {
    setShippingSaving(true);
    setShippingError(null);
    const res = await saveOwnShippingSettings(settings);
    setShippingSaving(false);
    if (!res.ok) { const message = res.error || 'Unable to save shipping settings.'; setShippingError(message); return { ok: false, error: message }; }
    setDemoState((prev) => ({ ...prev, shippingMode: res.settings.mode, flatShippingFee: res.settings.flatFee, freeShippingThreshold: res.settings.freeThreshold }));
    return { ok: true };
  };

  const loadFacebookPixelSettings = useCallback(async () => {
    setFacebookPixelLoading(true);
    setFacebookPixelError(null);
    const res = await fetchOwnFacebookPixelSettings();
    setFacebookPixelLoading(false);
    if (!res.ok) { setFacebookPixelError(res.error || 'Unable to load Facebook Pixel settings.'); return; }
    setDemoState((prev) => ({
      ...prev,
      facebookPixelId: res.settings.pixelId,
      trackViewContent: res.settings.trackViewContent,
      trackAddToCart: res.settings.trackAddToCart,
      trackPurchase: res.settings.trackPurchase,
    }));
  }, []);

  const handleSaveFacebookPixelSettings = async (settings: FacebookPixelSettings): Promise<{ ok: boolean; error?: string }> => {
    setFacebookPixelSaving(true);
    setFacebookPixelError(null);
    const res = await saveOwnFacebookPixelSettings(settings);
    setFacebookPixelSaving(false);
    if (!res.ok) {
      const message = res.error || 'Unable to save Facebook Pixel settings.';
      setFacebookPixelError(message);
      return { ok: false, error: message };
    }
    setDemoState((prev) => ({
      ...prev,
      facebookPixelId: res.settings.pixelId,
      trackViewContent: res.settings.trackViewContent,
      trackAddToCart: res.settings.trackAddToCart,
      trackPurchase: res.settings.trackPurchase,
    }));
    return { ok: true };
  };

  const loadPaymentGatewayPreferences = useCallback(async () => {
    setPaymentGatewayLoading(true);
    setPaymentGatewayError(null);
    const res = await fetchOwnPaymentGatewayPreferences();
    setPaymentGatewayLoading(false);
    if (!res.ok) { setPaymentGatewayError(res.error || 'Unable to load payment preferences.'); return; }
    setDemoState((prev) => ({
      ...prev,
      paymentCodEnabled: res.settings.codEnabled,
      paymentUpiEnabled: res.settings.upiEnabled,
      paymentOnlineEnabled: res.settings.onlineEnabled,
      upiId: res.settings.upiId,
    }));
  }, []);

  const handleSavePaymentGatewayPreferences = async (settings: PaymentGatewayPreferences): Promise<{ ok: boolean; error?: string }> => {
    setPaymentGatewaySaving(true);
    setPaymentGatewayError(null);
    const res = await saveOwnPaymentGatewayPreferences(settings);
    setPaymentGatewaySaving(false);
    if (!res.ok) {
      const message = res.error || 'Unable to save payment preferences.';
      setPaymentGatewayError(message);
      return { ok: false, error: message };
    }
    setDemoState((prev) => ({
      ...prev,
      paymentCodEnabled: res.settings.codEnabled,
      paymentUpiEnabled: res.settings.upiEnabled,
      paymentOnlineEnabled: res.settings.onlineEnabled,
      upiId: res.settings.upiId,
    }));
    return { ok: true };
  };

  const loadInventorySettings = useCallback(async () => {
    setInventorySettingsLoading(true);setInventorySettingsError(null);
    const res=await fetchOwnInventorySettings();setInventorySettingsLoading(false);
    if(!res.ok){setInventorySettingsError(res.error||'Unable to load inventory settings.');return;}
    setDemoState(prev=>({...prev,trackInventory:res.settings.trackInventory,hideOutOfStock:res.settings.hideOutOfStock,lowStockAlert:res.settings.lowStockThreshold}));
  },[]);
  const handleSaveInventorySettings = async (settings:InventorySettings):Promise<{ok:boolean;error?:string}> => {
    setInventorySettingsSaving(true);setInventorySettingsError(null);
    const res=await saveOwnInventorySettings(settings);setInventorySettingsSaving(false);
    if(!res.ok){const message=res.error||'Unable to save inventory settings.';setInventorySettingsError(message);return {ok:false,error:message};}
    setDemoState(prev=>({...prev,trackInventory:res.settings.trackInventory,hideOutOfStock:res.settings.hideOutOfStock,lowStockAlert:res.settings.lowStockThreshold}));return {ok:true};
  };

  const loadLanguageSettings = useCallback(async () => {
    setLanguageSettingsLoading(true); setLanguageSettingsError(null);
    const res=await fetchOwnLanguageSettings(); setLanguageSettingsLoading(false);
    if(!res.ok){setLanguageSettingsError(res.error||'Unable to load language settings.');return;}
    setDemoState(prev=>({...prev,language:res.language}));
  },[]);
  const handleSaveLanguageSettings = async (language:string):Promise<{ok:boolean;error?:string}> => {
    setLanguageSettingsSaving(true);setLanguageSettingsError(null);
    const res=await saveOwnLanguageSettings(language);setLanguageSettingsSaving(false);
    if(!res.ok){const message=res.error||'Unable to save language settings.';setLanguageSettingsError(message);return {ok:false,error:message};}
    setDemoState(prev=>({...prev,language:res.language}));return {ok:true};
  };
  const loadPrivacySettings = useCallback(async () => {
    setPrivacySettingsLoading(true);setPrivacySettingsError(null);
    const res=await fetchOwnPrivacySettings();setPrivacySettingsLoading(false);
    if(!res.ok){setPrivacySettingsError(res.error||'Unable to load privacy settings.');return;}
    setDemoState(prev=>({...prev,storeVisibility:res.settings.visibility,hideFromSearchEngines:res.settings.hideFromSearchEngines,dataRetentionDays:res.settings.dataRetentionDays}));
  },[]);
  const handleSavePrivacySettings = async (settings:Partial<PrivacySettings>):Promise<{ok:boolean;error?:string}> => {
    setPrivacySettingsSaving(true);setPrivacySettingsError(null);
    const current=await fetchOwnPrivacySettings();
    if(!current.ok){setPrivacySettingsSaving(false);const message=current.error||'Unable to load existing privacy preferences.';setPrivacySettingsError(message);return {ok:false,error:message};}
    const res=await saveOwnPrivacySettings({...current.settings,...settings});setPrivacySettingsSaving(false);
    if(!res.ok){const message=res.error||'Unable to save privacy settings.';setPrivacySettingsError(message);return {ok:false,error:message};}
    setDemoState(prev=>({...prev,storeVisibility:res.settings.visibility,hideFromSearchEngines:res.settings.hideFromSearchEngines,dataRetentionDays:res.settings.dataRetentionDays}));return {ok:true};
  };

  const loadCheckoutSettings = useCallback(async () => {
    setCheckoutSettingsLoading(true);
    setCheckoutSettingsError(null);
    const res = await fetchOwnCheckoutSettings();
    setCheckoutSettingsLoading(false);
    if (!res.ok) { setCheckoutSettingsError(res.error || 'Unable to load checkout settings.'); return; }
    setDemoState((prev) => ({ ...prev, requireEmailAtCheckout: res.settings.requireEmail, requirePinCode: res.settings.requirePinCode, allowOrderNotes: res.settings.allowOrderNotes, minOrderValue: res.settings.minimumOrderAmount }));
  }, []);

  const handleSaveCheckoutSettings = async (settings: CheckoutSettings): Promise<{ ok: boolean; error?: string }> => {
    setCheckoutSettingsSaving(true);
    setCheckoutSettingsError(null);
    const res = await saveOwnCheckoutSettings(settings);
    setCheckoutSettingsSaving(false);
    if (!res.ok) { const message = res.error || 'Unable to save checkout settings.'; setCheckoutSettingsError(message); return { ok: false, error: message }; }
    setDemoState((prev) => ({ ...prev, requireEmailAtCheckout: res.settings.requireEmail, requirePinCode: res.settings.requirePinCode, allowOrderNotes: res.settings.allowOrderNotes, minOrderValue: res.settings.minimumOrderAmount }));
    return { ok: true };
  };

  const loadTaxSettings = useCallback(async () => {
    setTaxSettingsLoading(true);
    setTaxSettingsError(null);
    const res = await fetchOwnTaxSettings();
    setTaxSettingsLoading(false);
    if (!res.ok) { setTaxSettingsError(res.error || 'Unable to load tax settings.'); return; }
    setDemoState((prev) => ({ ...prev, taxEnabled: res.settings.enabled, gstNumber: res.settings.gstNumber, defaultTaxRate: res.settings.defaultRate, pricesIncludeTax: res.settings.pricesIncludeTax }));
  }, []);

  const handleSaveTaxSettings = async (settings: TaxSettings): Promise<{ ok: boolean; error?: string }> => {
    setTaxSettingsSaving(true);
    setTaxSettingsError(null);
    const res = await saveOwnTaxSettings(settings);
    setTaxSettingsSaving(false);
    if (!res.ok) { const message = res.error || 'Unable to save tax settings.'; setTaxSettingsError(message); return { ok: false, error: message }; }
    setDemoState((prev) => ({ ...prev, taxEnabled: res.settings.enabled, gstNumber: res.settings.gstNumber, defaultTaxRate: res.settings.defaultRate, pricesIncludeTax: res.settings.pricesIncludeTax }));
    return { ok: true };
  };

  const loadCustomerGroups = useCallback(async () => {
    setCustomerGroupsLoading(true);
    setCustomerGroupsError(null);
    const res = await fetchOwnCustomerGroups();
    setCustomerGroupsLoading(false);
    if (!res.ok) { setCustomerGroupsError(res.error || 'Unable to load customer groups.'); return; }
    setCustomerGroups(res.groups);
  }, []);

  const handleCreateCustomerGroup = async (input: { name: string; discountPercent: number | string }): Promise<{ ok: boolean; error?: string }> => {
    setCustomerGroupsSaving(true);
    setCustomerGroupsError(null);
    const res = await createOwnCustomerGroup(input);
    setCustomerGroupsSaving(false);
    if (!res.ok) {
      const message = res.error || 'Unable to create customer group.';
      setCustomerGroupsError(message);
      return { ok: false, error: message };
    }
    setCustomerGroups(res.groups);
    return { ok: true };
  };

  const handleDeleteCustomerGroup = async (groupId: string): Promise<{ ok: boolean; error?: string }> => {
    setCustomerGroupsSaving(true);
    setCustomerGroupsError(null);
    const res = await deleteOwnCustomerGroup(groupId);
    setCustomerGroupsSaving(false);
    if (!res.ok) {
      const message = res.error || 'Unable to delete customer group.';
      setCustomerGroupsError(message);
      return { ok: false, error: message };
    }
    setCustomerGroups(res.groups);
    return { ok: true };
  };

  const loadCoupons = useCallback(async () => {
    setCouponsLoading(true);
    setCouponsError(null);
    const res = await fetchOwnCoupons();
    setCouponsLoading(false);
    if (!res.ok) {
      setCouponsError(res.error || 'Unable to load coupons from Supabase.');
      return;
    }
    setCoupons(res.coupons);
  }, []);

  const handleCreateCoupon = async (payload: {
    code: string;
    discountPercent: number | string;
    minOrderAmount: number | string;
  }): Promise<{ ok: boolean; error?: string }> => {
    setCouponsSaving(true);
    setCouponsError(null);
    const res = await createOwnCoupon(payload);
    setCouponsSaving(false);
    if (!res.ok) {
      const message = res.error || 'Unable to create coupon.';
      setCouponsError(message);
      return { ok: false, error: message };
    }
    setCoupons(res.coupons);
    return { ok: true };
  };

  const handleSaveCoupons = async (): Promise<{ ok: boolean; error?: string }> => {
    setCouponsSaving(true);
    setCouponsError(null);
    const res = await saveOwnCouponStatuses(coupons);
    setCouponsSaving(false);
    if (!res.ok) {
      const message = res.error || 'Unable to save coupon statuses.';
      setCouponsError(message);
      return { ok: false, error: message };
    }
    setCoupons(res.coupons);
    return { ok: true };
  };

  const handleCreateCustomField = async (payload: {
    label: string;
    type: CustomFieldUiType;
  }): Promise<{ ok: boolean; error?: string }> => {
    setCustomFieldsSaving(true);
    setCustomFieldsError(null);
    const res = await createOwnCustomField(payload);
    setCustomFieldsSaving(false);
    if (!res.ok) {
      const message = res.error || 'Unable to add custom field.';
      setCustomFieldsError(message);
      return { ok: false, error: message };
    }
    setCustomFields(res.fields);
    return { ok: true };
  };

  const handleSaveCustomFields = async (): Promise<{ ok: boolean; error?: string }> => {
    setCustomFieldsSaving(true);
    setCustomFieldsError(null);
    const res = await saveOwnCustomFieldStatuses(customFields);
    setCustomFieldsSaving(false);
    if (!res.ok) {
      const message = res.error || 'Unable to save custom fields.';
      setCustomFieldsError(message);
      return { ok: false, error: message };
    }
    setCustomFields(res.fields);
    return { ok: true };
  };

  const loadReportSummary = useCallback(async (period: ReportPeriod = 'Last 30 Days') => {
    setReportLoading(true); setReportError(null);
    const result = await fetchOwnReportSummary(period);
    setReportLoading(false);
    if (!result.ok) { setReportError(result.error || 'Unable to load reports.'); return; }
    setReportSummary(result.summary);
  }, []);
  const handleSubmitFeedback = async (input: { category: string; message: string; rating?: number }) => {
    setFeedbackSaving(true); setFeedbackError(null);
    const result = await submitOwnFeedback(input);
    setFeedbackSaving(false);
    if (!result.ok) { const message = result.error || 'Unable to submit feedback.'; setFeedbackError(message); return { ok: false, error: message }; }
    return { ok: true };
  };

  const handleSubmitProductDemo = async (input: DemoRequestInput): Promise<{ ok: boolean; error?: string }> => {
    setProductDemoSaving(true);
    setProductDemoError(null);
    const result = await submitOwnDemoRequest(input);
    setProductDemoSaving(false);
    if (!result.ok) {
      const message = result.error || 'Unable to submit demo request.';
      setProductDemoError(message);
      return { ok: false, error: message };
    }
    return { ok: true };
  };

  const loadReferralSummary = useCallback(async () => {
    setReferralLoading(true); setReferralError(null);
    const result = await fetchOwnReferralSummary();
    setReferralLoading(false);
    if (!result.ok) { setReferralError(result.error || 'Unable to load referrals.'); return; }
    setReferralSummary(result.summary);
  }, []);

  const handleSaveReferral = async (input: { enabled: boolean; rewardType: string; rewardValue: number; terms: string }): Promise<{ ok: boolean; error?: string }> => {
    setReferralSaving(true); setReferralError(null);
    const result = await saveOwnReferralProgram(input);
    setReferralSaving(false);
    if (!result.ok) { const message = result.error || 'Unable to save referral programme.'; setReferralError(message); return { ok: false, error: message }; }
    if (result.summary) setReferralSummary(result.summary);
    return { ok: true };
  };

  const handleCreateReferralInvite = async (email: string): Promise<{ ok: boolean; error?: string }> => {
    setReferralSaving(true); setReferralError(null);
    const result = await createOwnReferralInvite(email);
    if (result.ok) await loadReferralSummary();
    setReferralSaving(false);
    if (!result.ok) { const message = result.error || 'Unable to record invitation.'; setReferralError(message); return { ok: false, error: message }; }
    return { ok: true };
  };

  useEffect(() => {
    void loadCatalogueSettings();
    void loadResellerChannelSettings();
  }, [loadCatalogueSettings, loadResellerChannelSettings]);

  useEffect(() => {
    if (activeOption === 'refer-friend') {
      void loadReferralSummary();
    } else if (activeOption === 'catalogue-settings') {
      void loadCatalogueSettings();
    } else if (activeOption === 'reseller-channel') {
      void loadResellerChannelSettings();
    } else if (activeOption === 'custom-fields') {
      void loadCustomFields();
    } else if (activeOption === 'coupons') {
      void loadCoupons();
    } else if (activeOption === 'shipping-cost') {
      void loadShippingSettings();
    } else if (activeOption === 'facebook-pixel') {
      void loadFacebookPixelSettings();
    } else if (activeOption === 'payment-gateway') {
      void loadPaymentGatewayPreferences();
    } else if (activeOption === 'customer-groups') {
      void loadCustomerGroups();
    } else if (activeOption === 'tax-settings') {
      void loadTaxSettings();
    } else if (activeOption === 'checkout-settings') {
      void loadCheckoutSettings();
    } else if (activeOption === 'language-settings') {
      void loadLanguageSettings();
    } else if (activeOption === 'privacy-settings') {
      void loadPrivacySettings();
    } else if (activeOption === 'inventory-settings') {
      void loadInventorySettings();
    }
  }, [activeOption, loadCatalogueSettings, loadResellerChannelSettings, loadCustomFields, loadCoupons, loadShippingSettings, loadFacebookPixelSettings, loadPaymentGatewayPreferences, loadCustomerGroups, loadTaxSettings, loadCheckoutSettings, loadLanguageSettings, loadPrivacySettings, loadInventorySettings, loadReportSummary, loadReferralSummary]);

  const handleSaveCatalogueSettings = async (payload: {
    showPrices: boolean;
    showSku: boolean;
    whatsappEnquiry: boolean;
    catalogueLayout: 'grid' | 'list';
  }): Promise<{ ok: boolean; error?: string }> => {
    setCatalogueSettingsSaving(true);
    setCatalogueSettingsError(null);
    const res = await saveOwnCatalogueSettings({
      showPrices: payload.showPrices,
      displayProductPrices: payload.showPrices,
      showSku: payload.showSku,
      whatsappEnquiry: payload.whatsappEnquiry,
      catalogueLayout: payload.catalogueLayout,
      defaultLayout: payload.catalogueLayout,
    });
    setCatalogueSettingsSaving(false);

    if (!res.ok) {
      const msg =
        res.error || 'Unable to save catalogue settings to Supabase.';
      setCatalogueSettingsError(msg);
      return { ok: false, error: msg };
    }

    setDemoState((prev) => ({
      ...prev,
      showPrices: res.settings.showPrices,
      showSku: res.settings.showSku,
      whatsappEnquiry: res.settings.whatsappEnquiry,
      catalogueLayout: res.settings.catalogueLayout,
    }));
    return { ok: true };
  };

  const handleSaveResellerSettings = async (payload: {
    isEnabled: boolean;
    autoApproveRequests: boolean;
    defaultResellerMargin: string;
  }): Promise<{ ok: boolean; error?: string }> => {
    setResellerSettingsSaving(true);
    setResellerSettingsError(null);
    const res = await saveOwnResellerChannelSettings(payload);
    setResellerSettingsSaving(false);

    if (!res.ok) {
      const msg =
        res.error || 'Unable to save reseller channel settings to Supabase.';
      setResellerSettingsError(msg);
      return { ok: false, error: msg };
    }

    setDemoState((prev) => ({
      ...prev,
      resellerEnabled: res.settings.isEnabled,
      resellerAutoApprove: res.settings.autoApproveRequests,
      resellerMarginPercent: String(res.settings.defaultResellerMargin),
    }));
    return { ok: true };
  };

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => {
      setToastMessage(null);
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  if (activeOption === 'company-details') {
    return (
      <CompanyProfilePage
        companyDetails={companyDetails}
        activeWorkspace={activeWorkspace}
        onUpdateCompanyDetails={onUpdateCompanyDetails}
        onBack={() => setActiveOption(null)}
      />
    );
  }

  if (activeOption !== null) {
    return (
      <SettingsDetailScreen
        sectionId={activeOption}
        company={companyDetails}
        demoState={demoState}
        onUpdateDemoState={setDemoState}
        onBack={() => setActiveOption(null)}
        onSuccessToast={(msg) => setToastMessage(msg)}
        catalogueSettingsLoading={catalogueSettingsLoading}
        catalogueSettingsSaving={catalogueSettingsSaving}
        catalogueSettingsError={catalogueSettingsError}
        onRetryLoadCatalogueSettings={() => void loadCatalogueSettings()}
        onSaveCatalogueSettings={handleSaveCatalogueSettings}
        resellerSettingsLoading={resellerSettingsLoading}
        resellerSettingsSaving={resellerSettingsSaving}
        resellerSettingsError={resellerSettingsError}
        onRetryLoadResellerSettings={() => void loadResellerChannelSettings()}
        onSaveResellerSettings={handleSaveResellerSettings}
        customFields={customFields}
        customFieldsLoading={customFieldsLoading}
        customFieldsSaving={customFieldsSaving}
        customFieldsError={customFieldsError}
        onRetryLoadCustomFields={() => void loadCustomFields()}
        onUpdateCustomFields={setCustomFields}
        onCreateCustomField={handleCreateCustomField}
        onSaveCustomFields={handleSaveCustomFields}
        coupons={coupons}
        couponsLoading={couponsLoading}
        couponsSaving={couponsSaving}
        couponsError={couponsError}
        onRetryLoadCoupons={() => void loadCoupons()}
        onUpdateCoupons={setCoupons}
        onCreateCoupon={handleCreateCoupon}
        onSaveCoupons={handleSaveCoupons}
        shippingLoading={shippingLoading}
        shippingSaving={shippingSaving}
        shippingError={shippingError}
        onRetryLoadShipping={() => void loadShippingSettings()}
        onSaveShipping={(settings) => handleSaveShippingSettings(settings)}
        facebookPixelLoading={facebookPixelLoading}
        facebookPixelSaving={facebookPixelSaving}
        facebookPixelError={facebookPixelError}
        onRetryLoadFacebookPixel={() => void loadFacebookPixelSettings()}
        onSaveFacebookPixel={(settings) => handleSaveFacebookPixelSettings(settings)}
        paymentGatewayLoading={paymentGatewayLoading}
        paymentGatewaySaving={paymentGatewaySaving}
        paymentGatewayError={paymentGatewayError}
        onRetryLoadPaymentGateway={() => void loadPaymentGatewayPreferences()}
        onSavePaymentGateway={(settings) => handleSavePaymentGatewayPreferences(settings)}
        taxSettingsLoading={taxSettingsLoading}
        taxSettingsSaving={taxSettingsSaving}
        taxSettingsError={taxSettingsError}
        onRetryLoadTaxSettings={() => void loadTaxSettings()}
        onSaveTaxSettings={handleSaveTaxSettings}
        checkoutSettingsLoading={checkoutSettingsLoading}
        checkoutSettingsSaving={checkoutSettingsSaving}
        checkoutSettingsError={checkoutSettingsError}
        onRetryLoadCheckoutSettings={() => void loadCheckoutSettings()}
        onSaveCheckoutSettings={handleSaveCheckoutSettings}
        languageSettingsLoading={languageSettingsLoading}
        languageSettingsSaving={languageSettingsSaving}
        languageSettingsError={languageSettingsError}
        onRetryLoadLanguageSettings={() => void loadLanguageSettings()}
        onSaveLanguageSettings={handleSaveLanguageSettings}
        privacySettingsLoading={privacySettingsLoading}
        privacySettingsSaving={privacySettingsSaving}
        privacySettingsError={privacySettingsError}
        onRetryLoadPrivacySettings={() => void loadPrivacySettings()}
        onSavePrivacySettings={handleSavePrivacySettings}
        inventorySettingsLoading={inventorySettingsLoading}
        inventorySettingsSaving={inventorySettingsSaving}
        inventorySettingsError={inventorySettingsError}
        onRetryLoadInventorySettings={() => void loadInventorySettings()}
        onSaveInventorySettings={handleSaveInventorySettings}
        customerGroups={customerGroups}
        customerGroupsLoading={customerGroupsLoading}
        customerGroupsSaving={customerGroupsSaving}
        customerGroupsError={customerGroupsError}
        onRetryLoadCustomerGroups={() => void loadCustomerGroups()}
        onCreateCustomerGroup={handleCreateCustomerGroup}
        onDeleteCustomerGroup={handleDeleteCustomerGroup}
        reportSummary={reportSummary}
        reportLoading={reportLoading}
        reportError={reportError}
        onLoadReportSummary={loadReportSummary}
        feedbackSaving={feedbackSaving}
        feedbackError={feedbackError}
        onSubmitFeedback={handleSubmitFeedback}
        productDemoSaving={productDemoSaving}
        productDemoError={productDemoError}
        onSubmitProductDemo={handleSubmitProductDemo}
        referralSummary={referralSummary}
        referralLoading={referralLoading}
        referralSaving={referralSaving}
        referralError={referralError}
        onRetryLoadReferral={() => void loadReferralSummary()}
        onSaveReferral={handleSaveReferral}
        onCreateReferralInvite={handleCreateReferralInvite}
      />
    );
  }

  return (
    <div className="relative flex min-h-dvh w-full flex-col overflow-x-hidden bg-[#050B18] text-white">
      {/* Subtle KivoSell dark navy & blue-cyan ambient glow */}
      <div
        className="pointer-events-none fixed inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <div className="absolute -top-44 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-gradient-to-b from-[#1261FF]/14 via-[#00C6E8]/8 to-transparent blur-3xl" />
      </div>

      {/* Settings Sticky Header */}
      <header className="pt-safe sticky top-0 z-30 border-b border-[#152544] bg-[#081020]/95 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-3xl items-center gap-3 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={onBackToDashboard}
            aria-label="Back to Dashboard"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[#CBD5E1] transition-colors hover:bg-[#12203A] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8]"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="min-w-0 flex-1">
            <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight text-white">
              Settings
            </h1>
            <p className="text-xs text-[#94A3B8] truncate">
              Manage account, business tools and store configuration
            </p>
          </div>
        </div>
      </header>

      {/* Vertically Scrollable Content */}
      <main className="relative z-10 mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 py-5 pb-20 sm:px-6 sm:py-6">
        {/* Top Company Profile Summary Card with Company Details Shortcut */}
        <section
          aria-label="Company account summary"
          className="rounded-3xl border border-[#1B2E52] bg-gradient-to-br from-[#0D1729] via-[#0F1E38] to-[#0B162C] p-4 shadow-[0_18px_45px_-20px_rgba(2,8,23,0.95)] sm:p-5"
        >
          <div className="flex items-center justify-between gap-3.5">
            <div className="flex min-w-0 items-center gap-3.5">
              {companyDetails.businessLogoUrl ? (
                <img
                  src={companyDetails.businessLogoUrl}
                  alt={companyDetails.companyName}
                  className="h-14 w-14 shrink-0 rounded-2xl border border-[#1E355E] bg-[#081020] object-cover"
                />
              ) : (
                <div className="shrink-0">
                  <KivoSellLogo showWordmark={false} size="md" />
                </div>
              )}

              <div className="min-w-0">
                <h2 className="font-display text-base sm:text-lg font-bold text-white truncate">
                  {companyDetails.companyName.trim() || 'Your KivoSell Store'}
                </h2>
                {companyDetails.mobileNumber.trim() && (
                  <p className="mt-0.5 text-xs sm:text-sm font-medium tabular-nums text-[#94A3B8] truncate">
                    {companyDetails.mobileNumber}
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActiveOption('company-details')}
              className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-xl border border-[#1E355E] bg-[#081020] px-3.5 text-xs sm:text-sm font-semibold text-[#00C6E8] transition-colors hover:border-[#00C6E8]/60 hover:bg-[#122240] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] whitespace-nowrap"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Company Details</span>
            </button>
          </div>
        </section>

        {/* Grouped Settings Sections (All 27 Options) */}
        {SETTINGS_MENU_GROUPS.map((group) => (
          <section key={group.heading} aria-label={group.heading}>
            <h3 className="mb-2.5 px-1 text-[11px] font-bold tracking-[0.14em] text-[#00C6E8]">
              {group.heading}
            </h3>

            <div className="overflow-hidden rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 divide-y divide-[#162747] shadow-[0_14px_38px_-18px_rgba(2,8,23,0.9)]">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isLogout = item.id === 'logout';

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.id === 'logout') {
                        setIsLogoutConfirmOpen(true);
                      } else {
                        setActiveOption(item.id);
                      }
                    }}
                    className={`group flex min-h-[64px] w-full items-center justify-between gap-3.5 px-4 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#00C6E8] sm:px-5 ${
                      isLogout
                        ? 'hover:bg-rose-500/10 active:bg-rose-500/15'
                        : 'hover:bg-[#132240] active:bg-[#172A4E]'
                    }`}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3.5">
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                          isLogout
                            ? 'border-rose-500/30 bg-rose-500/12 text-rose-300'
                            : 'border-[#1E355E] bg-[#081020] text-[#00C6E8] group-hover:border-[#00C6E8]/45'
                        }`}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>

                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-sm sm:text-[15px] font-semibold truncate ${
                            isLogout
                              ? 'text-rose-200 group-hover:text-rose-100'
                              : 'text-white group-hover:text-[#00C6E8]'
                          }`}
                        >
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-xs text-[#94A3B8] truncate">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    <ChevronRight
                      className={`h-4 w-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 ${
                        isLogout
                          ? 'text-rose-300'
                          : 'text-[#64748B] group-hover:text-[#00C6E8]'
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>
          </section>
        ))}

        {/* Bottom Logout Quick Action Button */}
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setIsLogoutConfirmOpen(true)}
            className="flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-2xl border border-rose-500/35 bg-rose-500/10 px-5 text-sm font-bold text-rose-200 transition-colors hover:bg-rose-500/20 hover:text-white active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Logout</span>
          </button>
        </div>
      </main>

      {/* Success Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 z-40 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center justify-between gap-3 rounded-2xl border border-[#00C6E8]/45 bg-[#0D1729]/95 px-4 py-3 text-xs sm:text-sm font-medium text-white shadow-2xl backdrop-blur-md"
        >
          <span className="min-w-0 flex-1">{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            aria-label="Dismiss toast"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#94A3B8] hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Logout Confirmation Dialog */}
      <LogoutConfirmDialog
        isOpen={isLogoutConfirmOpen}
        onCancel={() => setIsLogoutConfirmOpen(false)}
        onConfirm={() => {
          setIsLogoutConfirmOpen(false);
          onLogout();
        }}
      />
    </div>
  );
}

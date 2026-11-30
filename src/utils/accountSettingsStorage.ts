import type {
  AccountSettingsState,
  TeamMemberRole,
} from '../types/accountSettings';
import type { CompanyDetailsData } from '../types/settings';
import { sanitizeStoreSlug } from './storeBuilderStorage';

const ACCOUNT_SETTINGS_KEY_PREFIX = 'kivosell_portal_account_settings_v1';

export const TEAM_ROLE_PERMISSIONS: Record<TeamMemberRole, string[]> = {
  Owner: [
    'Full Business & Billing Control',
    'Team & Security Management',
    'Catalogues, Products & Orders',
    'Store Design & Publishing',
  ],
  Admin: [
    'Catalogues, Products & Orders',
    'Store Design & Publishing',
    'Settings & Operations',
  ],
  Manager: [
    'Manage Catalogues & Products',
    'Confirm, Accept & Complete Orders',
    'View Reports',
  ],
  Staff: [
    'View Catalogues & Products',
    'Update Order Notes & Packing Status',
  ],
  Viewer: [
    'View Catalogues & Products',
    'View Orders (Read-Only)',
  ],
};

export function isValidWebhookEndpointUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isValidOptionalGstin(gstin: string): boolean {
  const trimmed = gstin.trim().toUpperCase();
  if (!trimmed) return true;
  return /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(
    trimmed
  );
}

export function createDefaultAccountSettingsState(params: {
  merchantBusinessId: string;
  businessName: string;
  merchantOwnerName?: string;
  merchantPhone?: string;
  companyDetails?: Partial<CompanyDetailsData>;
}): AccountSettingsState {
  const nowIso = new Date().toISOString();
  const ownerName = params.merchantOwnerName?.trim() || 'Merchant Owner';
  const email =
    params.companyDetails?.emailAddress?.trim() || 'owner@kivosell.store';

  return {
    merchantBusinessId: params.merchantBusinessId,
    teamMembers: [
      {
        id: 'tm-owner',
        name: ownerName,
        email,
        role: 'Owner',
        permissions: TEAM_ROLE_PERMISSIONS.Owner,
        isActive: true,
        addedAt: '2026-01-10',
      },
      {
        id: 'tm-mgr-1',
        name: 'Amit Kulkarni',
        email: 'amit.ops@example-merchant.in',
        role: 'Manager',
        permissions: TEAM_ROLE_PERMISSIONS.Manager,
        isActive: true,
        addedAt: '2026-03-14',
      },
      {
        id: 'tm-staff-1',
        name: 'Sunil Verma',
        email: 'sunil.dispatch@example-merchant.in',
        role: 'Staff',
        permissions: TEAM_ROLE_PERMISSIONS.Staff,
        isActive: true,
        addedAt: '2026-06-02',
      },
    ],
    paymentGateways: [
      {
        gatewayId: 'razorpay',
        name: 'Razorpay',
        tagline: 'UPI, Cards, NetBanking & B2B Payment Links (Demo UI)',
        enabled: false,
        configured: false,
        merchantId: '',
        keyId: '',
        webhookUrl: '',
        testMode: true,
      },
      {
        gatewayId: 'cashfree',
        name: 'Cashfree',
        tagline: 'Instant Settlement & Bulk NEFT/UPI Collections (Demo UI)',
        enabled: false,
        configured: false,
        merchantId: '',
        keyId: '',
        webhookUrl: '',
        testMode: true,
      },
      {
        gatewayId: 'phonepe',
        name: 'PhonePe Payment Gateway',
        tagline: 'Zero-friction UPI QR & Intent Checkout (Demo UI)',
        enabled: false,
        configured: false,
        merchantId: '',
        keyId: '',
        webhookUrl: '',
        testMode: true,
      },
      {
        gatewayId: 'payu',
        name: 'PayU',
        tagline: 'Enterprise Cards, EMI & Corporate NetBanking (Demo UI)',
        enabled: false,
        configured: false,
        merchantId: '',
        keyId: '',
        webhookUrl: '',
        testMode: true,
      },
    ],
    shipping: {
      freeShippingEnabled: true,
      freeShippingMinOrderAmount: 10000,
      flatRateEnabled: true,
      flatRateAmount: 250,
      weightBasedEnabled: false,
      weightRatePerKg: 35,
      orderValueBasedEnabled: false,
      lowOrderThreshold: 3000,
      lowOrderFee: 180,
      localDeliveryEnabled: true,
      localDeliveryFee: 100,
      localDeliveryRadiusKm: 25,
    },
    tax: {
      taxEnabled: true,
      gstRegistered: Boolean(params.companyDetails?.gstin?.trim()),
      gstin: params.companyDetails?.gstin?.trim() || '',
      pricingMode: 'exclusive',
      defaultTaxRate: 18,
      productLevelTaxEnabled: true,
      cgstPercent: 9,
      sgstPercent: 9,
      igstPercent: 18,
    },
    inventory: {
      stockTrackingEnabled: true,
      lowStockAlertsEnabled: true,
      defaultLowStockThreshold: 10,
      outOfStockHandling: 'show-badge',
      allowOutOfStockOrders: false,
      autoGenerateSku: true,
      skuPrefix: 'KIVO-',
      stockUpdatePreference: 'on-order-confirmed',
    },
    checkout: {
      guestCheckoutEnabled: true,
      requireCustomerName: true,
      requireMobileNumber: true,
      requireEmail: false,
      requireDeliveryAddress: true,
      allowCustomerNotes: true,
      minimumOrderAmount: 1000,
      orderConfirmationMessage:
        'Thank you for placing your wholesale enquiry. Our dispatch desk will confirm stock & transport details shortly.',
      checkoutInstructions:
        'Include GSTIN in notes if you require a B2B tax invoice.',
    },
    general: {
      timezone: 'Asia/Kolkata (IST · UTC+05:30)',
      dateFormat: 'DD/MM/YYYY',
      currencyDisplay: 'INR (₹)',
      defaultLanguage: 'en',
      storeAvailability: 'open',
      maintenanceMode: false,
      maintenanceMessage:
        'Our storefront is undergoing quick catalog updates. Please check back shortly.',
    },
    cataloguePreferences: {
      defaultLayout: 'grid',
      productsPerPage: 24,
      defaultVisibility: 'published',
      productSorting: 'newest',
      displayProductCount: true,
      displayProductPrices: true,
    },
    language: {
      preferredLanguage: 'en',
    },
    customFields: [
      {
        id: 'cf-gst',
        name: 'Buyer GSTIN Number',
        type: 'Text',
        required: false,
        placeholder: '27AAAAA0000A1Z5',
      },
      {
        id: 'cf-transport',
        name: 'Preferred Transport / Courier',
        type: 'Dropdown',
        required: false,
        placeholder: 'Shree Maruti / VRL / Self Pickup',
      },
    ],
    productOptionPresets: [
      {
        id: 'opt-size',
        name: 'Apparel Sizes',
        category: 'Size',
        values: ['S', 'M', 'L', 'XL', 'XXL'],
      },
      {
        id: 'opt-colour',
        name: 'Standard Colours',
        category: 'Colour',
        values: ['Red', 'Blue', 'Green', 'Black', 'White'],
      },
      {
        id: 'opt-material',
        name: 'Build Material',
        category: 'Material',
        values: ['Virgin Polymer', 'Stainless Steel', '100% Cotton', 'Ceramic'],
      },
      {
        id: 'opt-capacity',
        name: 'Bucket & Container Capacity',
        category: 'Capacity',
        values: ['10 Litre', '15 Litre', '20 Litre', '25 Litre'],
      },
      {
        id: 'opt-weight',
        name: 'Wholesale Pack Weight',
        category: 'Weight',
        values: ['500g', '1 Kg', '5 Kg', '25 Kg Sack'],
      },
    ],
    productTypes: [
      {
        id: 'pt-wholesale',
        name: 'Standard Wholesale Lot',
        description: 'Ready-stock carton and MOQ-based B2B items.',
        isActive: true,
      },
      {
        id: 'pt-made-to-order',
        name: 'Made-to-Order Manufacturing',
        description: 'Custom colour or logo embossed production runs.',
        isActive: true,
      },
      {
        id: 'pt-sample',
        name: 'Retail Evaluation Sample',
        description: 'Single-unit sample packs for new retail buyers.',
        isActive: false,
      },
    ],
    metalRates: [
      {
        id: 'mr-gold',
        metal: 'Gold',
        purity: '24K (999)',
        ratePerGramInr: 7650,
        unitLabel: 'per 1g (Sample)',
        lastUpdated: 'Sample reference · Nov 2026',
      },
      {
        id: 'mr-silver',
        metal: 'Silver',
        purity: '999 Fine',
        ratePerGramInr: 92,
        unitLabel: 'per 1g (Sample)',
        lastUpdated: 'Sample reference · Nov 2026',
      },
      {
        id: 'mr-platinum',
        metal: 'Platinum',
        purity: '950 Pure',
        ratePerGramInr: 3180,
        unitLabel: 'per 1g (Sample)',
        lastUpdated: 'Sample reference · Nov 2026',
      },
    ],
    coupons: [
      {
        id: 'cpn-bulk5',
        code: 'BULK5',
        discountType: 'percentage',
        discountValue: 5,
        minimumOrderValue: 15000,
        expiryDate: '2026-12-31',
        isActive: true,
      },
      {
        id: 'cpn-fest500',
        code: 'WELCOME500',
        discountType: 'flat',
        discountValue: 500,
        minimumOrderValue: 8000,
        expiryDate: '2026-12-31',
        isActive: true,
      },
    ],
    customerGroups: [
      {
        id: 'cg-distributors',
        name: 'Tier-1 Distributors',
        description: 'High-volume regional distributors with priority dispatch.',
        assignedCustomerNames: ['Metro Kitchen Distributors', 'City Bazaar Wholesale'],
      },
      {
        id: 'cg-retailers',
        name: 'Regular Retail Stores',
        description: 'Repeat retail store accounts ordering monthly replenishments.',
        assignedCustomerNames: ['Patel Home Needs & Hardware', 'Verma General Stores'],
      },
    ],
    marketing: {
      facebookPixelId: '',
      facebookPixelEnabled: false,
      googleAnalyticsId: '',
      googleAnalyticsEnabled: false,
      googleSearchConsoleCode: '',
      googleSearchConsoleEnabled: false,
    },
    webhooks: [
      {
        id: 'wh-demo-1',
        name: 'Order ERP Sync (Demo)',
        endpointUrl: 'https://example.com/webhooks/kivosell-orders',
        events: ['order.created', 'order.confirmed'],
        isActive: false,
      },
    ],
    developerApi: {
      placeholderKey: 'kv_demo_pk_sample_placeholder_2026',
      permissions: {
        readCatalogues: true,
        readProducts: true,
        readOrders: true,
        manageOrders: false,
      },
      docsUrlPlaceholder: 'https://docs.kivosell.example/merchant-api',
    },
    subscription: {
      currentPlanId: 'starter',
      billingCycle: 'monthly',
    },
    privacy: {
      publicStoreVisibility: 'public',
      defaultCataloguePrivacy: 'published',
      maskCustomerPhoneInExports: false,
      dataDeletionRequestedAt: null,
    },
    supportEntries: [],
    updatedAt: nowIso,
  };
}

function getStorageKey(merchantBusinessId: string): string {
  return `${ACCOUNT_SETTINGS_KEY_PREFIX}:${sanitizeStoreSlug(merchantBusinessId || 'default-merchant')}`;
}

function stripForbiddenSecrets(state: AccountSettingsState): AccountSettingsState {
  // Never store secret keys or real credentials in localStorage
  return {
    ...state,
    paymentGateways: state.paymentGateways.map((gw) => ({
      gatewayId: gw.gatewayId,
      name: gw.name,
      tagline: gw.tagline,
      enabled: gw.enabled,
      configured: gw.configured,
      merchantId: gw.merchantId,
      keyId: gw.keyId,
      webhookUrl: gw.webhookUrl,
      testMode: gw.testMode,
    })),
  };
}

export function loadAccountSettingsState(params: {
  merchantBusinessId: string;
  businessName: string;
  merchantOwnerName?: string;
  merchantPhone?: string;
  companyDetails?: Partial<CompanyDetailsData>;
}): AccountSettingsState {
  const fallback = createDefaultAccountSettingsState(params);
  if (typeof window === 'undefined') return fallback;

  try {
    const raw = window.localStorage.getItem(
      getStorageKey(params.merchantBusinessId)
    );
    if (!raw) {
      saveAccountSettingsState(params.merchantBusinessId, fallback);
      return fallback;
    }
    const parsed = JSON.parse(raw) as Partial<AccountSettingsState>;
    if (!parsed || typeof parsed !== 'object') return fallback;

    return {
      ...fallback,
      ...parsed,
      merchantBusinessId: params.merchantBusinessId,
      teamMembers: Array.isArray(parsed.teamMembers)
        ? parsed.teamMembers
        : fallback.teamMembers,
      paymentGateways: Array.isArray(parsed.paymentGateways)
        ? parsed.paymentGateways
        : fallback.paymentGateways,
      shipping: { ...fallback.shipping, ...(parsed.shipping ?? {}) },
      tax: { ...fallback.tax, ...(parsed.tax ?? {}) },
      inventory: { ...fallback.inventory, ...(parsed.inventory ?? {}) },
      checkout: { ...fallback.checkout, ...(parsed.checkout ?? {}) },
      general: { ...fallback.general, ...(parsed.general ?? {}) },
      cataloguePreferences: {
        ...fallback.cataloguePreferences,
        ...(parsed.cataloguePreferences ?? {}),
      },
      language: { ...fallback.language, ...(parsed.language ?? {}) },
      customFields: Array.isArray(parsed.customFields)
        ? parsed.customFields
        : fallback.customFields,
      productOptionPresets: Array.isArray(parsed.productOptionPresets)
        ? parsed.productOptionPresets
        : fallback.productOptionPresets,
      productTypes: Array.isArray(parsed.productTypes)
        ? parsed.productTypes
        : fallback.productTypes,
      metalRates: Array.isArray(parsed.metalRates)
        ? parsed.metalRates
        : fallback.metalRates,
      coupons: Array.isArray(parsed.coupons) ? parsed.coupons : fallback.coupons,
      customerGroups: Array.isArray(parsed.customerGroups)
        ? parsed.customerGroups
        : fallback.customerGroups,
      marketing: { ...fallback.marketing, ...(parsed.marketing ?? {}) },
      webhooks: Array.isArray(parsed.webhooks)
        ? parsed.webhooks
        : fallback.webhooks,
      developerApi: {
        ...fallback.developerApi,
        ...(parsed.developerApi ?? {}),
        permissions: {
          ...fallback.developerApi.permissions,
          ...(parsed.developerApi?.permissions ?? {}),
        },
      },
      subscription: {
        ...fallback.subscription,
        ...(parsed.subscription ?? {}),
      },
      privacy: { ...fallback.privacy, ...(parsed.privacy ?? {}) },
      supportEntries: Array.isArray(parsed.supportEntries)
        ? parsed.supportEntries
        : fallback.supportEntries,
    };
  } catch {
    return fallback;
  }
}

export function saveAccountSettingsState(
  merchantBusinessId: string,
  state: AccountSettingsState
): void {
  if (typeof window === 'undefined') return;
  try {
    const clean = stripForbiddenSecrets({
      ...state,
      updatedAt: new Date().toISOString(),
    });
    window.localStorage.setItem(
      getStorageKey(merchantBusinessId),
      JSON.stringify(clean)
    );
  } catch {
    // Graceful no-op on storage quota error
  }
}

export function downloadMerchantWorkspaceJsonExport(payload: unknown): void {
  if (typeof window === 'undefined') return;
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `kivosell-merchant-export-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

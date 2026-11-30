export type TeamMemberRole = 'Owner' | 'Admin' | 'Manager' | 'Staff' | 'Viewer';

export type AssignableTeamRoleValue = 'admin' | 'manager' | 'staff' | 'viewer';

export interface TeamMemberRecord {
  id: string;
  name: string;
  email: string;
  role: TeamMemberRole;
  permissions: string[];
  isActive: boolean;
  addedAt: string;
}

export type PaymentGatewayId = 'razorpay' | 'cashfree' | 'phonepe' | 'payu';

export interface PaymentGatewayConfig {
  gatewayId: PaymentGatewayId;
  name: string;
  tagline: string;
  enabled: boolean;
  configured: boolean;
  merchantId: string;
  keyId: string;
  webhookUrl: string;
  testMode: boolean;
  // Note: secretKey is strictly ephemeral in-memory only and never saved to localStorage
}

export interface ShippingCostSettings {
  freeShippingEnabled: boolean;
  freeShippingMinOrderAmount: number;
  flatRateEnabled: boolean;
  flatRateAmount: number;
  weightBasedEnabled: boolean;
  weightRatePerKg: number;
  orderValueBasedEnabled: boolean;
  lowOrderThreshold: number;
  lowOrderFee: number;
  localDeliveryEnabled: boolean;
  localDeliveryFee: number;
  localDeliveryRadiusKm: number;
}

export interface TaxSettings {
  taxEnabled: boolean;
  gstRegistered: boolean;
  gstin: string;
  pricingMode: 'exclusive' | 'inclusive';
  defaultTaxRate: number;
  productLevelTaxEnabled: boolean;
  cgstPercent: number;
  sgstPercent: number;
  igstPercent: number;
}

export type OutOfStockHandling = 'show-badge' | 'hide-product' | 'move-to-bottom';

export interface InventorySettings {
  stockTrackingEnabled: boolean;
  lowStockAlertsEnabled: boolean;
  defaultLowStockThreshold: number;
  outOfStockHandling: OutOfStockHandling;
  allowOutOfStockOrders: boolean;
  autoGenerateSku: boolean;
  skuPrefix: string;
  stockUpdatePreference: 'on-order-confirmed' | 'on-order-accepted' | 'manual';
}

export interface CheckoutSettings {
  guestCheckoutEnabled: boolean;
  requireCustomerName: boolean;
  requireMobileNumber: boolean;
  requireEmail: boolean;
  requireDeliveryAddress: boolean;
  allowCustomerNotes: boolean;
  minimumOrderAmount: number;
  orderConfirmationMessage: string;
  checkoutInstructions: string;
}

export interface GeneralSettings {
  timezone: string;
  dateFormat: 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD';
  currencyDisplay: 'INR (₹)' | 'USD ($)' | 'EUR (€)' | 'GBP (£)' | 'AED (د.إ)';
  defaultLanguage: LanguageCode;
  storeAvailability: 'open' | 'temporarily-paused';
  maintenanceMode: boolean;
  maintenanceMessage: string;
}

export type ProductSortOrder =
  | 'newest'
  | 'price-low-high'
  | 'price-high-low'
  | 'name-az';

export interface CataloguePreferencesSettings {
  defaultLayout: 'grid' | 'list';
  productsPerPage: number;
  defaultVisibility: 'published' | 'draft';
  productSorting: ProductSortOrder;
  displayProductCount: boolean;
  displayProductPrices: boolean;
}

export type LanguageCode = 'en' | 'hi' | 'es' | 'fr' | 'ar';

export interface LanguageSettings {
  preferredLanguage: LanguageCode;
}

export type CustomFieldInputType =
  | 'Text'
  | 'Number'
  | 'Dropdown'
  | 'Date'
  | 'Checkbox';

export interface CustomFieldDefinition {
  id: string;
  name: string;
  type: CustomFieldInputType;
  required: boolean;
  placeholder?: string;
}

export interface ProductOptionPreset {
  id: string;
  name: string;
  category: 'Size' | 'Colour' | 'Material' | 'Capacity' | 'Weight' | 'Custom';
  values: string[];
}

export interface ProductTypeDefinition {
  id: string;
  name: string;
  description: string;
  isActive: boolean;
}

export interface MetalRateRecord {
  id: string;
  metal: 'Gold' | 'Silver' | 'Platinum';
  purity: string;
  ratePerGramInr: number;
  unitLabel: string;
  lastUpdated: string;
}

export interface CouponDefinition {
  id: string;
  code: string;
  discountType: 'percentage' | 'flat';
  discountValue: number;
  minimumOrderValue: number;
  expiryDate: string;
  isActive: boolean;
}

export interface CustomerGroupDefinition {
  id: string;
  name: string;
  description: string;
  assignedCustomerNames: string[];
}

export interface MarketingTrackingSettings {
  facebookPixelId: string;
  facebookPixelEnabled: boolean;
  googleAnalyticsId: string;
  googleAnalyticsEnabled: boolean;
  googleSearchConsoleCode: string;
  googleSearchConsoleEnabled: boolean;
}

export type WebhookEventType =
  | 'order.created'
  | 'order.confirmed'
  | 'order.completed'
  | 'product.updated'
  | 'catalogue.published';

export interface WebhookConfig {
  id: string;
  name: string;
  endpointUrl: string;
  events: WebhookEventType[];
  isActive: boolean;
}

export interface DeveloperApiSettings {
  placeholderKey: string;
  permissions: {
    readCatalogues: boolean;
    readProducts: boolean;
    readOrders: boolean;
    manageOrders: boolean;
  };
  docsUrlPlaceholder: string;
}

export type PlanTierId = 'free' | 'starter' | 'business' | 'enterprise';

export interface SubscriptionPlanSettings {
  currentPlanId: PlanTierId;
  billingCycle: 'monthly' | 'annual';
}

export interface PrivacySettings {
  publicStoreVisibility: 'public' | 'link-only' | 'private';
  defaultCataloguePrivacy: 'published' | 'draft';
  maskCustomerPhoneInExports: boolean;
  dataDeletionRequestedAt: string | null;
}

export interface SupportFeedbackEntry {
  id: string;
  type: 'support' | 'feedback' | 'demo';
  subject: string;
  message: string;
  createdAt: string;
}

export interface AccountSettingsState {
  merchantBusinessId: string;
  teamMembers: TeamMemberRecord[];
  paymentGateways: PaymentGatewayConfig[];
  shipping: ShippingCostSettings;
  tax: TaxSettings;
  inventory: InventorySettings;
  checkout: CheckoutSettings;
  general: GeneralSettings;
  cataloguePreferences: CataloguePreferencesSettings;
  language: LanguageSettings;
  customFields: CustomFieldDefinition[];
  productOptionPresets: ProductOptionPreset[];
  productTypes: ProductTypeDefinition[];
  metalRates: MetalRateRecord[];
  coupons: CouponDefinition[];
  customerGroups: CustomerGroupDefinition[];
  marketing: MarketingTrackingSettings;
  webhooks: WebhookConfig[];
  developerApi: DeveloperApiSettings;
  subscription: SubscriptionPlanSettings;
  privacy: PrivacySettings;
  supportEntries: SupportFeedbackEntry[];
  updatedAt: string;
}

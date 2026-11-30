export type StoreSubPageId =
  | 'manage-app'
  | 'customer-management'
  // Design
  | 'themes'
  | 'site-menu'
  // Content
  | 'basic-details'
  | 'catalogues'
  | 'front-page'
  | 'product-options'
  | 'language'
  | 'catalogue-privacy'
  | 'custom-fields'
  | 'metal-rates'
  | 'product-type'
  // Marketing
  | 'push-notifications'
  | 'coupons'
  | 'qr-code'
  | 'facebook-pixel'
  | 'reports'
  // Settings
  | 'general-settings'
  | 'taxes'
  | 'sms'
  | 'inventory'
  | 'checkout'
  | 'payments'
  | 'shipping'
  | 'developer-api';

export interface SiteMenuItem {
  id: string;
  label: string;
  target: string;
  visible: boolean;
}

export interface ProductOptionGroup {
  id: string;
  name: string;
  values: string[];
}

export interface StoreCustomField {
  id: string;
  label: string;
  type: 'Text' | 'Number' | 'Dropdown';
  required: boolean;
}

export interface MetalRateItem {
  id: string;
  metalName: string;
  purity: string;
  pricePerGram: string;
}

export interface ProductTypeItem {
  id: string;
  name: string;
  active: boolean;
}

export interface StoreCustomer {
  id: string;
  name: string;
  phone: string;
  group: string;
}

export interface PushNotificationEntry {
  id: string;
  title: string;
  message: string;
  sentAt: string;
}

export interface StoreCoupon {
  id: string;
  code: string;
  discountPercent: number;
  minOrderAmount: number;
  active: boolean;
}

export interface StoreState {
  domain: string;
  publishedCatalogueIds: string[];
  appEnabled: boolean;
  appName: string;
  appInstallBanner: boolean;
  appPushAlerts: boolean;
  customers: StoreCustomer[];
  // Design
  selectedThemeId: 'kivo-navy' | 'cyan-modern' | 'minimal-slate' | 'midnight-luxe';
  accentColor: string;
  headerStyle: 'centered' | 'compact';
  showStoreBanner: boolean;
  siteMenuItems: SiteMenuItem[];
  // Content
  heroTitle: string;
  heroSubtitle: string;
  showFeaturedCatalogues: boolean;
  showNewArrivals: boolean;
  showAboutSection: boolean;
  showWhatsappButton: boolean;
  productOptions: ProductOptionGroup[];
  storeLanguage: string;
  cataloguePrivacyMode: 'public' | 'link-only' | 'private';
  requireBuyerApproval: boolean;
  customFields: StoreCustomField[];
  showMetalRatesOnStore: boolean;
  metalRates: MetalRateItem[];
  productTypes: ProductTypeItem[];
  // Marketing
  notifications: PushNotificationEntry[];
  coupons: StoreCoupon[];
  facebookPixelId: string;
  pixelViewContent: boolean;
  pixelAddToCart: boolean;
  pixelPurchase: boolean;
  // Settings
  orderIdPrefix: string;
  timezone: string;
  maintenanceMode: boolean;
  taxEnabled: boolean;
  gstin: string;
  taxRate: string;
  pricesIncludeTax: boolean;
  smsOrderConfirm: boolean;
  smsOrderDispatch: boolean;
  smsSenderId: string;
  trackInventory: boolean;
  lowStockThreshold: string;
  hideOutOfStock: boolean;
  requireEmail: boolean;
  requirePinCode: boolean;
  allowOrderNotes: boolean;
  minOrderAmount: string;
  codEnabled: boolean;
  upiEnabled: boolean;
  onlinePayEnabled: boolean;
  merchantUpiId: string;
  shippingMode: 'free' | 'flat' | 'threshold';
  flatShippingRate: string;
  freeShippingAbove: string;
  apiKey: string;
  webhookUrl: string;
  webhookOrdersEnabled: boolean;
}

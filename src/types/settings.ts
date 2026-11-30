export type SettingsSectionId =
  | 'company-details'
  | 'team-access'
  | 'refer-friend'
  | 'product-demo'
  | 'follow-us'
  | 'knowledge-center'
  | 'reseller-channel'
  | 'custom-fields'
  | 'company-qr'
  | 'reports'
  | 'plans-billing'
  | 'tax-settings'
  | 'payment-gateway'
  | 'shipping-cost'
  | 'coupons'
  | 'inventory-settings'
  | 'facebook-pixel'
  | 'language-settings'
  | 'catalogue-settings'
  | 'checkout-settings'
  | 'customer-groups'
  | 'privacy-settings'
  | 'kivosell-web'
  | 'about-us'
  | 'suggestions-feedback'
  | 'rate-us'
  | 'logout';

export type SettingsGroupKey =
  | 'COMPANY & ACCOUNT'
  | 'BUSINESS MANAGEMENT'
  | 'SALES & MARKETING'
  | 'STORE CONFIGURATION'
  | 'OTHER';

export type BusinessTypeOption =
  | 'Manufacturer'
  | 'Wholesaler'
  | 'Distributor'
  | 'Retailer'
  | 'Other';

export interface CompanyDetailsData {
  // Basic Company Details
  name: string;
  companyName: string;
  businessLogoUrl: string;
  currency: string;
  domain: string;
  emailAddress: string;
  mobileNumber: string;
  businessAddress: string;
  aboutYou: string;
  // Business Information
  businessCategory: string;
  businessType: BusinessTypeOption | '';
  gstin: string;
  websiteUrl: string;
  contactPerson: string;
  // Social Media
  facebookPage: string;
  instagram: string;
  youtubeChannel: string;
  twitterHandle: string;
  whatsappBusinessNumber: string;
}

export interface TeamMember {
  id: string;
  name: string;
  phone: string;
  role: 'Admin' | 'Catalog Manager' | 'Order Staff';
}

export interface CustomFieldItem {
  id: string;
  label: string;
  type: 'Text' | 'Number' | 'Dropdown';
  enabled: boolean;
}

export interface CouponItem {
  id: string;
  code: string;
  discountPercent: number;
  minOrderAmount: number;
  active: boolean;
}

export interface CustomerGroupItem {
  id: string;
  name: string;
  discountPercent: number;
  memberCount: number;
}

export interface SettingsDemoState {
  teamMembers: TeamMember[];
  resellerEnabled: boolean;
  resellerMarginPercent: string;
  resellerAutoApprove: boolean;
  customFields: CustomFieldItem[];
  taxEnabled: boolean;
  gstNumber: string;
  defaultTaxRate: string;
  pricesIncludeTax: boolean;
  paymentCodEnabled: boolean;
  paymentUpiEnabled: boolean;
  paymentOnlineEnabled: boolean;
  upiId: string;
  shippingMode: 'free' | 'flat' | 'threshold';
  flatShippingFee: string;
  freeShippingThreshold: string;
  coupons: CouponItem[];
  trackInventory: boolean;
  lowStockAlert: string;
  hideOutOfStock: boolean;
  facebookPixelId: string;
  trackViewContent: boolean;
  trackAddToCart: boolean;
  trackPurchase: boolean;
  language: string;
  showPrices: boolean;
  showSku: boolean;
  whatsappEnquiry: boolean;
  catalogueLayout: 'grid' | 'list';
  requireEmailAtCheckout: boolean;
  requirePinCode: boolean;
  allowOrderNotes: boolean;
  minOrderValue: string;
  customerGroups: CustomerGroupItem[];
  storeVisibility: 'public' | 'link-only' | 'private';
  hideFromSearchEngines: boolean;
  dataRetentionDays: string;
  selectedDemoPlan: 'Starter' | 'Growth' | 'Enterprise';
  billingCycle: 'monthly' | 'yearly';
  guidedDemoRequested: boolean;
}

import type { LucideIcon } from 'lucide-react';
import {
  Activity,
  BarChart3,
  BookOpen,
  Building2,
  CreditCard,
  Crown,
  Gift,
  Globe,
  Info,
  Languages,
  LayoutGrid,
  LogOut,
  MessageSquarePlus,
  Network,
  PackageCheck,
  PlayCircle,
  QrCode,
  Receipt,
  Share2,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Star,
  TicketPercent,
  Truck,
  UserCheck,
  Users,
} from 'lucide-react';
import type {
  SettingsDemoState,
  SettingsGroupKey,
  SettingsSectionId,
} from '../types/settings';

export interface SettingsMenuItem {
  id: SettingsSectionId;
  title: string;
  description: string;
  icon: LucideIcon;
  isDestructive?: boolean;
}

export interface SettingsMenuGroup {
  heading: SettingsGroupKey;
  items: SettingsMenuItem[];
}

export const SETTINGS_MENU_GROUPS: SettingsMenuGroup[] = [
  {
    heading: 'COMPANY & ACCOUNT',
    items: [
      {
        id: 'company-details',
        title: 'Company Details',
        description: 'Business name, logo, contact and address info',
        icon: Building2,
      },
      {
        id: 'team-access',
        title: 'Team Account Access',
        description: 'Manage staff roles and store permissions',
        icon: Users,
      },
      {
        id: 'refer-friend',
        title: 'Refer KivoSell to a Friend',
        description: 'Invite merchants and earn referral rewards',
        icon: Gift,
      },
      {
        id: 'product-demo',
        title: 'Product Demo',
        description: 'Watch walkthroughs and request a live tour',
        icon: PlayCircle,
      },
      {
        id: 'follow-us',
        title: 'Follow Us',
        description: 'Connect with KivoSell social channels',
        icon: Share2,
      },
      {
        id: 'knowledge-center',
        title: 'Knowledge Center',
        description: 'Merchant guides, FAQs and catalogue tips',
        icon: BookOpen,
      },
    ],
  },
  {
    heading: 'BUSINESS MANAGEMENT',
    items: [
      {
        id: 'reseller-channel',
        title: 'Reseller Channel',
        description: 'Configure reseller pricing and approvals',
        icon: Network,
      },
      {
        id: 'custom-fields',
        title: 'Custom Fields',
        description: 'Add custom product attributes and inputs',
        icon: SlidersHorizontal,
      },
      {
        id: 'company-qr',
        title: 'Company QR Code',
        description: 'Share or download your storefront QR code',
        icon: QrCode,
      },
      {
        id: 'reports',
        title: 'Reports',
        description: 'View catalogue traffic and order insights',
        icon: BarChart3,
      },
      {
        id: 'plans-billing',
        title: 'Plans & Billing',
        description: 'Review your trial status and plan options',
        icon: Crown,
      },
      {
        id: 'tax-settings',
        title: 'Tax Settings',
        description: 'GSTIN details and default tax rates',
        icon: Receipt,
      },
      {
        id: 'payment-gateway',
        title: 'Payment Gateway Settings',
        description: 'Enable COD, UPI and online checkout modes',
        icon: CreditCard,
      },
      {
        id: 'shipping-cost',
        title: 'Shipping Cost Settings',
        description: 'Set flat rates or free shipping thresholds',
        icon: Truck,
      },
    ],
  },
  {
    heading: 'SALES & MARKETING',
    items: [
      {
        id: 'coupons',
        title: 'Coupons',
        description: 'Create and manage promotional discount codes',
        icon: TicketPercent,
      },
      {
        id: 'inventory-settings',
        title: 'Inventory Settings',
        description: 'Stock tracking and low-inventory alerts',
        icon: PackageCheck,
      },
      {
        id: 'facebook-pixel',
        title: 'Facebook Pixel',
        description: 'Track catalogue views and ad conversions',
        icon: Activity,
      },
    ],
  },
  {
    heading: 'STORE CONFIGURATION',
    items: [
      {
        id: 'language-settings',
        title: 'Language Settings',
        description: 'Choose app and digital catalogue language',
        icon: Languages,
      },
      {
        id: 'catalogue-settings',
        title: 'Catalogue Settings',
        description: 'Price display, layout grid and enquiry options',
        icon: LayoutGrid,
      },
      {
        id: 'checkout-settings',
        title: 'Checkout Settings',
        description: 'Customer fields, order notes and minimums',
        icon: ShoppingBag,
      },
      {
        id: 'customer-groups',
        title: 'Customer Groups',
        description: 'Segment wholesale and VIP buyer tiers',
        icon: UserCheck,
      },
      {
        id: 'privacy-settings',
        title: 'Privacy Settings',
        description: 'Store visibility and buyer data controls',
        icon: ShieldCheck,
      },
    ],
  },
  {
    heading: 'OTHER',
    items: [
      {
        id: 'kivosell-web',
        title: 'KivoSell Web',
        description: 'Manage catalogues on desktop browser',
        icon: Globe,
      },
      {
        id: 'about-us',
        title: 'About Us',
        description: 'App version, mission and legal summaries',
        icon: Info,
      },
      {
        id: 'suggestions-feedback',
        title: 'Suggestions & Feedback',
        description: 'Share ideas to help improve KivoSell',
        icon: MessageSquarePlus,
      },
      {
        id: 'rate-us',
        title: 'Rate Us',
        description: 'Rate your KivoSell merchant experience',
        icon: Star,
      },
      {
        id: 'logout',
        title: 'Logout',
        description: 'Sign out of your current KivoSell session',
        icon: LogOut,
        isDestructive: true,
      },
    ],
  },
];

export const INITIAL_SETTINGS_DEMO_STATE: SettingsDemoState = {
  teamMembers: [
    {
      id: 'tm-1',
      name: 'Aarav Mehta',
      phone: '+91 98201 44120',
      role: 'Admin',
    },
    {
      id: 'tm-2',
      name: 'Priya Nair',
      phone: '+91 98112 73890',
      role: 'Catalog Manager',
    },
  ],
  resellerEnabled: true,
  resellerMarginPercent: '12',
  resellerAutoApprove: false,
  customFields: [
    { id: 'cf-1', label: 'Fabric / Material', type: 'Text', enabled: true },
    { id: 'cf-2', label: 'HSN Code', type: 'Number', enabled: true },
    { id: 'cf-3', label: 'Dispatch Time', type: 'Dropdown', enabled: false },
  ],
  taxEnabled: true,
  gstNumber: '27AABCK4821L1Z5',
  defaultTaxRate: '18',
  pricesIncludeTax: true,
  paymentCodEnabled: true,
  paymentUpiEnabled: true,
  paymentOnlineEnabled: false,
  upiId: 'kivosell.store@okaxis',
  shippingMode: 'threshold',
  flatShippingFee: '75',
  freeShippingThreshold: '999',
  coupons: [
    {
      id: 'cp-1',
      code: 'WELCOME10',
      discountPercent: 10,
      minOrderAmount: 499,
      active: true,
    },
    {
      id: 'cp-2',
      code: 'FESTIVE15',
      discountPercent: 15,
      minOrderAmount: 1499,
      active: true,
    },
  ],
  trackInventory: true,
  lowStockAlert: '5',
  hideOutOfStock: false,
  facebookPixelId: '',
  trackViewContent: true,
  trackAddToCart: true,
  trackPurchase: true,
  language: 'English',
  showPrices: true,
  showSku: true,
  whatsappEnquiry: true,
  catalogueLayout: 'grid',
  requireEmailAtCheckout: false,
  requirePinCode: true,
  allowOrderNotes: true,
  minOrderValue: '250',
  customerGroups: [
    {
      id: 'cg-1',
      name: 'Wholesale Buyers',
      discountPercent: 15,
      memberCount: 28,
    },
    {
      id: 'cg-2',
      name: 'Retail VIP',
      discountPercent: 8,
      memberCount: 64,
    },
  ],
  storeVisibility: 'public',
  hideFromSearchEngines: false,
  dataRetentionDays: '365',
  selectedDemoPlan: 'Growth',
  billingCycle: 'monthly',
  guidedDemoRequested: false,
};

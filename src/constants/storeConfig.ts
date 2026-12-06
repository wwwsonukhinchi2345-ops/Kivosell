import type { LucideIcon } from 'lucide-react';
import {
  Activity,
  BarChart3,
  BellRing,
  Building2,
  Coins,
  CreditCard,
  FileCode2,
  FolderKanban,
  Languages,
  LayoutTemplate,
  ListChecks,
  Lock,
  Menu,
  MessageSquare,
  PackageCheck,
  Palette,
  QrCode,
  Receipt,
  Settings,
  ShoppingBag,
  SlidersHorizontal,
  Tags,
  TicketPercent,
  Truck,
} from 'lucide-react';
import type { StoreState, StoreSubPageId } from '../types/store';

export interface StoreSectionLink {
  id: StoreSubPageId;
  title: string;
  description: string;
  icon: LucideIcon;
}

export interface StoreSectionGroup {
  heading: 'DESIGN' | 'CONTENT' | 'MARKETING' | 'SETTINGS';
  items: StoreSectionLink[];
}

export const STORE_SECTION_GROUPS: StoreSectionGroup[] = [
  {
    heading: 'DESIGN',
    items: [
      {
        id: 'themes',
        title: 'Themes',
        description: 'Store theme selection and appearance customization',
        icon: Palette,
      },
      {
        id: 'site-menu',
        title: 'Site Menu',
        description: 'Create, edit, reorder and delete website menu items',
        icon: Menu,
      },
    ],
  },
  {
    heading: 'CONTENT',
    items: [
      {
        id: 'basic-details',
        title: 'Basic Details',
        description: 'Business name, logo, contact info and social links',
        icon: Building2,
      },
      {
        id: 'catalogues',
        title: 'Catalogues',
        description: 'Manage which catalogues are published on your store',
        icon: FolderKanban,
      },
      {
        id: 'front-page',
        title: 'Front Page',
        description: 'Customize homepage hero banner and visible sections',
        icon: LayoutTemplate,
      },
      {
        id: 'product-options',
        title: 'Product Options',
        description: 'Manage variant options like Size, Color or Material',
        icon: ListChecks,
      },
      {
        id: 'language',
        title: 'Language',
        description: 'Select default language for your online storefront',
        icon: Languages,
      },
      {
        id: 'catalogue-privacy',
        title: 'Catalogue Privacy',
        description: 'Configure public, link-only or private buyer access',
        icon: Lock,
      },
      {
        id: 'custom-fields',
        title: 'Custom Fields',
        description: 'Add and manage additional product specification fields',
        icon: SlidersHorizontal,
      },
      {
        id: 'metal-rates',
        title: 'Metal Rates',
        description: 'Manage gold, silver and bullion prices per gram',
        icon: Coins,
      },
      {
        id: 'product-type',
        title: 'Product Type',
        description: 'Organize product categories and classification types',
        icon: Tags,
      },
    ],
  },
  {
    heading: 'MARKETING',
    items: [
      {
        id: 'push-notifications',
        title: 'Push Notifications',
        description: 'Send updates and announcements to storefront buyers',
        icon: BellRing,
      },
      {
        id: 'coupons',
        title: 'Coupons',
        description: 'Create and manage promotional discount codes',
        icon: TicketPercent,
      },
      {
        id: 'qr-code',
        title: 'QR Code',
        description: 'Share or download your digital store QR poster',
        icon: QrCode,
      },
      {
        id: 'facebook-pixel',
        title: 'Facebook Pixel',
        description: 'Track storefront views and ad conversion events',
        icon: Activity,
      },
      {
        id: 'reports',
        title: 'Reports',
        description: 'Monitor store traffic, views and enquiry performance',
        icon: BarChart3,
      },
    ],
  },
  {
    heading: 'SETTINGS',
    items: [
      {
        id: 'general-settings',
        title: 'General Settings',
        description: 'Order prefix, timezone and store availability mode',
        icon: Settings,
      },
      {
        id: 'taxes',
        title: 'Taxes',
        description: 'Configure GSTIN details and default tax slabs',
        icon: Receipt,
      },
      {
        id: 'sms',
        title: 'SMS',
        description: 'Configure automated order SMS alert preferences',
        icon: MessageSquare,
      },
      {
        id: 'inventory',
        title: 'Inventory',
        description: 'Stock tracking, low-stock alerts and out-of-stock rules',
        icon: PackageCheck,
      },
      {
        id: 'checkout',
        title: 'Checkout',
        description: 'Customer form requirements and minimum order rules',
        icon: ShoppingBag,
      },
      {
        id: 'payments',
        title: 'Payments',
        description: 'Manage COD, UPI and online checkout toggles',
        icon: CreditCard,
      },
      {
        id: 'shipping',
        title: 'Shipping',
        description: 'Delivery fee calculation and free-shipping thresholds',
        icon: Truck,
      },
      {
        id: 'developer-api',
        title: 'Developer API',
        description: 'API key preview and webhook endpoint settings',
        icon: FileCode2,
      },
    ],
  },
];

export function createInitialStoreState(
  companyName: string,
  existingDomain?: string
): StoreState {
  const slug =
    companyName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'your-store';

  return {
    domain: (existingDomain?.trim() || `${slug}.kivosell.store`).replace(/\.kivosell\.app$/i, '.kivosell.store'),
    publishedCatalogueIds: [],
    appEnabled: true,
    appName: companyName.trim() || 'KivoSell Store',
    appInstallBanner: true,
    appPushAlerts: true,
    customers: [],
    selectedThemeId: 'kivo-navy',
    accentColor: '#00C6E8',
    headerStyle: 'centered',
    showStoreBanner: true,
    siteMenuItems: [
      { id: 'menu-1', label: 'Home', target: '/', visible: true },
      { id: 'menu-2', label: 'Catalogues', target: '/catalogues', visible: true },
      { id: 'menu-3', label: 'About Us', target: '/about', visible: true },
      { id: 'menu-4', label: 'Contact', target: '/contact', visible: true },
    ],
    heroTitle: companyName.trim() || 'Welcome to Our Digital Store',
    heroSubtitle:
      'Browse our latest product collections and enquire directly on WhatsApp.',
    showFeaturedCatalogues: true,
    showNewArrivals: true,
    showAboutSection: true,
    showWhatsappButton: true,
    productOptions: [
      { id: 'opt-1', name: 'Size', values: ['S', 'M', 'L', 'XL'] },
      { id: 'opt-2', name: 'Color', values: ['Navy', 'Ivory', 'Emerald'] },
    ],
    storeLanguage: 'English',
    cataloguePrivacyMode: 'public',
    requireBuyerApproval: false,
    customFields: [
      { id: 'scf-1', label: 'Material', type: 'Text', required: false },
      { id: 'scf-2', label: 'MOQ', type: 'Number', required: false },
    ],
    showMetalRatesOnStore: false,
    metalRates: [
      { id: 'mr-1', metalName: 'Gold', purity: '24K (999)', pricePerGram: '7850' },
      { id: 'mr-2', metalName: 'Gold', purity: '22K (916)', pricePerGram: '7200' },
      { id: 'mr-3', metalName: 'Silver', purity: '999 Fine', pricePerGram: '94' },
    ],
    productTypes: [
      { id: 'pt-1', name: 'Apparel & Ethnic Wear', active: true },
      { id: 'pt-2', name: 'Jewellery & Accessories', active: true },
      { id: 'pt-3', name: 'Home & Decor', active: true },
    ],
    notifications: [],
    coupons: [],
    facebookPixelId: '',
    pixelViewContent: true,
    pixelAddToCart: true,
    pixelPurchase: true,
    orderIdPrefix: 'ORD-',
    timezone: 'Asia/Kolkata (IST)',
    maintenanceMode: false,
    taxEnabled: false,
    gstin: '',
    taxRate: '18',
    pricesIncludeTax: true,
    smsOrderConfirm: true,
    smsOrderDispatch: false,
    smsSenderId: 'KIVOBZ',
    trackInventory: true,
    lowStockThreshold: '5',
    hideOutOfStock: false,
    requireEmail: false,
    requirePinCode: true,
    allowOrderNotes: true,
    minOrderAmount: '0',
    codEnabled: true,
    upiEnabled: true,
    onlinePayEnabled: false,
    merchantUpiId: '',
    shippingMode: 'free',
    flatShippingRate: '75',
    freeShippingAbove: '999',
    apiKey: 'kivo_live_demo_9f4b8c2a1e7d',
    webhookUrl: '',
    webhookOrdersEnabled: false,
  };
}

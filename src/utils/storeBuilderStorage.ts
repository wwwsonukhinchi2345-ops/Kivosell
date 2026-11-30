import type { CompanyDetailsData } from '../types/settings';
import type {
  Catalogue,
  Product,
  PublicProductPreviewData,
} from '../types/portal';
import type {
  StoreBuilderConfig,
  StoreBuilderPersistedState,
  StoreDomain,
  StoreHomepageSection,
  StoreNavigationItem,
  StorePage,
  StoreTheme,
  StoreThemeId,
} from '../types/storeBuilder';
import { toPublicProductPreview } from './productStorage';

const STORE_BUILDER_KEY_PREFIX = 'kivosell_portal_store_builder_v1';

export interface StoreThemePreset {
  id: StoreThemeId;
  name: string;
  tagline: string;
  badge: string;
  theme: StoreTheme;
  previewSwatches: [string, string, string];
}

export const STORE_THEME_PRESETS: StoreThemePreset[] = [
  {
    id: 'modern-minimal',
    name: 'Modern Minimal',
    tagline: 'Crisp editorial whitespace, hairline borders, and clean sans typography.',
    badge: 'Clean & Airy',
    theme: {
      themeId: 'modern-minimal',
      primaryColor: '#111827',
      secondaryColor: '#0284C7',
      backgroundColor: '#F8FAFC',
      textColor: '#0F172A',
      buttonStyle: 'solid',
      borderRadius: 'rounded',
      fontFamily: 'Plus Jakarta Sans',
      headerStyle: 'classic',
      productCardStyle: 'minimal',
    },
    previewSwatches: ['#F8FAFC', '#111827', '#0284C7'],
  },
  {
    id: 'premium-wholesale',
    name: 'Premium Wholesale',
    tagline: 'Executive B2B storefront with structured pricing, MOQ clarity, and cobalt accents.',
    badge: 'Recommended B2B',
    theme: {
      themeId: 'premium-wholesale',
      primaryColor: '#1261FF',
      secondaryColor: '#00C6E8',
      backgroundColor: '#071022',
      textColor: '#F8FAFC',
      buttonStyle: 'gradient',
      borderRadius: 'soft',
      fontFamily: 'Space Grotesk',
      headerStyle: 'search-focused',
      productCardStyle: 'detailed',
    },
    previewSwatches: ['#071022', '#1261FF', '#00C6E8'],
  },
  {
    id: 'classic-business',
    name: 'Classic Business',
    tagline: 'Dependable trader presentation with warm ivory surface and serif headings.',
    badge: 'Heritage Trade',
    theme: {
      themeId: 'classic-business',
      primaryColor: '#1E3A5F',
      secondaryColor: '#B45309',
      backgroundColor: '#FAF8F5',
      textColor: '#1E293B',
      buttonStyle: 'solid',
      borderRadius: 'sharp',
      fontFamily: 'Georgia Serif',
      headerStyle: 'classic',
      productCardStyle: 'bordered',
    },
    previewSwatches: ['#FAF8F5', '#1E3A5F', '#B45309'],
  },
  {
    id: 'elegant-boutique',
    name: 'Elegant Boutique',
    tagline: 'Refined editorial storefront with warm stone tones and expressive serif display.',
    badge: 'Curated Showroom',
    theme: {
      themeId: 'elegant-boutique',
      primaryColor: '#7C2D12',
      secondaryColor: '#C2410C',
      backgroundColor: '#FFFBF7',
      textColor: '#292524',
      buttonStyle: 'outline',
      borderRadius: 'pill',
      fontFamily: 'Playfair Display',
      headerStyle: 'centered',
      productCardStyle: 'elevated',
    },
    previewSwatches: ['#FFFBF7', '#7C2D12', '#C2410C'],
  },
  {
    id: 'bold-marketplace',
    name: 'Bold Marketplace',
    tagline: 'High-conversion merchandising with prominent search bar and energetic badges.',
    badge: 'High Density',
    theme: {
      themeId: 'bold-marketplace',
      primaryColor: '#2563EB',
      secondaryColor: '#7C3AED',
      backgroundColor: '#FFFFFF',
      textColor: '#0F172A',
      buttonStyle: 'gradient',
      borderRadius: 'soft',
      fontFamily: 'Inter',
      headerStyle: 'search-focused',
      productCardStyle: 'elevated',
    },
    previewSwatches: ['#FFFFFF', '#2563EB', '#7C3AED'],
  },
];

export function getThemePresetById(id: StoreThemeId): StoreThemePreset {
  return (
    STORE_THEME_PRESETS.find((preset) => preset.id === id) ??
    STORE_THEME_PRESETS[1]
  );
}

export function sanitizeStoreSlug(value: string): string {
  const cleaned = value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'my-kivosell-store';
}

export function isValidCustomDomain(value: string): boolean {
  const trimmed = value.trim().toLowerCase();
  if (!trimmed) return false;
  return /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,12}$/.test(
    trimmed
  );
}

export function isValidExternalMenuUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeStoreImageUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('data:image/')) return true;
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function buildDefaultStoreUrl(domain: StoreDomain): string {
  const slug = sanitizeStoreSlug(domain.storeSlug);
  return `https://${slug}.kivosell.store`;
}

export function buildActiveStoreDisplayUrl(domain: StoreDomain): string {
  if (domain.customDomainEnabled && isValidCustomDomain(domain.customDomain)) {
    return `https://${domain.customDomain.trim().toLowerCase()}`;
  }
  return buildDefaultStoreUrl(domain);
}

const MAX_STORE_IMAGE_BYTES = 3 * 1024 * 1024;
const ALLOWED_IMAGE_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
]);

export function readStoreImageFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!ALLOWED_IMAGE_MIMES.has(file.type.toLowerCase())) {
      reject(new Error('Unsupported image format. Please use PNG, JPG, WebP, or GIF.'));
      return;
    }
    if (file.size > MAX_STORE_IMAGE_BYTES) {
      reject(new Error('Image exceeds 3 MB limit. Please pick a smaller file.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read selected image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Could not read selected image file.'));
    reader.readAsDataURL(file);
  });
}

export function createDefaultHomepageSections(
  businessName: string,
  phone: string
): StoreHomepageSection[] {
  return [
    {
      id: 'sec-announcement',
      type: 'announcement-bar',
      label: 'Announcement Bar',
      enabled: true,
      heading: 'Direct Wholesale Dispatch Across India',
      subheading: 'Pan-India GST Billing & Bulk Pricing Available',
      description: 'Order directly via digital catalogue or WhatsApp.',
      badgeText: 'WHOLESALE',
    },
    {
      id: 'sec-header',
      type: 'header',
      label: 'Header',
      enabled: true,
      isRequired: true,
      heading: businessName,
      subheading: 'Verified Digital Storefront',
      description: 'Search products and browse published catalogues.',
    },
    {
      id: 'sec-hero',
      type: 'hero-banner',
      label: 'Hero Banner',
      enabled: true,
      heading: `${businessName} Wholesale Collection`,
      subheading: 'Ready Stock · Factory-Direct Bulk Rates · Fast Dispatch',
      description:
        'Browse our curated wholesale catalogues, verify minimum order quantities, and send instant bulk enquiries directly to our sales desk.',
      ctaLabel: 'Browse Catalogues',
      ctaTarget: 'catalogues',
      badgeText: 'NEW SEASON 2026',
    },
    {
      id: 'sec-featured-catalogues',
      type: 'featured-catalogues',
      label: 'Featured Catalogues',
      enabled: true,
      heading: 'Featured Catalogues',
      subheading: 'Explore organized collections ready for immediate wholesale dispatch.',
      description: 'Only published catalogues appear in your customer storefront.',
      ctaLabel: 'View All Catalogues',
      ctaTarget: 'catalogues',
    },
    {
      id: 'sec-featured-products',
      type: 'featured-products',
      label: 'Featured Products',
      enabled: true,
      heading: 'Featured Products',
      subheading: 'Top moving wholesale SKUs selected by our merchandising team.',
      description: 'Active items across your published collections.',
    },
    {
      id: 'sec-new-arrivals',
      type: 'new-arrivals',
      label: 'New Arrivals',
      enabled: true,
      heading: 'New Arrivals',
      subheading: 'Fresh inventory lots added to stock this week.',
      description: 'Latest additions from active catalogues.',
    },
    {
      id: 'sec-best-sellers',
      type: 'best-sellers',
      label: 'Best Sellers',
      enabled: true,
      heading: 'Best Sellers',
      subheading: 'High-repeat items trusted by retail partners across cities.',
      description: 'Most ordered wholesale items.',
    },
    {
      id: 'sec-promo-banner',
      type: 'promo-banner',
      label: 'Promotional Banner',
      enabled: true,
      heading: 'Bulk Carton Orders Get Priority Dispatch',
      subheading: 'Custom rate slabs available for regular retailers & distributors.',
      description:
        'Share your requirement list on WhatsApp or submit a cart enquiry for an itemized quotation within 2 business hours.',
      ctaLabel: 'Request Bulk Quote',
      ctaTarget: 'contact',
      badgeText: 'TRADE OFFER',
    },
    {
      id: 'sec-business-intro',
      type: 'business-intro',
      label: 'Business Introduction',
      enabled: true,
      heading: `About ${businessName}`,
      subheading: 'Reliable supply partner for retailers, dealers, and institutional buyers.',
      description:
        'We specialize in consistent quality control, transparent wholesale slabs, and dependable multi-city transport logistics.',
    },
    {
      id: 'sec-why-choose-us',
      type: 'why-choose-us',
      label: 'Why Choose Us',
      enabled: true,
      heading: 'Why Retailers Partner With Us',
      subheading: 'Built for repeatable B2B ordering and zero surprises.',
      description: 'Every shipment is inspected and packed for transit safety.',
      highlights: [
        'Verified Quality & Standardized Packaging',
        'Transparent MOQ & Wholesale Slab Pricing',
        'Same-Day Dispatch for Confirmed In-Stock Orders',
        'Direct WhatsApp Support & GST Billing',
      ],
    },
    {
      id: 'sec-contact',
      type: 'contact-section',
      label: 'Contact Section',
      enabled: true,
      heading: 'Connect With Our Sales Desk',
      subheading: 'Need custom assortment or transport quotes?',
      description: `Call or message ${businessName} directly${phone ? ` at ${phone}` : ''} for bulk pricing and transport assistance.`,
      ctaLabel: 'Message on WhatsApp',
      ctaTarget: 'whatsapp',
    },
    {
      id: 'sec-footer',
      type: 'footer',
      label: 'Footer',
      enabled: true,
      isRequired: true,
      heading: businessName,
      subheading: 'Powered by your KivoSell Merchant Storefront',
      description: 'Business contact details, quick links, and store policies.',
    },
  ];
}

export function createDefaultNavigationMenu(): StoreNavigationItem[] {
  return [
    {
      id: 'nav-home',
      label: 'Home',
      linkType: 'internal',
      target: 'home',
      enabled: true,
    },
    {
      id: 'nav-catalogues',
      label: 'All Catalogues',
      linkType: 'internal',
      target: 'catalogues',
      enabled: true,
    },
    {
      id: 'nav-about',
      label: 'About Us',
      linkType: 'page',
      target: 'about-us',
      enabled: true,
    },
    {
      id: 'nav-contact',
      label: 'Contact Us',
      linkType: 'page',
      target: 'contact-us',
      enabled: true,
    },
  ];
}

export function createDefaultStorePages(
  businessName: string,
  phone: string,
  email: string
): StorePage[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'page-about-us',
      title: 'About Us',
      slug: 'about-us',
      content: `${businessName} is a wholesale and trade supplier focused on dependable stock availability, clear product specifications, and responsive buyer support.\n\nUse this editable page to introduce your history, product lines, showroom location, and minimum order policies.`,
      isPublished: true,
      isDefault: true,
      isDraftPlaceholder: false,
      updatedAt: now,
    },
    {
      id: 'page-contact-us',
      title: 'Contact Us',
      slug: 'contact-us',
      content: `Sales & Wholesale Enquiries for ${businessName}\n\nPhone: ${phone || 'Add your contact phone in Store Profile'}\nEmail: ${email || 'Add your business email in Store Profile'}\nBusiness Hours: Monday – Saturday, 10:00 AM to 7:00 PM\n\nReach out via WhatsApp or submit an order enquiry from any published catalogue.`,
      isPublished: true,
      isDefault: true,
      isDraftPlaceholder: false,
      updatedAt: now,
    },
    {
      id: 'page-privacy-policy',
      title: 'Privacy Policy',
      slug: 'privacy-policy',
      content: `[DRAFT SAMPLE TEMPLATE — NOT LEGAL ADVICE]\n\nReplace this sample text with your official business Privacy Policy before publishing.\n\nOutline clearly:\n1. What buyer contact details you collect during order enquiries (name, phone number, delivery address).\n2. How order information is used solely for order fulfilment and customer support.\n3. How customers can contact ${businessName} to update or remove their enquiry records.`,
      isPublished: false,
      isDefault: true,
      isDraftPlaceholder: true,
      updatedAt: now,
    },
    {
      id: 'page-terms',
      title: 'Terms and Conditions',
      slug: 'terms-and-conditions',
      content: `[DRAFT SAMPLE TEMPLATE — NOT LEGAL ADVICE]\n\nReplace this placeholder with ${businessName}'s actual trade terms.\n\nRecommended sections to customize:\n- Minimum Order Quantities (MOQ) and price validity\n- Payment settlement terms and tax invoicing\n- Order confirmation and cancellation cut-off times`,
      isPublished: false,
      isDefault: true,
      isDraftPlaceholder: true,
      updatedAt: now,
    },
    {
      id: 'page-shipping',
      title: 'Shipping Policy',
      slug: 'shipping-policy',
      content: `[DRAFT SAMPLE TEMPLATE]\n\nCustomize your dispatch and transport details for ${businessName}:\n- Standard dispatch turnaround (e.g., 24–48 business hours after confirmation)\n- Supported freight/courier partners and transport bilty sharing\n- Freight charges and transit insurance responsibility`,
      isPublished: false,
      isDefault: true,
      isDraftPlaceholder: true,
      updatedAt: now,
    },
    {
      id: 'page-returns',
      title: 'Return and Refund Policy',
      slug: 'return-and-refund-policy',
      content: `[DRAFT SAMPLE TEMPLATE]\n\nReplace this template with ${businessName}'s official return, replacement, and refund rules:\n- Eligibility window for reporting transit damage or shortage\n- Unboxing proof / inspection requirements\n- Credit note or refund processing timeline`,
      isPublished: false,
      isDefault: true,
      isDraftPlaceholder: true,
      updatedAt: now,
    },
  ];
}

export function createDefaultStoreBuilderConfig(params: {
  businessName: string;
  merchantPhone?: string;
  companyDetails?: Partial<CompanyDetailsData>;
  catalogues: Catalogue[];
  products: Product[];
}): StoreBuilderConfig {
  const resolvedBusinessName =
    params.companyDetails?.companyName?.trim() ||
    params.businessName.trim() ||
    'Sonu Enterprises';
  const resolvedPhone =
    params.companyDetails?.mobileNumber?.trim() ||
    params.merchantPhone?.trim() ||
    '+91 98201 55410';
  const resolvedWhatsapp =
    params.companyDetails?.whatsappBusinessNumber?.trim() || resolvedPhone;
  const resolvedEmail =
    params.companyDetails?.emailAddress?.trim() || 'sales@kivosell.store';
  const resolvedAddress =
    params.companyDetails?.businessAddress?.trim() ||
    'Plot 18, Wholesale Commercial Complex';
  const resolvedDescription =
    params.companyDetails?.aboutYou?.trim() ||
    'Trusted B2B wholesale partner supplying quality houseware, utility goods, and retail assortments across India.';
  const slug = sanitizeStoreSlug(
    params.companyDetails?.domain?.trim() || resolvedBusinessName
  );

  const publishedCatalogues = params.catalogues.filter(
    (c) => c.visibility !== 'draft'
  );
  const publishedCatIds = new Set(publishedCatalogues.map((c) => c.id));
  const publicActiveProducts = params.products.filter(
    (p) =>
      p.status === 'active' && p.catalogueIds.some((cid) => publishedCatIds.has(cid))
  );

  const preset = getThemePresetById('premium-wholesale');

  return {
    profile: {
      storeName: resolvedBusinessName,
      businessName: resolvedBusinessName,
      storeLogoUrl: params.companyDetails?.businessLogoUrl?.trim() || '',
      storeBannerUrl: '',
      businessDescription: resolvedDescription,
      contactPhone: resolvedPhone,
      whatsappNumber: resolvedWhatsapp,
      businessEmail: resolvedEmail,
      businessAddress: resolvedAddress,
      city: 'Mumbai',
      state: 'Maharashtra',
      postalCode: '400001',
      socialLinks: {
        instagram: params.companyDetails?.instagram?.trim() || '',
        facebook: params.companyDetails?.facebookPage?.trim() || '',
        youtube: params.companyDetails?.youtubeChannel?.trim() || '',
        linkedin: '',
        website: params.companyDetails?.websiteUrl?.trim() || '',
      },
    },
    domain: {
      storeSlug: slug,
      customDomain: '',
      customDomainEnabled: false,
      connectionStatus: 'default-active',
    },
    theme: { ...preset.theme },
    homepageSections: createDefaultHomepageSections(
      resolvedBusinessName,
      resolvedPhone
    ),
    catalogueDisplay: {
      layout: 'grid',
      columns: 3,
      showProductCount: true,
      cardStyle: 'clean-card',
      hiddenCatalogueIds: [],
      featuredCatalogueIds: publishedCatalogues.slice(0, 3).map((c) => c.id),
      catalogueOrderIds: params.catalogues.map((c) => c.id),
    },
    productDisplay: {
      layout: 'grid',
      productsPerRow: 3,
      imageRatio: 'square',
      showPrice: true,
      showDescription: true,
      showSku: false,
      cardStyle: 'detailed',
      featuredProductIds: publicActiveProducts.slice(0, 4).map((p) => p.id),
      newArrivalProductIds: publicActiveProducts.slice(0, 4).map((p) => p.id),
      bestSellerProductIds: publicActiveProducts.slice(0, 4).map((p) => p.id),
    },
    navigationMenu: createDefaultNavigationMenu(),
    footer: {
      logoUrl: params.companyDetails?.businessLogoUrl?.trim() || '',
      businessDescription: resolvedDescription,
      contactPhone: resolvedPhone,
      email: resolvedEmail,
      address: `${resolvedAddress}, Mumbai, Maharashtra 400001`,
      socialLinks: {
        instagram: params.companyDetails?.instagram?.trim() || '',
        facebook: params.companyDetails?.facebookPage?.trim() || '',
        youtube: params.companyDetails?.youtubeChannel?.trim() || '',
        linkedin: '',
        website: params.companyDetails?.websiteUrl?.trim() || '',
      },
      quickLinks: [
        { id: 'ql-home', label: 'Home', target: 'home' },
        { id: 'ql-catalogues', label: 'All Catalogues', target: 'catalogues' },
        { id: 'ql-about', label: 'About Us', target: 'about-us' },
        { id: 'ql-contact', label: 'Contact Us', target: 'contact-us' },
      ],
      copyrightText: `© ${new Date().getFullYear()} ${resolvedBusinessName}. All rights reserved.`,
      backgroundColor: '#050B18',
      textColor: '#E2E8F0',
    },
    pages: createDefaultStorePages(
      resolvedBusinessName,
      resolvedPhone,
      resolvedEmail
    ),
    seo: {
      seoTitle: `${resolvedBusinessName} | Wholesale Digital Storefront`,
      metaDescription: `Browse published wholesale catalogues and bulk products from ${resolvedBusinessName}. Send direct order enquiries online.`,
      keywords: `${resolvedBusinessName}, wholesale catalogue, B2B storefront, bulk products`,
      socialSharingImageUrl: '',
      storeSlug: slug,
      allowIndexing: true,
    },
  };
}

export function createInitialStorePersistedState(params: {
  merchantBusinessId: string;
  businessName: string;
  merchantPhone?: string;
  companyDetails?: Partial<CompanyDetailsData>;
  catalogues: Catalogue[];
  products: Product[];
}): StoreBuilderPersistedState {
  const config = createDefaultStoreBuilderConfig(params);
  const nowIso = new Date().toISOString();
  return {
    merchantBusinessId: params.merchantBusinessId,
    publicationStatus: 'unpublished',
    savedConfig: config,
    publishedConfig: null,
    lastSavedAt: nowIso,
    lastPublishedAt: null,
    visitorsBaseline: 1284,
    enquiries: [
      {
        id: 'enq-seed-1',
        customerName: 'Vikram Singh',
        customerPhone: '+91 99104 61882',
        businessName: 'Metro Kitchen Distributors',
        itemsSummary: '3 published catalogue items · Mixed Carton Enquiry',
        totalAmount: 14800,
        notes: 'Requested GST quotation for 50 pieces.',
        createdAt: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
      },
      {
        id: 'enq-seed-2',
        customerName: 'Rajesh Patel',
        customerPhone: '+91 98250 44120',
        businessName: 'Patel Home Needs & Hardware',
        itemsSummary: 'Heavy Duty 20L Plastic Buckets (20 pcs)',
        totalAmount: 9600,
        notes: 'Check dispatch availability to Ahmedabad.',
        createdAt: new Date(Date.now() - 22 * 3600 * 1000).toISOString(),
      },
    ],
    activities: [
      {
        id: 'sact-1',
        title: 'Storefront workspace initialized',
        detail: `Ready to customize ${config.profile.storeName} theme, homepage, and catalogue visibility.`,
        timestamp: 'Just now',
      },
      {
        id: 'sact-2',
        title: 'Store enquiry received from Metro Kitchen Distributors',
        detail: 'Buyer browsed published catalogues and requested bulk quote.',
        timestamp: '3 hrs ago',
      },
    ],
  };
}

function getStorageKeyForMerchant(merchantBusinessId: string): string {
  const safeId = sanitizeStoreSlug(merchantBusinessId || 'default-merchant');
  return `${STORE_BUILDER_KEY_PREFIX}:${safeId}`;
}

export function loadStoreBuilderState(params: {
  merchantBusinessId: string;
  businessName: string;
  merchantPhone?: string;
  companyDetails?: Partial<CompanyDetailsData>;
  catalogues: Catalogue[];
  products: Product[];
}): StoreBuilderPersistedState {
  const fallback = createInitialStorePersistedState(params);
  if (typeof window === 'undefined') return fallback;

  try {
    const key = getStorageKeyForMerchant(params.merchantBusinessId);
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      saveStoreBuilderState(params.merchantBusinessId, fallback);
      return fallback;
    }
    const parsed = JSON.parse(raw) as Partial<StoreBuilderPersistedState>;
    if (!parsed || typeof parsed !== 'object' || !parsed.savedConfig) {
      return fallback;
    }
    const mergedSaved: StoreBuilderConfig = {
      ...fallback.savedConfig,
      ...parsed.savedConfig,
      profile: {
        ...fallback.savedConfig.profile,
        ...(parsed.savedConfig.profile ?? {}),
        socialLinks: {
          ...fallback.savedConfig.profile.socialLinks,
          ...(parsed.savedConfig.profile?.socialLinks ?? {}),
        },
      },
      domain: {
        ...fallback.savedConfig.domain,
        ...(parsed.savedConfig.domain ?? {}),
      },
      theme: {
        ...fallback.savedConfig.theme,
        ...(parsed.savedConfig.theme ?? {}),
      },
      homepageSections:
        Array.isArray(parsed.savedConfig.homepageSections) &&
        parsed.savedConfig.homepageSections.length > 0
          ? parsed.savedConfig.homepageSections
          : fallback.savedConfig.homepageSections,
      catalogueDisplay: {
        ...fallback.savedConfig.catalogueDisplay,
        ...(parsed.savedConfig.catalogueDisplay ?? {}),
      },
      productDisplay: {
        ...fallback.savedConfig.productDisplay,
        ...(parsed.savedConfig.productDisplay ?? {}),
      },
      navigationMenu: Array.isArray(parsed.savedConfig.navigationMenu)
        ? parsed.savedConfig.navigationMenu
        : fallback.savedConfig.navigationMenu,
      footer: {
        ...fallback.savedConfig.footer,
        ...(parsed.savedConfig.footer ?? {}),
        socialLinks: {
          ...fallback.savedConfig.footer.socialLinks,
          ...(parsed.savedConfig.footer?.socialLinks ?? {}),
        },
        quickLinks: Array.isArray(parsed.savedConfig.footer?.quickLinks)
          ? parsed.savedConfig.footer.quickLinks
          : fallback.savedConfig.footer.quickLinks,
      },
      pages:
        Array.isArray(parsed.savedConfig.pages) &&
        parsed.savedConfig.pages.length > 0
          ? parsed.savedConfig.pages
          : fallback.savedConfig.pages,
      seo: {
        ...fallback.savedConfig.seo,
        ...(parsed.savedConfig.seo ?? {}),
      },
    };

    return {
      merchantBusinessId: params.merchantBusinessId,
      publicationStatus:
        parsed.publicationStatus === 'published' ? 'published' : 'unpublished',
      savedConfig: mergedSaved,
      publishedConfig: parsed.publishedConfig ?? null,
      lastSavedAt:
        typeof parsed.lastSavedAt === 'string'
          ? parsed.lastSavedAt
          : fallback.lastSavedAt,
      lastPublishedAt:
        typeof parsed.lastPublishedAt === 'string' ? parsed.lastPublishedAt : null,
      visitorsBaseline:
        typeof parsed.visitorsBaseline === 'number'
          ? parsed.visitorsBaseline
          : fallback.visitorsBaseline,
      enquiries: Array.isArray(parsed.enquiries)
        ? parsed.enquiries
        : fallback.enquiries,
      activities: Array.isArray(parsed.activities)
        ? parsed.activities
        : fallback.activities,
    };
  } catch {
    return fallback;
  }
}

export function saveStoreBuilderState(
  merchantBusinessId: string,
  state: StoreBuilderPersistedState
): void {
  if (typeof window === 'undefined') return;
  try {
    const key = getStorageKeyForMerchant(merchantBusinessId);
    window.localStorage.setItem(key, JSON.stringify(state));
  } catch {
    // Gracefully handle storage quota limitations
  }
}

// ============================================================================
// Public Storefront Visibility & Privacy Projection Helpers
// Strictly filters out draft catalogues, hidden catalogues, draft products,
// and strips ALL privateInfo (supplier, manufacturer, internal cost, notes).
// ============================================================================

export interface PublicStoreProductView extends PublicProductPreviewData {
  sku?: string;
  catalogueIds: string[];
}

export interface PublicStoreCatalogueView {
  id: string;
  name: string;
  description: string;
  coverImage?: string;
  publicSlug?: string;
  category?: string;
  productCount: number;
  isFeatured: boolean;
}

export function getPublicStoreCatalogues(
  catalogues: Catalogue[],
  config: StoreBuilderConfig
): PublicStoreCatalogueView[] {
  const hiddenSet = new Set(config.catalogueDisplay.hiddenCatalogueIds);
  const featuredSet = new Set(config.catalogueDisplay.featuredCatalogueIds);
  const orderMap = new Map<string, number>();
  config.catalogueDisplay.catalogueOrderIds.forEach((id, idx) => {
    orderMap.set(id, idx);
  });

  const published = catalogues.filter((cat) => {
    const isPublished =
      cat.visibility === 'published' ||
      (cat.visibility === undefined && cat.isPublishedToHomepage === true);
    return isPublished && !hiddenSet.has(cat.id);
  });

  published.sort((a, b) => {
    const orderA = orderMap.get(a.id) ?? Number.MAX_SAFE_INTEGER;
    const orderB = orderMap.get(b.id) ?? Number.MAX_SAFE_INTEGER;
    if (orderA !== orderB) return orderA - orderB;
    return a.name.localeCompare(b.name);
  });

  return published.map((cat) => ({
    id: cat.id,
    name: cat.name,
    description: cat.description ?? '',
    coverImage: cat.coverImage,
    publicSlug: cat.publicSlug,
    category: cat.category || cat.categoryHint,
    productCount: cat.productCount,
    isFeatured: featuredSet.has(cat.id),
  }));
}

export function getPublicStoreProducts(
  products: Product[],
  catalogues: Catalogue[],
  config: StoreBuilderConfig
): PublicStoreProductView[] {
  const publicCatalogues = getPublicStoreCatalogues(catalogues, config);
  const publicCatIds = new Set(publicCatalogues.map((c) => c.id));

  return products
    .filter(
      (prod) =>
        prod.status === 'active' &&
        prod.catalogueIds.some((cid) => publicCatIds.has(cid))
    )
    .map((prod) => {
      const publicBase = toPublicProductPreview(prod);
      const visibleCatIds = prod.catalogueIds.filter((cid) =>
        publicCatIds.has(cid)
      );
      return {
        ...publicBase,
        sku: config.productDisplay.showSku && prod.sku ? prod.sku : undefined,
        catalogueIds: visibleCatIds,
      };
    });
}

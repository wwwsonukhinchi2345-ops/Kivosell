export type StoreThemeId =
  | 'modern-minimal'
  | 'premium-wholesale'
  | 'classic-business'
  | 'elegant-boutique'
  | 'bold-marketplace';

export type StoreButtonStyle = 'solid' | 'outline' | 'gradient' | 'soft';
export type StoreBorderRadius = 'sharp' | 'rounded' | 'soft' | 'pill';
export type StoreFontFamily =
  | 'Plus Jakarta Sans'
  | 'Inter'
  | 'Georgia Serif'
  | 'Playfair Display'
  | 'Space Grotesk';
export type StoreHeaderStyle = 'classic' | 'centered' | 'search-focused';
export type StoreProductCardStyle = 'minimal' | 'detailed' | 'bordered' | 'elevated';

export interface StoreSocialLinks {
  instagram: string;
  facebook: string;
  youtube: string;
  linkedin: string;
  website: string;
}

export interface StoreProfile {
  storeName: string;
  businessName: string;
  storeLogoUrl: string;
  storeBannerUrl: string;
  businessDescription: string;
  contactPhone: string;
  whatsappNumber: string;
  businessEmail: string;
  businessAddress: string;
  city: string;
  state: string;
  postalCode: string;
  socialLinks: StoreSocialLinks;
}

export type DomainConnectionStatus =
  | 'default-active'
  | 'pending-verification'
  | 'not-connected';

export interface StoreDomain {
  storeSlug: string;
  customDomain: string;
  customDomainEnabled: boolean;
  connectionStatus: DomainConnectionStatus;
}

export interface StoreTheme {
  themeId: StoreThemeId;
  primaryColor: string;
  secondaryColor: string;
  backgroundColor: string;
  textColor: string;
  buttonStyle: StoreButtonStyle;
  borderRadius: StoreBorderRadius;
  fontFamily: StoreFontFamily;
  headerStyle: StoreHeaderStyle;
  productCardStyle: StoreProductCardStyle;
}

export type StoreHomepageSectionType =
  | 'announcement-bar'
  | 'header'
  | 'hero-banner'
  | 'featured-catalogues'
  | 'featured-products'
  | 'new-arrivals'
  | 'best-sellers'
  | 'promo-banner'
  | 'business-intro'
  | 'why-choose-us'
  | 'contact-section'
  | 'footer'
  | 'custom-highlight';

export interface StoreHomepageSection {
  id: string;
  type: StoreHomepageSectionType;
  label: string;
  enabled: boolean;
  isRequired?: boolean;
  heading: string;
  subheading: string;
  description: string;
  imageUrl?: string;
  ctaLabel?: string;
  ctaTarget?: string;
  badgeText?: string;
  highlights?: string[];
}

export interface StoreCatalogueDisplayConfig {
  layout: 'grid' | 'list';
  columns: 2 | 3 | 4;
  showProductCount: boolean;
  cardStyle: 'overlay' | 'clean-card' | 'compact-row';
  hiddenCatalogueIds: string[];
  featuredCatalogueIds: string[];
  catalogueOrderIds: string[];
}

export interface StoreProductDisplayConfig {
  layout: 'grid' | 'list';
  productsPerRow: 2 | 3 | 4;
  imageRatio: 'square' | 'portrait' | 'landscape';
  showPrice: boolean;
  showDescription: boolean;
  showSku: boolean;
  cardStyle: StoreProductCardStyle;
  featuredProductIds: string[];
  newArrivalProductIds: string[];
  bestSellerProductIds: string[];
}

export type StoreMenuLinkType = 'internal' | 'catalogue' | 'page' | 'external';

export interface StoreNavigationItem {
  id: string;
  label: string;
  linkType: StoreMenuLinkType;
  target: string;
  enabled: boolean;
  openInNewTab?: boolean;
}

export interface StoreFooterQuickLink {
  id: string;
  label: string;
  target: string;
}

export interface StoreFooter {
  logoUrl: string;
  businessDescription: string;
  contactPhone: string;
  email: string;
  address: string;
  socialLinks: StoreSocialLinks;
  quickLinks: StoreFooterQuickLink[];
  copyrightText: string;
  backgroundColor: string;
  textColor: string;
}

export interface StorePage {
  id: string;
  title: string;
  slug: string;
  content: string;
  isPublished: boolean;
  isDefault: boolean;
  isDraftPlaceholder: boolean;
  updatedAt: string;
}

export interface StoreSEO {
  seoTitle: string;
  metaDescription: string;
  keywords: string;
  socialSharingImageUrl: string;
  storeSlug: string;
  allowIndexing: boolean;
}

export type StorePublicationStatus = 'unpublished' | 'published';

export interface StoreEnquiryRecord {
  id: string;
  customerName: string;
  customerPhone: string;
  businessName?: string;
  itemsSummary: string;
  totalAmount: number;
  notes: string;
  createdAt: string;
}

export interface StoreActivityEntry {
  id: string;
  title: string;
  detail: string;
  timestamp: string;
}

export interface StoreBuilderConfig {
  profile: StoreProfile;
  domain: StoreDomain;
  theme: StoreTheme;
  homepageSections: StoreHomepageSection[];
  catalogueDisplay: StoreCatalogueDisplayConfig;
  productDisplay: StoreProductDisplayConfig;
  navigationMenu: StoreNavigationItem[];
  footer: StoreFooter;
  pages: StorePage[];
  seo: StoreSEO;
}

export interface StoreBuilderPersistedState {
  merchantBusinessId: string;
  publicationStatus: StorePublicationStatus;
  savedConfig: StoreBuilderConfig;
  publishedConfig: StoreBuilderConfig | null;
  lastSavedAt: string;
  lastPublishedAt: string | null;
  visitorsBaseline: number;
  enquiries: StoreEnquiryRecord[];
  activities: StoreActivityEntry[];
}

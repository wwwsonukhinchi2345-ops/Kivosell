export type DashboardTabId =
  | 'learn'
  | 'catalogues'
  | 'orders'
  | 'store'
  | 'referral';

export type TimeFilterId = 'today' | 'week' | 'month' | 'all';

export interface CatalogueLabel {
  id: string;
  name: string;
  createdAt: string;
}

export interface CatalogueProduct {
  id: string;
  name: string;
  description?: string;
  price: number;
  currency?: string;
  image?: string;
  imagePath?: string;
  sku?: string;
  inStock?: boolean;
}

export type CatalogueVisibility = 'published' | 'draft';

export interface CatalogueItem {
  id: string;
  businessId?: string;
  name: string;
  description?: string;
  coverImage?: string;
  createdAt?: string;
  lastOpenedDate: string;
  productCount: number;
  visitorCount: number;
  enquiryCount: number;
  category?: string;
  categoryHint?: string;
  publicSlug?: string;
  visibility?: CatalogueVisibility;
  isPublishedToHomepage?: boolean;
  labelIds?: string[];
  products?: CatalogueProduct[];
}

export type ProductSourceType = 'computer' | 'library' | 'camera' | 'gallery';

export type DashboardMenuSectionId =
  | 'settings'
  | 'manage-labels'
  | 'payment-dashboard'
  | 'select-catalogues'
  | 'kivosell-web';

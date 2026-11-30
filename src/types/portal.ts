import type {
  CatalogueItem,
  CatalogueLabel as DashboardCatalogueLabel,
  CatalogueVisibility,
} from './dashboard';

export type PortalMainNavId =
  | 'overview'
  | 'view-store'
  | 'catalogues'
  | 'products'
  | 'orders'
  | 'account-settings'
  | 'sync-global-data'
  | 'help-center'
  | 'help-support';

export type PortalTimeframeId = 'today' | 'week' | 'month' | 'all';

export interface PortalSubNavItem {
  id: string;
  label: string;
  description: string;
  group?: string;
  phaseLabel?: string;
}

export interface PortalMainNavConfig {
  id: PortalMainNavId;
  label: string;
  shortLabel: string;
  placement: 'primary' | 'bottom';
  sectionTitle: string;
  sectionSubtitle: string;
  subItems: PortalSubNavItem[];
}

export interface PortalChartPoint {
  label: string;
  sales: number;
  orders: number;
  visitors: number;
}

export interface PortalPerformanceMetric {
  id: string;
  label: string;
  value: string;
  change: string;
  progressPercent: number;
  note: string;
}

export interface PortalOrderRow {
  id: string;
  customerName: string;
  businessName: string;
  phone: string;
  itemSummary: string;
  quantity: number;
  totalAmount: number;
  status: 'Confirmed' | 'Accepted' | 'Completed' | 'Unconfirmed' | 'Rejected';
  dateLabel: string;
}

export interface PortalActivityEntry {
  id: string;
  title: string;
  detail: string;
  timestamp: string;
  category: 'catalogue' | 'order' | 'store' | 'product';
}

export interface PortalUpdateNotification {
  id: string;
  title: string;
  summary: string;
  publishedAt: string;
  isRead: boolean;
}

export interface PortalOverviewDataset {
  totalCatalogues: number;
  totalProducts: number;
  storeVisitors: number;
  totalOrders: number;
  activeOrders: number;
  totalSales: number;
  deltas: {
    catalogues: string;
    products: string;
    visitors: string;
    orders: string;
    activeOrders: string;
    sales: string;
  };
  chartSeries: PortalChartPoint[];
  performance: PortalPerformanceMetric[];
}

export type Catalogue = CatalogueItem;
export type CatalogueLabel = DashboardCatalogueLabel;
export type { CatalogueVisibility };

export interface CatalogueSelection {
  selectedIds: string[];
  isSelectionMode: boolean;
}

// ============================================================================
// Phase 3: Product Management Types (Private vs Public Boundaries Enforced)
// ============================================================================

export type ProductStatus = 'active' | 'draft';

export type ProductDiscountType = 'none' | 'percentage' | 'flat' | 'offer';

export interface ProductDiscount {
  type: ProductDiscountType;
  value: number;
  offerValueType?: 'percentage' | 'flat';
  offerLabel?: string;
}

export type ProductStockAvailabilityStatus =
  | 'in-stock'
  | 'low-stock'
  | 'out-of-stock'
  | 'discontinued';

export interface ProductSubcategory {
  id: string;
  name: string;
  createdAt: string;
}

export interface ProductImage {
  id: string;
  url: string;
  fileName?: string;
  storagePath?: string;
  file?: File;
  isPrimary: boolean;
  order: number;
  sizeBytes?: number;
}

export interface ProductVariant {
  id: string;
  name: string;
  sku: string;
  additionalPrice: number;
  stockQuantity: number;
  isAvailable: boolean;
}

export interface ProductCatalogueAssignment {
  catalogueId: string;
  assignedAt: string;
}

export interface ProductPrivateInformation {
  manufacturerName: string;
  brandName: string;
  supplierName: string;
  internalPurchaseCost: number | null;
  internalNotes: string;
}

export interface ProductSpecification {
  key: string;
  value: string;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  basePrice?: number;
  discount?: ProductDiscount;
  sellingPrice: number;
  currency?: string;
  mrp: number | null;
  sku: string;
  unit: string;
  weight?: string;
  subcategories?: string[];
  stockQuantity: number;
  availableStock?: number;
  lowStockAlert?: number;
  minimumOrderQuantity: number;
  maximumOrderQuantity?: number | null;
  stockAvailabilityStatus?: ProductStockAvailabilityStatus;
  status: ProductStatus;
  images: ProductImage[];
  catalogueIds: string[];
  catalogueAssignments: ProductCatalogueAssignment[];
  variants: ProductVariant[];
  specifications: ProductSpecification[];
  privateInfo: ProductPrivateInformation;
  createdAt: string;
  updatedAt: string;
}

export interface PublicProductPreviewData {
  id: string;
  name: string;
  description: string;
  basePrice?: number;
  discount?: ProductDiscount;
  sellingPrice: number;
  mrp: number | null;
  unit: string;
  weight?: string;
  subcategories?: string[];
  minimumOrderQuantity: number;
  maximumOrderQuantity?: number | null;
  stockAvailabilityStatus?: ProductStockAvailabilityStatus;
  images: ProductImage[];
  variants: ProductVariant[];
  specifications: ProductSpecification[];
}

// ============================================================================
// Phase 4: Order Management Types (Snapshot Items & Supabase-Ready Schema)
// ============================================================================

export type OrderStatus =
  | 'Unconfirmed'
  | 'Confirmed'
  | 'Accepted'
  | 'Completed'
  | 'Rejected';

export type PaymentStatus =
  | 'Pending'
  | 'Paid'
  | 'Partially Paid'
  | 'Failed'
  | 'Refunded';

export type PaymentMethod =
  | 'Cash'
  | 'UPI'
  | 'Bank Transfer'
  | 'Online Payment'
  | 'Other';

export type OrderSource =
  | 'Public Storefront'
  | 'WhatsApp Enquiry'
  | 'Manual Portal Order';

export interface OrderAddress {
  line1: string;
  city: string;
  state: string;
  postalCode: string;
}

export interface OrderCustomer {
  id: string;
  name: string;
  phone: string;
  email?: string;
  businessName?: string;
  address: OrderAddress;
}

export interface OrderItem {
  id: string;
  productId?: string;
  name: string;
  image?: string;
  sku?: string;
  variantName?: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface OrderTimelineEvent {
  id: string;
  previousStatus?: OrderStatus | null;
  newStatus: string;
  description: string;
  timestamp: string;
  type: 'created' | 'status' | 'payment' | 'note';
}

export interface Order {
  id: string;
  orderNumber: string;
  orderDate: string;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  orderSource: OrderSource;
  customer: OrderCustomer;
  items: OrderItem[];
  totalQuantity: number;
  subtotal: number;
  discount: number;
  tax: number;
  shippingCost: number;
  grandTotal: number;
  customerNotes: string;
  merchantNotes: string;
  rejectionReason?: string;
  timeline: OrderTimelineEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface PortalPersistedState {
  activeMainNav: PortalMainNavId;
  activeSubNavByMain: Record<PortalMainNavId, string>;
  timeframe: PortalTimeframeId;
  isMainSidebarCollapsed: boolean;
  readNotificationIds: string[];
}

export type {
  DomainConnectionStatus,
  StoreActivityEntry,
  StoreBorderRadius,
  StoreBuilderConfig,
  StoreBuilderPersistedState,
  StoreButtonStyle,
  StoreCatalogueDisplayConfig,
  StoreDomain,
  StoreEnquiryRecord,
  StoreFontFamily,
  StoreFooter,
  StoreFooterQuickLink,
  StoreHeaderStyle,
  StoreHomepageSection,
  StoreHomepageSectionType,
  StoreMenuLinkType,
  StoreNavigationItem,
  StorePage,
  StoreProductCardStyle,
  StoreProductDisplayConfig,
  StoreProfile,
  StorePublicationStatus,
  StoreSEO,
  StoreSocialLinks,
  StoreTheme,
  StoreThemeId,
} from './storeBuilder';

export type {
  AccountSettingsState,
  CataloguePreferencesSettings,
  CheckoutSettings,
  CouponDefinition,
  CustomFieldDefinition,
  CustomFieldInputType,
  CustomerGroupDefinition,
  DeveloperApiSettings,
  GeneralSettings,
  InventorySettings,
  LanguageCode,
  LanguageSettings,
  MarketingTrackingSettings,
  MetalRateRecord,
  OutOfStockHandling,
  PaymentGatewayConfig,
  PaymentGatewayId,
  PlanTierId,
  PrivacySettings,
  ProductOptionPreset,
  ProductSortOrder,
  ProductTypeDefinition,
  ShippingCostSettings,
  SubscriptionPlanSettings,
  SupportFeedbackEntry,
  TaxSettings,
  TeamMemberRecord,
  TeamMemberRole,
  WebhookConfig,
  WebhookEventType,
} from './accountSettings';

export type {
  GlobalImportFieldSelection,
  GlobalProductAttribute,
  GlobalProductCategory,
  GlobalProductImageKey,
  GlobalProductImportRecord,
  GlobalProductImportStoreState,
  GlobalProductItem,
  GlobalProductSpecification,
} from './globalProduct';


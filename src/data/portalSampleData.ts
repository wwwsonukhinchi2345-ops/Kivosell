import type {
  PortalActivityEntry,
  PortalMainNavConfig,
  PortalMainNavId,
  PortalOrderRow,
  PortalOverviewDataset,
  PortalPersistedState,
  PortalTimeframeId,
  PortalUpdateNotification,
} from '../types/portal';

const PORTAL_STORAGE_KEY = 'kivosell_web_portal_state_v1';

export const PORTAL_NAVIGATION: PortalMainNavConfig[] = [
  {
    id: 'overview',
    label: 'Overview',
    shortLabel: 'Overview',
    placement: 'primary',
    sectionTitle: 'Merchant Overview',
    sectionSubtitle:
      'Real-time business snapshot across catalogues, storefront traffic, and wholesale orders.',
    subItems: [
      {
        id: 'overview-summary',
        label: 'Business Overview',
        description: 'Key metrics, sales trend, recent orders, and store activity.',
        phaseLabel: 'Phase 1',
      },
      {
        id: 'overview-sales',
        label: 'Sales Analytics',
        description: 'Revenue trajectory, order velocity, and average order value.',
        phaseLabel: 'Phase 1',
      },
      {
        id: 'overview-performance',
        label: 'Store Performance',
        description: 'Visitor conversion rate, enquiry response, and repeat buyers.',
        phaseLabel: 'Phase 1',
      },
      {
        id: 'overview-activity',
        label: 'Recent Activity',
        description: 'Chronological workspace events, catalogue shares, and order logs.',
        phaseLabel: 'Phase 1',
      },
    ],
  },
  {
    id: 'view-store',
    label: 'Store Management',
    shortLabel: 'Store',
    placement: 'primary',
    sectionTitle: 'Store Management',
    sectionSubtitle:
      'Customize, configure, and preview your separate customer-facing online storefront.',
    subItems: [
      {
        id: 'store-overview',
        label: 'Store Overview',
        description:
          'Store URL, live status, store metrics, quick actions, and storefront performance.',
        group: 'Overview',
        phaseLabel: 'Phase 5',
      },
      {
        id: 'store-profile',
        label: 'Store Profile',
        description:
          'Manage public store name, business logo, banner, contacts, and social links.',
        group: 'Identity & Domain',
        phaseLabel: 'Phase 5',
      },
      {
        id: 'store-domain',
        label: 'Store Domain & URL',
        description:
          'Configure default KivoSell store URL slug and frontend custom domain preview.',
        group: 'Identity & Domain',
        phaseLabel: 'Phase 5',
      },
      {
        id: 'store-design',
        label: 'Store Design',
        description:
          'Select themes and customize colors, typography, button styles, and card layout.',
        group: 'Design & Layout',
        phaseLabel: 'Phase 5',
      },
      {
        id: 'store-homepage',
        label: 'Homepage Builder',
        description:
          'Enable, edit, and reorder homepage sections with live visual customization.',
        group: 'Design & Layout',
        phaseLabel: 'Phase 5',
      },
      {
        id: 'store-catalogues',
        label: 'Catalogue Display',
        description:
          'Control published catalogues, ordering, featured collections, and card layout.',
        group: 'Merchandising',
        phaseLabel: 'Phase 5',
      },
      {
        id: 'store-products',
        label: 'Product Display',
        description:
          'Configure product grid density, price/SKU visibility, and curated showcases.',
        group: 'Merchandising',
        phaseLabel: 'Phase 5',
      },
      {
        id: 'store-menu',
        label: 'Navigation Menu',
        description:
          'Build top navigation menu links to pages, catalogues, and external URLs.',
        group: 'Navigation & Pages',
        phaseLabel: 'Phase 5',
      },
      {
        id: 'store-footer',
        label: 'Footer Customization',
        description:
          'Customize footer branding, contact details, quick links, and footer colors.',
        group: 'Navigation & Pages',
        phaseLabel: 'Phase 5',
      },
      {
        id: 'store-pages',
        label: 'Store Pages',
        description:
          'Edit About Us, Contact, legal policy templates, and custom storefront pages.',
        group: 'Navigation & Pages',
        phaseLabel: 'Phase 5',
      },
      {
        id: 'store-seo',
        label: 'SEO Settings',
        description:
          'Set SEO title, meta description, keywords, social image, and search preview.',
        group: 'Growth & Preview',
        phaseLabel: 'Phase 5',
      },
      {
        id: 'store-enquiries',
        label: 'Customer Enquiries',
        description: 'View real customer enquiries submitted from your published storefront.',
        group: 'Overview',
        phaseLabel: 'Phase 5',
      },
      {
        id: 'store-preview',
        label: 'Store Preview',
        description:
          'Interactive Desktop/Tablet/Mobile preview and full customer-facing Public Store.',
        group: 'Growth & Preview',
        phaseLabel: 'Phase 5',
      },
    ],
  },
  {
    id: 'catalogues',
    label: 'Catalogues',
    shortLabel: 'Catalogues',
    placement: 'primary',
    sectionTitle: 'Catalogue & Product Workspace',
    sectionSubtitle:
      'Organize wholesale catalogues, product variants, stock, private supplier notes, and bulk sharing.',
    subItems: [
      {
        id: 'cat-all',
        label: 'All Catalogues',
        description: 'Create, edit, publish, and manage visibility across your catalogues.',
        phaseLabel: 'Phase 2',
      },
      {
        id: 'cat-products',
        label: 'Products Directory',
        description: 'Manage product pricing, MRP, SKU, variants, stock, and private supplier info.',
        phaseLabel: 'Phase 3',
      },
      {
        id: 'cat-labels',
        label: 'Catalogue Labels',
        description: 'Create and assign labels to segment B2B buyers and collections.',
        phaseLabel: 'Phase 2',
      },
      {
        id: 'cat-bulk-share',
        label: 'Select & Bulk Share',
        description: 'Select multiple catalogues across categories and share links via WhatsApp.',
        phaseLabel: 'Phase 2',
      },
      {
        id: 'cat-visibility',
        label: 'Visibility Settings',
        description: 'Control price visibility, customer access rules, and homepage publishing.',
        phaseLabel: 'Phase 2',
      },
    ],
  },
  {
    id: 'products',
    label: 'Products',
    shortLabel: 'Products',
    placement: 'primary',
    sectionTitle: 'Product Management',
    sectionSubtitle:
      'Add wholesale products, multiple images, variants, stock, and private supplier records.',
    subItems: [
      {
        id: 'prod-all',
        label: 'All Products',
        description: 'Browse, search, and manage every product across your catalogues.',
        phaseLabel: 'Phase 3',
      },
      {
        id: 'prod-active',
        label: 'Active Products',
        description: 'Published items available for buyer discovery and orders.',
        phaseLabel: 'Phase 3',
      },
      {
        id: 'prod-draft',
        label: 'Draft Products',
        description: 'Unpublished items staged inside your merchant workspace.',
        phaseLabel: 'Phase 3',
      },
      {
        id: 'prod-out-of-stock',
        label: 'Out of Stock',
        description: 'Items with zero inventory requiring restock updates.',
        phaseLabel: 'Phase 3',
      },
      {
        id: 'prod-in-stock',
        label: 'In Stock',
        description: 'Available inventory ready for wholesale fulfilment.',
        phaseLabel: 'Phase 3',
      },
    ],
  },
  {
    id: 'orders',
    label: 'Orders',
    shortLabel: 'Orders',
    placement: 'primary',
    sectionTitle: 'Orders Management',
    sectionSubtitle:
      'Track incoming enquiries and wholesale orders across every confirmation stage.',
    subItems: [
      {
        id: 'orders-all',
        label: 'All Orders',
        description: 'Unified order queue with search, customer details, and quick status updates.',
        phaseLabel: 'Phase 4',
      },
      {
        id: 'orders-confirmed',
        label: 'Confirmed',
        description: 'Orders verified with buyers and scheduled for packing or dispatch.',
        phaseLabel: 'Phase 4',
      },
      {
        id: 'orders-accepted',
        label: 'Accepted',
        description: 'Approved wholesale orders awaiting payment or dispatch confirmation.',
        phaseLabel: 'Phase 4',
      },
      {
        id: 'orders-completed',
        label: 'Completed',
        description: 'Delivered and settled merchant orders with archived invoices.',
        phaseLabel: 'Phase 4',
      },
      {
        id: 'orders-unconfirmed',
        label: 'Unconfirmed',
        description: 'New incoming customer enquiries waiting for merchant review.',
        phaseLabel: 'Phase 4',
      },
      {
        id: 'orders-rejected',
        label: 'Rejected',
        description: 'Declined or cancelled orders kept for merchant audit history.',
        phaseLabel: 'Phase 4',
      },
    ],
  },
  {
    id: 'account-settings',
    label: 'Account Settings',
    shortLabel: 'Settings',
    placement: 'primary',
    sectionTitle: 'Account Settings',
    sectionSubtitle:
      'Manage company profile, team access, payments, shipping, tax, storefront configuration, operations, and developer tools.',
    subItems: [
      // A. BUSINESS PROFILE
      { id: 'set-business-profile', label: 'Company Details', group: 'Business Profile', description: 'Edit business name, logo, contacts, address, GSTIN, and category.', phaseLabel: 'Phase 6' },
      { id: 'set-team-access', label: 'Team Account Access', group: 'Business Profile', description: 'Manage Owner, Admin, Manager, and Staff member permissions.', phaseLabel: 'Phase 6' },
      { id: 'set-domain', label: 'Domain Settings', group: 'Business Profile', description: 'Configure store slug, custom domain preview, and DNS setup guide.', phaseLabel: 'Phase 6' },
      // B. PAYMENTS AND SHIPPING
      { id: 'set-payment-gateway', label: 'Payment Gateway Settings', group: 'Payments and Shipping', description: 'Demo gateway configuration for Razorpay, Cashfree, PhonePe, and PayU.', phaseLabel: 'Phase 6' },
      { id: 'set-shipping-cost', label: 'Shipping Cost Settings', group: 'Payments and Shipping', description: 'Configure free, flat-rate, weight-based, order-value, and local delivery fees.', phaseLabel: 'Phase 6' },
      { id: 'set-taxes', label: 'Tax Settings', group: 'Payments and Shipping', description: 'Configure GST registration, CGST/SGST/IGST demo rates, and tax pricing mode.', phaseLabel: 'Phase 6' },
      // C. CONTENT AND LAYOUT
      { id: 'set-custom-themes', label: 'Custom Themes', group: 'Content and Layout', description: 'Customize storefront theme presets, colors, fonts, and button styles.', phaseLabel: 'Phase 6' },
      { id: 'set-product-grid-tile', label: 'Product Grid Tile', group: 'Content and Layout', description: 'Configure product grid card layout, columns, image ratio, and visible fields.', phaseLabel: 'Phase 6' },
      { id: 'set-product-list-tile', label: 'Product List Tile', group: 'Content and Layout', description: 'Configure compact wholesale list rows, SKU badges, and descriptions.', phaseLabel: 'Phase 6' },
      { id: 'set-catalogue-grid-tile', label: 'Catalogue Grid Tile', group: 'Content and Layout', description: 'Adjust catalogue cover card style, column count, and product counters.', phaseLabel: 'Phase 6' },
      { id: 'set-pages', label: 'Pages', group: 'Content and Layout', description: 'Manage About Us, Contact, policy drafts, and custom storefront pages.', phaseLabel: 'Phase 6' },
      { id: 'set-custom-fields', label: 'Custom Fields', group: 'Content and Layout', description: 'Create custom specification or checkout fields for your business.', phaseLabel: 'Phase 6' },
      { id: 'set-product-options', label: 'Product Options', group: 'Content and Layout', description: 'Manage Size, Colour, Material, Capacity, Weight, and Phase 3 variant presets.', phaseLabel: 'Phase 6' },
      { id: 'set-product-type', label: 'Product Type Settings', group: 'Content and Layout', description: 'Configure supported product types across wholesale and custom lots.', phaseLabel: 'Phase 6' },
      { id: 'set-menu-builder', label: 'Menu Builder', group: 'Content and Layout', description: 'Organize top storefront navigation links, catalogues, and external URLs.', phaseLabel: 'Phase 6' },
      // D. STORE SETTINGS
      { id: 'set-general', label: 'General Settings', group: 'Store Settings', description: 'Timezone, date format, currency display, store availability, and maintenance mode.', phaseLabel: 'Phase 6' },
      { id: 'set-catalogue-settings', label: 'Catalogue Settings', group: 'Store Settings', description: 'Default catalogue layout, products per page, sorting, and visibility defaults.', phaseLabel: 'Phase 6' },
      { id: 'set-language', label: 'Language Settings', group: 'Store Settings', description: 'Select preferred interface language with live sample preview.', phaseLabel: 'Phase 6' },
      { id: 'set-checkout', label: 'Checkout Settings', group: 'Store Settings', description: 'Required buyer fields, guest checkout, minimum order value, and checkout preview.', phaseLabel: 'Phase 6' },
      { id: 'set-privacy', label: 'Privacy Settings', group: 'Store Settings', description: 'Store visibility, catalogue defaults, data export, and account deletion demo.', phaseLabel: 'Phase 6' },
      // E. BUSINESS OPERATIONS
      { id: 'set-inventory', label: 'Inventory Settings', group: 'Business Operations', description: 'Stock tracking, low stock thresholds, out-of-stock rules, and SKU preferences.', phaseLabel: 'Phase 6' },
      { id: 'set-customer-groups', label: 'Customer Groups', group: 'Business Operations', description: 'Segment B2B customers into wholesale tiers and assign demo accounts.', phaseLabel: 'Phase 6' },
      { id: 'set-coupons', label: 'Coupons', group: 'Business Operations', description: 'Create percentage or flat discount codes with minimum spend and expiry.', phaseLabel: 'Phase 6' },
      { id: 'set-reports', label: 'Reports', group: 'Business Operations', description: 'Inspect sales, order, product, catalogue, and customer activity analytics.', phaseLabel: 'Phase 6' },
      // F. MARKETING AND ANALYTICS
      { id: 'set-fb-pixel', label: 'Facebook Pixel', group: 'Marketing and Analytics', description: 'Configure Meta Pixel tracking ID and storefront conversion toggle.', phaseLabel: 'Phase 6' },
      { id: 'set-ga', label: 'Google Analytics', group: 'Marketing and Analytics', description: 'Configure Google Analytics measurement ID for storefront reporting.', phaseLabel: 'Phase 6' },
      { id: 'set-gsc', label: 'Google Search Console', group: 'Marketing and Analytics', description: 'Save search console verification tag ID for storefront ownership preview.', phaseLabel: 'Phase 6' },
      { id: 'set-webhooks', label: 'Webhooks', group: 'Marketing and Analytics', description: 'Configure demo webhook endpoints for order, product, and catalogue events.', phaseLabel: 'Phase 6' },
      // G. ADVANCED
      { id: 'set-developer-api', label: 'Developer API', group: 'Advanced', description: 'Explore API documentation UI, demo placeholder keys, and scopes.', phaseLabel: 'Phase 6' },
      { id: 'set-metal-rates', label: 'Metal Rates', group: 'Advanced', description: 'Maintain sample Gold, Silver, and Platinum reference rates.', phaseLabel: 'Phase 6' },
      { id: 'set-plans-billing', label: 'Plans and Billing', group: 'Advanced', description: 'Compare Free, Starter, Business, and Enterprise demo plan limits.', phaseLabel: 'Phase 6' },
      // H. SUPPORT AND MORE
      { id: 'set-demo', label: 'Product Demo', group: 'Support and More', description: 'Interactive walkthrough checklist across KivoSell Merchant Web Portal.', phaseLabel: 'Phase 6' },
      { id: 'set-refer', label: 'Refer a Friend', group: 'Support and More', description: 'Share your merchant referral code and explore partner rewards.', phaseLabel: 'Phase 6' },
      { id: 'set-knowledge-center', label: 'Knowledge Center', group: 'Support and More', description: 'Searchable guides on catalogues, variants, orders, and storefront design.', phaseLabel: 'Phase 6' },
      { id: 'set-help-support', label: 'Help and Support', group: 'Support and More', description: 'Submit support questions and reach merchant concierge channels.', phaseLabel: 'Phase 6' },
      { id: 'set-about', label: 'About KivoSell', group: 'Support and More', description: 'Platform overview, architecture highlights, and merchant mission.', phaseLabel: 'Phase 6' },
      { id: 'set-feedback', label: 'Suggestions and Feedback', group: 'Support and More', description: 'Share feature requests and workspace feedback with KivoSell.', phaseLabel: 'Phase 6' },
    ],
  },
  {
    id: 'sync-global-data',
    label: 'Global Product Data',
    shortLabel: 'Global Data',
    placement: 'primary',
    sectionTitle: 'Global Product Data',
    sectionSubtitle:
      'Browse standardized demo wholesale product templates across categories and import items into your own KivoSell catalogues.',
    subItems: [
      {
        id: 'sync-dashboard',
        label: 'Overview Dashboard',
        description: 'View demo global product stats, categories, and recent imports.',
        phaseLabel: 'Phase 7',
      },
      {
        id: 'sync-browse',
        label: 'Browse Global Products',
        description: 'Search, filter, inspect details, and import single or multiple products.',
        phaseLabel: 'Phase 7',
      },
      {
        id: 'sync-categories',
        label: 'Product Categories',
        description: 'Explore Plastic Products, Buckets, Mugs, Bottles, Kitchen, Storage, Household, and Crockery.',
        phaseLabel: 'Phase 7',
      },
      {
        id: 'sync-imported',
        label: 'Imported Products',
        description: 'Track imported products, destination catalogues, status, and open in My Products.',
        phaseLabel: 'Phase 7',
      },
    ],
  },
  {
    id: 'help-center',
    label: 'Help Center',
    shortLabel: 'Help Center',
    placement: 'bottom',
    sectionTitle: 'Merchant Help Center',
    sectionSubtitle:
      'Step-by-step playbooks for building wholesale catalogues, configuring pricing, and sharing via WhatsApp.',
    subItems: [
      {
        id: 'help-getting-started',
        label: 'Getting Started',
        description: 'Launch your business profile, publish catalogues, and share store links.',
        phaseLabel: 'Guide',
      },
      {
        id: 'help-catalogue-tips',
        label: 'Catalogue Playbook',
        description: 'Organizing categories like Buckets across multiple manufacturers cleanly.',
        phaseLabel: 'Guide',
      },
      {
        id: 'help-order-workflow',
        label: 'Order Workflow',
        description: 'Managing Unconfirmed, Confirmed, Accepted, and Completed orders.',
        phaseLabel: 'Guide',
      },
    ],
  },
  {
    id: 'help-support',
    label: 'Help & Support',
    shortLabel: 'Support',
    placement: 'bottom',
    sectionTitle: 'Merchant Help & Support',
    sectionSubtitle:
      'Dedicated onboarding assistance and troubleshooting channels for KivoSell merchants.',
    subItems: [
      {
        id: 'support-concierge',
        label: 'Merchant Concierge',
        description: 'Connect with a KivoSell specialist for catalogue migration help.',
        phaseLabel: 'Support',
      },
      {
        id: 'support-tickets',
        label: 'Support Requests',
        description: 'Track open account, billing, or storefront setup questions.',
        phaseLabel: 'Support',
      },
    ],
  },
];

export const PORTAL_TIMEFRAME_OPTIONS: Array<{
  id: PortalTimeframeId;
  label: string;
}> = [
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'This Week' },
  { id: 'month', label: 'This Month' },
  { id: 'all', label: 'All Time' },
];

export const PORTAL_OVERVIEW_DATA: Record<
  PortalTimeframeId,
  PortalOverviewDataset
> = {
  today: {
    totalCatalogues: 14,
    totalProducts: 248,
    storeVisitors: 384,
    totalOrders: 19,
    activeOrders: 7,
    totalSales: 48650,
    deltas: {
      catalogues: '2 updated today',
      products: '+12 added this week',
      visitors: '+18.4% vs yesterday',
      orders: '+4 since morning',
      activeOrders: '3 awaiting dispatch',
      sales: '+14.2% vs yesterday',
    },
    chartSeries: [
      { label: '09 AM', sales: 4200, orders: 2, visitors: 38 },
      { label: '11 AM', sales: 7850, orders: 3, visitors: 64 },
      { label: '01 PM', sales: 11400, orders: 4, visitors: 81 },
      { label: '03 PM', sales: 6900, orders: 3, visitors: 59 },
      { label: '05 PM', sales: 10800, orders: 4, visitors: 88 },
      { label: '07 PM', sales: 7500, orders: 3, visitors: 54 },
    ],
    performance: [
      {
        id: 'conversion',
        label: 'Visitor-to-Order Conversion',
        value: '4.9%',
        change: '+0.8% today',
        progressPercent: 74,
        note: 'Strong buyer intent on Bucket & Kitchen collections',
      },
      {
        id: 'aov',
        label: 'Average Wholesale Order Value',
        value: 'INR 2,560',
        change: '+6.1% vs avg',
        progressPercent: 68,
        note: 'Driven by multi-case plasticware orders',
      },
      {
        id: 'response',
        label: 'Enquiry Confirmation Speed',
        value: '18 mins',
        change: 'Within 30m target',
        progressPercent: 86,
        note: '7 active orders currently being processed',
      },
      {
        id: 'repeat',
        label: 'Repeat Retail Buyers',
        value: '64%',
        change: '12 returning shops',
        progressPercent: 64,
        note: 'Labelled buyers account for highest repeat share',
      },
    ],
  },
  week: {
    totalCatalogues: 14,
    totalProducts: 248,
    storeVisitors: 2490,
    totalOrders: 112,
    activeOrders: 18,
    totalSales: 294800,
    deltas: {
      catalogues: '5 shared this week',
      products: '+26 added in 7 days',
      visitors: '+22.1% vs last week',
      orders: '+19 orders vs last week',
      activeOrders: '11 confirmed · 7 accepted',
      sales: '+19.8% vs last week',
    },
    chartSeries: [
      { label: 'Mon', sales: 32400, orders: 13, visitors: 290 },
      { label: 'Tue', sales: 41200, orders: 16, visitors: 345 },
      { label: 'Wed', sales: 38900, orders: 15, visitors: 328 },
      { label: 'Thu', sales: 49600, orders: 19, visitors: 412 },
      { label: 'Fri', sales: 56100, orders: 21, visitors: 468 },
      { label: 'Sat', sales: 47800, orders: 17, visitors: 394 },
      { label: 'Sun', sales: 28800, orders: 11, visitors: 253 },
    ],
    performance: [
      {
        id: 'conversion',
        label: 'Visitor-to-Order Conversion',
        value: '4.5%',
        change: '+0.6% this week',
        progressPercent: 70,
        note: '112 wholesale enquiries converted into orders',
      },
      {
        id: 'aov',
        label: 'Average Wholesale Order Value',
        value: 'INR 2,632',
        change: '+4.4% vs last week',
        progressPercent: 72,
        note: 'Bulk sharing links lifted multi-SKU orders',
      },
      {
        id: 'response',
        label: 'Fulfilment On-Time Rate',
        value: '94.2%',
        change: '+2.0% improvement',
        progressPercent: 94,
        note: 'Most orders dispatched within 24 hours',
      },
      {
        id: 'repeat',
        label: 'Repeat Retail Buyers',
        value: '68%',
        change: '76 repeat accounts',
        progressPercent: 68,
        note: 'Strong retention from North & West distributors',
      },
    ],
  },
  month: {
    totalCatalogues: 14,
    totalProducts: 248,
    storeVisitors: 10640,
    totalOrders: 468,
    activeOrders: 29,
    totalSales: 1284500,
    deltas: {
      catalogues: '11 published to storefront',
      products: '+64 new SKUs this month',
      visitors: '+27.5% vs prior 30d',
      orders: '+84 orders vs last month',
      activeOrders: '29 in active pipeline',
      sales: '+24.6% MoM growth',
    },
    chartSeries: [
      { label: 'Week 1', sales: 268000, orders: 98, visitors: 2290 },
      { label: 'Week 2', sales: 312500, orders: 114, visitors: 2610 },
      { label: 'Week 3', sales: 341000, orders: 126, visitors: 2840 },
      { label: 'Week 4', sales: 363000, orders: 130, visitors: 2900 },
    ],
    performance: [
      {
        id: 'conversion',
        label: 'Visitor-to-Order Conversion',
        value: '4.4%',
        change: '+0.5% MoM',
        progressPercent: 69,
        note: 'Steady conversion across 10,640 storefront visits',
      },
      {
        id: 'aov',
        label: 'Average Wholesale Order Value',
        value: 'INR 2,745',
        change: '+8.2% MoM',
        progressPercent: 76,
        note: 'Higher carton quantities on seasonal stock',
      },
      {
        id: 'response',
        label: 'Fulfilment On-Time Rate',
        value: '95.8%',
        change: '439 orders completed',
        progressPercent: 96,
        note: 'Consistent dispatch performance across carriers',
      },
      {
        id: 'repeat',
        label: 'Repeat Retail Buyers',
        value: '71%',
        change: '+5.4% retention',
        progressPercent: 71,
        note: 'Top distributors reorder every 12 days',
      },
    ],
  },
  all: {
    totalCatalogues: 14,
    totalProducts: 248,
    storeVisitors: 58420,
    totalOrders: 2415,
    activeOrders: 29,
    totalSales: 6842900,
    deltas: {
      catalogues: 'Across 6 wholesale categories',
      products: 'From 18 verified suppliers',
      visitors: 'All-time storefront reach',
      orders: '2,310 completed orders',
      activeOrders: '29 currently in progress',
      sales: 'Lifetime portal GMV',
    },
    chartSeries: [
      { label: 'Jun', sales: 820000, orders: 294, visitors: 7400 },
      { label: 'Jul', sales: 945000, orders: 332, visitors: 8320 },
      { label: 'Aug', sales: 1090000, orders: 385, visitors: 9650 },
      { label: 'Sep', sales: 1185000, orders: 416, visitors: 10210 },
      { label: 'Oct', sales: 1318400, orders: 462, visitors: 11400 },
      { label: 'Nov', sales: 1484500, orders: 526, visitors: 11440 },
    ],
    performance: [
      {
        id: 'conversion',
        label: 'Lifetime Conversion Rate',
        value: '4.1%',
        change: '2,415 orders total',
        progressPercent: 66,
        note: 'Healthy B2B repeat conversion across shared catalogues',
      },
      {
        id: 'aov',
        label: 'Average Wholesale Order Value',
        value: 'INR 2,833',
        change: 'Consistent ticket size',
        progressPercent: 78,
        note: 'Clean bulk pricing drives larger basket totals',
      },
      {
        id: 'response',
        label: 'Overall Fulfilment Rate',
        value: '95.7%',
        change: '2,310 orders delivered',
        progressPercent: 96,
        note: 'Low rejection rate (< 3.1%) across all territories',
      },
      {
        id: 'repeat',
        label: 'Repeat Buyer Share',
        value: '74%',
        change: '312 active wholesale firms',
        progressPercent: 74,
        note: 'Core buyers use bookmarked digital catalogues weekly',
      },
    ],
  },
};

export const PORTAL_RECENT_ORDERS: PortalOrderRow[] = [
  {
    id: 'KS-4829',
    customerName: 'Rajesh Patel',
    businessName: 'Patel Home Needs & Hardware',
    phone: '+91 98250 44120',
    itemSummary: 'Heavy Duty 20L Plastic Buckets (3 variants)',
    quantity: 48,
    totalAmount: 14400,
    status: 'Confirmed',
    dateLabel: 'Today · 04:18 PM',
  },
  {
    id: 'KS-4828',
    customerName: 'Neha Sharma',
    businessName: 'Sharma Crockery Mart',
    phone: '+91 98112 73019',
    itemSummary: 'Ceramic Matte Coffee Mug Sets & Trays',
    quantity: 30,
    totalAmount: 9850,
    status: 'Accepted',
    dateLabel: 'Today · 02:45 PM',
  },
  {
    id: 'KS-4827',
    customerName: 'Vikram Singh',
    businessName: 'Metro Kitchen Distributors',
    phone: '+91 99104 61882',
    itemSummary: 'Stainless Steel Electric Kettles 1.5L',
    quantity: 12,
    totalAmount: 15588,
    status: 'Unconfirmed',
    dateLabel: 'Today · 12:10 PM',
  },
  {
    id: 'KS-4826',
    customerName: 'Ananya Verma',
    businessName: 'Verma General Stores',
    phone: '+91 97654 20931',
    itemSummary: 'Spin Mop Buckets & Replacement Microfiber',
    quantity: 18,
    totalAmount: 8812,
    status: 'Completed',
    dateLabel: 'Yesterday · 06:30 PM',
  },
  {
    id: 'KS-4825',
    customerName: 'Imran Khan',
    businessName: 'City Bazaar Wholesale',
    phone: '+91 98201 55410',
    itemSummary: 'Utility Storage Crates & Wash Basins',
    quantity: 60,
    totalAmount: 19200,
    status: 'Completed',
    dateLabel: 'Yesterday · 03:15 PM',
  },
];

export const PORTAL_RECENT_ACTIVITIES: PortalActivityEntry[] = [
  {
    id: 'act-1',
    title: 'Order #KS-4829 confirmed for Patel Home Needs',
    detail: '48 units from Bucket Collection · INR 14,400',
    timestamp: '14 mins ago',
    category: 'order',
  },
  {
    id: 'act-2',
    title: 'Bulk catalogues shared with Metro Kitchen Distributors',
    detail: '2 public links generated for Buckets and Appliances',
    timestamp: '1 hr ago',
    category: 'catalogue',
  },
  {
    id: 'act-3',
    title: '12 new bucket variants added across 3 suppliers',
    detail: 'Supplier details saved privately inside merchant workspace',
    timestamp: '3 hrs ago',
    category: 'product',
  },
  {
    id: 'act-4',
    title: 'Storefront banner updated for Winter Wholesale Edit',
    detail: 'Published live to customer-facing KivoSell storefront',
    timestamp: 'Yesterday',
    category: 'store',
  },
];

export const PORTAL_UPDATES_NOTIFICATIONS: PortalUpdateNotification[] = [
  {
    id: 'upd-1',
    title: 'KivoSell Merchant Web Portal Launched',
    summary:
      'Desktop-first three-pane workspace with contextual navigation, multi-timeframe analytics, and storefront controls.',
    publishedAt: 'New today',
    isRead: false,
  },
  {
    id: 'upd-2',
    title: 'Private Supplier Metadata Protection',
    summary:
      'Manufacturer and supplier costs stay strictly inside the merchant portal while public stores show buyer-facing product details only.',
    publishedAt: '2 days ago',
    isRead: false,
  },
  {
    id: 'upd-3',
    title: 'Multi-Search Catalogue Bulk Sharing',
    summary:
      'Search across categories sequentially, accumulate selections, and send formatted WhatsApp public catalogue links.',
    publishedAt: 'This week',
    isRead: true,
  },
];

function createDefaultSubNavMap(): Record<PortalMainNavId, string> {
  return {
    overview: 'overview-summary',
    'view-store': 'store-overview',
    catalogues: 'cat-all',
    products: 'prod-all',
    orders: 'orders-all',
    'account-settings': 'set-business-profile',
    'sync-global-data': 'sync-dashboard',
    'help-center': 'help-getting-started',
    'help-support': 'support-concierge',
  };
}

export function loadPortalState(): PortalPersistedState {
  const fallback: PortalPersistedState = {
    activeMainNav: 'overview',
    activeSubNavByMain: createDefaultSubNavMap(),
    timeframe: 'week',
    isMainSidebarCollapsed: false,
    readNotificationIds: ['upd-3'],
  };
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(PORTAL_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PortalPersistedState>;
    const validMain = PORTAL_NAVIGATION.some(
      (item) => item.id === parsed.activeMainNav
    )
      ? (parsed.activeMainNav as PortalMainNavId)
      : 'overview';
    const validTimeframe: PortalTimeframeId =
      parsed.timeframe === 'today' ||
      parsed.timeframe === 'week' ||
      parsed.timeframe === 'month' ||
      parsed.timeframe === 'all'
        ? parsed.timeframe
        : 'week';

    return {
      activeMainNav: validMain,
      activeSubNavByMain: {
        ...createDefaultSubNavMap(),
        ...(parsed.activeSubNavByMain ?? {}),
      },
      timeframe: validTimeframe,
      isMainSidebarCollapsed: Boolean(parsed.isMainSidebarCollapsed),
      readNotificationIds: Array.isArray(parsed.readNotificationIds)
        ? parsed.readNotificationIds.filter(
            (id): id is string => typeof id === 'string'
          )
        : fallback.readNotificationIds,
    };
  } catch {
    return fallback;
  }
}

export function savePortalState(state: PortalPersistedState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PORTAL_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore localStorage failures cleanly
  }
}

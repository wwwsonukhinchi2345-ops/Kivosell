import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Package,
  Phone,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import type { Catalogue, Product } from '../../../types/portal';
import type {
  StoreBorderRadius,
  StoreBuilderConfig,
  StoreEnquiryRecord,
  StoreFontFamily,
  StoreNavigationItem,
  StorePage,
} from '../../../types/storeBuilder';
import {
  getPublicStoreCatalogues,
  getPublicStoreProducts,
  isValidExternalMenuUrl,
  type PublicStoreCatalogueView,
  type PublicStoreProductView,
} from '../../../utils/storeBuilderStorage';
import { formatMoney } from '../../payments/paymentUtils';

interface PublicStorefrontViewProps {
  config: StoreBuilderConfig;
  catalogues: Catalogue[];
  products: Product[];
  isPublished: boolean;
  onExitPreview?: () => void;
  onSubmitEnquiry?: (enquiry: StoreEnquiryRecord) => void;
  onSubmitPublicEnquiry?: (enquiry: StoreEnquiryRecord & { items: EnquiryCartItem[] }) => Promise<string>;
}

interface EnquiryCartItem {
  productId: string;
  name: string;
  variantName?: string;
  unitPrice: number;
  quantity: number;
  imageUrl?: string;
  unit: string;
}

type StorefrontRoute =
  | { view: 'home' }
  | { view: 'catalogues'; catalogueId?: string }
  | { view: 'page'; slug: string };

function isLightBackground(hex: string): boolean {
  const clean = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.56;
}

function getFontStack(font: StoreFontFamily): string {
  switch (font) {
    case 'Georgia Serif':
      return 'Georgia, Cambria, "Times New Roman", serif';
    case 'Playfair Display':
      return '"Playfair Display", Georgia, serif';
    case 'Space Grotesk':
      return '"Space Grotesk", "Plus Jakarta Sans", system-ui, sans-serif';
    case 'Inter':
      return 'Inter, system-ui, -apple-system, sans-serif';
    case 'Plus Jakarta Sans':
    default:
      return '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  }
}

function getRadiusClass(radius: StoreBorderRadius): string {
  switch (radius) {
    case 'sharp':
      return 'rounded-sm';
    case 'rounded':
      return 'rounded-xl';
    case 'soft':
      return 'rounded-2xl';
    case 'pill':
      return 'rounded-3xl';
  }
}

function getButtonRadiusClass(radius: StoreBorderRadius): string {
  switch (radius) {
    case 'sharp':
      return 'rounded-sm';
    case 'rounded':
      return 'rounded-lg';
    case 'soft':
      return 'rounded-xl';
    case 'pill':
      return 'rounded-full';
  }
}

export function PublicStorefrontView({
  config,
  catalogues,
  products,
  isPublished,
  onExitPreview,
  onSubmitEnquiry,
  onSubmitPublicEnquiry,
}: PublicStorefrontViewProps) {
  const { profile, domain, theme, homepageSections, catalogueDisplay, productDisplay, navigationMenu, footer, pages } = config;

  const [route, setRoute] = useState<StorefrontRoute>({ view: 'home' });
  const [searchQuery, setSearchQuery] = useState('');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] =
    useState<PublicStoreProductView | null>(null);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [modalQty, setModalQty] = useState(1);

  const [cart, setCart] = useState<EnquiryCartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [buyerBusiness, setBuyerBusiness] = useState('');
  const [buyerNotes, setBuyerNotes] = useState('');
  const [enquirySuccessMsg, setEnquirySuccessMsg] = useState<string | null>(null);
  const [enquiryUnavailableMsg, setEnquiryUnavailableMsg] = useState<string | null>(null);
  const [isSubmittingEnquiry, setIsSubmittingEnquiry] = useState(false);

  const isLight = useMemo(
    () => isLightBackground(theme.backgroundColor),
    [theme.backgroundColor]
  );

  const cardSurfaceStyle = useMemo(
    () => ({
      backgroundColor: isLight ? '#FFFFFF' : 'rgba(15, 23, 42, 0.88)',
      borderColor: isLight ? '#E2E8F0' : 'rgba(148, 163, 184, 0.22)',
      color: theme.textColor,
    }),
    [isLight, theme.textColor]
  );

  const mutedTextColor = isLight ? '#475569' : '#94A3B8';
  const radiusClass = getRadiusClass(theme.borderRadius);
  const btnRadiusClass = getButtonRadiusClass(theme.borderRadius);
  const fontStack = getFontStack(theme.fontFamily);

  // Strictly filtered & sanitized public visibility
  const publicCatalogues = useMemo(
    () => getPublicStoreCatalogues(catalogues, config),
    [catalogues, config]
  );

  const publicProducts = useMemo(
    () => getPublicStoreProducts(products, catalogues, config),
    [products, catalogues, config]
  );

  const featuredCatalogues = useMemo(() => {
    const featured = publicCatalogues.filter((c) => c.isFeatured);
    return featured.length > 0 ? featured : publicCatalogues.slice(0, 6);
  }, [publicCatalogues]);

  const productById = useMemo(() => {
    const map = new Map<string, PublicStoreProductView>();
    publicProducts.forEach((p) => map.set(p.id, p));
    return map;
  }, [publicProducts]);

  const featuredProducts = useMemo(() => {
    const selected = productDisplay.featuredProductIds
      .map((id) => productById.get(id))
      .filter((p): p is PublicStoreProductView => Boolean(p));
    return selected.length > 0 ? selected : publicProducts.slice(0, 6);
  }, [productDisplay.featuredProductIds, productById, publicProducts]);

  const newArrivalProducts = useMemo(() => {
    const selected = productDisplay.newArrivalProductIds
      .map((id) => productById.get(id))
      .filter((p): p is PublicStoreProductView => Boolean(p));
    return selected.length > 0 ? selected : publicProducts.slice(0, 4);
  }, [productDisplay.newArrivalProductIds, productById, publicProducts]);

  const bestSellerProducts = useMemo(() => {
    const selected = productDisplay.bestSellerProductIds
      .map((id) => productById.get(id))
      .filter((p): p is PublicStoreProductView => Boolean(p));
    return selected.length > 0 ? selected : publicProducts.slice(0, 4);
  }, [productDisplay.bestSellerProductIds, productById, publicProducts]);

  const activeCataloguesFilteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return publicProducts.filter((prod) => {
      if (
        route.view === 'catalogues' &&
        route.catalogueId &&
        !prod.catalogueIds.includes(route.catalogueId)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        prod.name.toLowerCase().includes(q) ||
        prod.description.toLowerCase().includes(q) ||
        (prod.sku ?? '').toLowerCase().includes(q)
      );
    });
  }, [publicProducts, route, searchQuery]);

  const publishedPages = useMemo(
    () => pages.filter((p) => p.isPublished),
    [pages]
  );

  const activePage: StorePage | null = useMemo(() => {
    if (route.view !== 'page') return null;
    return publishedPages.find((p) => p.slug === route.slug) ?? null;
  }, [route, publishedPages]);

  const whatsappDigits = useMemo(() => {
    let digits = (profile.whatsappNumber || profile.contactPhone).replace(
      /\D/g,
      ''
    );
    if (digits.length === 10) digits = `91${digits}`;
    return digits;
  }, [profile.whatsappNumber, profile.contactPhone]);

  const buildWhatsappLink = (message: string) => {
    if (!whatsappDigits) return 'https://wa.me/';
    return `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(message)}`;
  };

  const getPrimaryButtonStyle = () => {
    if (theme.buttonStyle === 'outline') {
      return {
        border: `1.5px solid ${theme.primaryColor}`,
        color: theme.primaryColor,
        backgroundColor: 'transparent',
      };
    }
    if (theme.buttonStyle === 'soft') {
      return {
        backgroundColor: `${theme.primaryColor}20`,
        color: theme.primaryColor,
        border: `1px solid ${theme.primaryColor}40`,
      };
    }
    if (theme.buttonStyle === 'gradient') {
      return {
        backgroundImage: `linear-gradient(135deg, ${theme.primaryColor}, ${theme.secondaryColor})`,
        color: '#FFFFFF',
      };
    }
    return {
      backgroundColor: theme.primaryColor,
      color: '#FFFFFF',
    };
  };

  const handleNavClick = (item: StoreNavigationItem) => {
    setIsMobileMenuOpen(false);
    if (item.linkType === 'external') return;
    if (item.linkType === 'catalogue') {
      setRoute({ view: 'catalogues', catalogueId: item.target });
      return;
    }
    if (item.linkType === 'page') {
      setRoute({ view: 'page', slug: item.target });
      return;
    }
    if (item.target === 'catalogues') {
      setRoute({ view: 'catalogues' });
    } else {
      setRoute({ view: 'home' });
    }
  };

  const handleQuickTarget = (target: string) => {
    if (target === 'home') {
      setRoute({ view: 'home' });
    } else if (target === 'catalogues') {
      setRoute({ view: 'catalogues' });
    } else {
      const pageExists = publishedPages.some((p) => p.slug === target);
      if (pageExists) {
        setRoute({ view: 'page', slug: target });
      } else {
        setRoute({ view: 'catalogues' });
      }
    }
  };

  const openProductDetail = (prod: PublicStoreProductView) => {
    setSelectedProduct(prod);
    setSelectedVariantIdx(0);
    setModalQty(Math.max(1, prod.minimumOrderQuantity));
  };

  const handleAddToEnquiryBag = (
    prod: PublicStoreProductView,
    qty: number,
    variantIdx = 0
  ) => {
    const variant = prod.variants[variantIdx];
    const unitPrice = prod.sellingPrice + (variant?.additionalPrice ?? 0);
    const keyName = variant ? `${prod.name} (${variant.name})` : prod.name;
    setCart((prev) => {
      const existing = prev.find(
        (i) => i.productId === prod.id && i.variantName === variant?.name
      );
      if (existing) {
        return prev.map((i) =>
          i.productId === prod.id && i.variantName === variant?.name
            ? { ...i, quantity: i.quantity + qty }
            : i
        );
      }
      return [
        ...prev,
        {
          productId: prod.id,
          name: keyName,
          variantName: variant?.name,
          unitPrice,
          quantity: qty,
          imageUrl: prod.images[0]?.url,
          unit: prod.unit,
        },
      ];
    });
    setEnquirySuccessMsg(null);
    setIsCartOpen(true);
    setSelectedProduct(null);
  };

  const cartTotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [cart]
  );

  const handleSubmitEnquiryForm = async (e: FormEvent) => {
    e.preventDefault();
    if (!buyerName.trim() || !buyerPhone.trim() || cart.length === 0 || isSubmittingEnquiry) return;
    if (!onSubmitEnquiry && !onSubmitPublicEnquiry) {
      setEnquiryUnavailableMsg('Online enquiry submission is not active yet. Please contact this store using the phone or WhatsApp details shown on the page. Your enquiry has not been sent.');
      return;
    }
    setEnquiryUnavailableMsg(null);
    setIsSubmittingEnquiry(true);
    const record: StoreEnquiryRecord & { items: EnquiryCartItem[] } = {
      id: '', customerName: buyerName.trim(), customerPhone: buyerPhone.trim(),
      businessName: buyerBusiness.trim() || undefined,
      itemsSummary: cart.map((i) => `${i.name} × ${i.quantity} ${i.unit}`).join(', '),
      totalAmount: cartTotal, notes: buyerNotes.trim(), createdAt: new Date().toISOString(),
      items: cart.map((item) => ({ ...item })),
    };
    try {
      if (onSubmitPublicEnquiry) {
        const reference = await onSubmitPublicEnquiry(record);
        setEnquirySuccessMsg(`Enquiry sent to ${profile.storeName}! Reference: #${reference}.`);
      } else if (onSubmitEnquiry) {
        onSubmitEnquiry(record);
        setEnquirySuccessMsg('Demo enquiry recorded in the Store Builder preview. It was not sent to a customer-facing store.');
      }
      setCart([]); setBuyerName(''); setBuyerPhone(''); setBuyerBusiness(''); setBuyerNotes('');
    } catch (error) {
      setEnquiryUnavailableMsg(error instanceof Error ? error.message : 'Your enquiry could not be sent. Please contact the store directly.');
    } finally { setIsSubmittingEnquiry(false); }
  };

  const imageAspectClass =
    productDisplay.imageRatio === 'portrait'
      ? 'aspect-[3/4]'
      : productDisplay.imageRatio === 'landscape'
        ? 'aspect-[4/3]'
        : 'aspect-square';

  const gridColumnsClass =
    productDisplay.productsPerRow === 2
      ? 'grid-cols-1 sm:grid-cols-2'
      : productDisplay.productsPerRow === 4
        ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
        : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';

  const catColumnsClass =
    catalogueDisplay.columns === 2
      ? 'grid-cols-1 sm:grid-cols-2'
      : catalogueDisplay.columns === 4
        ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
        : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';

  const renderCatalogueCard = (cat: PublicStoreCatalogueView) => (
    <button
      key={cat.id}
      type="button"
      onClick={() => setRoute({ view: 'catalogues', catalogueId: cat.id })}
      style={cardSurfaceStyle}
      className={`group flex text-left transition-all hover:shadow-lg ${
        catalogueDisplay.layout === 'list' ||
        catalogueDisplay.cardStyle === 'compact-row'
          ? 'flex-row items-center gap-4 p-3.5'
          : 'flex-col overflow-hidden'
      } border ${radiusClass}`}
    >
      <div
        className={`relative shrink-0 overflow-hidden ${
          catalogueDisplay.layout === 'list' ||
          catalogueDisplay.cardStyle === 'compact-row'
            ? 'h-20 w-20 rounded-xl'
            : 'h-44 w-full'
        }`}
        style={{
          backgroundColor: isLight ? '#E2E8F0' : '#0F172A',
        }}
      >
        {cat.coverImage ? (
          <img
            src={cat.coverImage}
            alt={cat.name}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <BookOpen
              className="h-8 w-8 opacity-60"
              style={{ color: theme.primaryColor }}
            />
          </div>
        )}
        {catalogueDisplay.cardStyle === 'overlay' &&
          catalogueDisplay.layout !== 'list' && (
            <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/80 via-black/25 to-transparent p-4 text-white">
              <p className="font-bold text-base truncate">{cat.name}</p>
              {catalogueDisplay.showProductCount && (
                <p className="text-xs text-white/80">
                  {cat.productCount}{' '}
                  {cat.productCount === 1 ? 'Product' : 'Products'}
                </p>
              )}
            </div>
          )}
      </div>

      {(catalogueDisplay.cardStyle !== 'overlay' ||
        catalogueDisplay.layout === 'list') && (
        <div className="min-w-0 flex-1 p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-bold text-base truncate">{cat.name}</h3>
            {cat.isFeatured && (
              <span
                className="shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                style={{
                  backgroundColor: `${theme.secondaryColor}22`,
                  color: theme.secondaryColor,
                }}
              >
                Featured
              </span>
            )}
          </div>
          {cat.description && (
            <p
              className="mt-1 text-xs line-clamp-2"
              style={{ color: mutedTextColor }}
            >
              {cat.description}
            </p>
          )}
          <div className="mt-3 flex items-center justify-between gap-2 text-xs font-semibold">
            {catalogueDisplay.showProductCount ? (
              <span style={{ color: mutedTextColor }}>
                {cat.productCount}{' '}
                {cat.productCount === 1 ? 'Product' : 'Products'}
              </span>
            ) : (
              <span />
            )}
            <span
              className="inline-flex items-center gap-1"
              style={{ color: theme.primaryColor }}
            >
              <span>Explore</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </div>
        </div>
      )}
    </button>
  );

  const renderProductCard = (prod: PublicStoreProductView) => {
    const primaryImage = prod.images[0]?.url;
    const isList = productDisplay.layout === 'list';
    const cardElevation =
      productDisplay.cardStyle === 'elevated'
        ? 'shadow-md hover:shadow-xl'
        : productDisplay.cardStyle === 'bordered'
          ? 'border-2'
          : 'border';

    return (
      <article
        key={prod.id}
        style={cardSurfaceStyle}
        className={`group flex overflow-hidden transition-all ${cardElevation} ${radiusClass} ${
          isList ? 'flex-col sm:flex-row' : 'flex-col'
        }`}
      >
        <button
          type="button"
          onClick={() => openProductDetail(prod)}
          className={`relative block overflow-hidden text-left ${
            isList ? 'w-full sm:w-48 shrink-0 aspect-[4/3]' : `w-full ${imageAspectClass}`
          }`}
          style={{
            backgroundColor: isLight ? '#F1F5F9' : '#091224',
          }}
        >
          {primaryImage ? (
            <img
              src={primaryImage}
              alt={prod.name}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <Package
                className="h-9 w-9 opacity-45"
                style={{ color: theme.primaryColor }}
              />
            </div>
          )}
          {prod.minimumOrderQuantity > 1 && (
            <span
              className="absolute left-2.5 top-2.5 rounded-md px-2 py-0.5 text-[10px] font-bold text-white"
              style={{ backgroundColor: 'rgba(15, 23, 42, 0.78)' }}
            >
              MOQ {prod.minimumOrderQuantity} {prod.unit}
            </span>
          )}
        </button>

        <div className="flex min-w-0 flex-1 flex-col justify-between p-4">
          <div>
            {productDisplay.showSku && prod.sku && (
              <p
                className="text-[11px] font-medium uppercase tracking-wide"
                style={{ color: mutedTextColor }}
              >
                SKU: {prod.sku}
              </p>
            )}
            <button
              type="button"
              onClick={() => openProductDetail(prod)}
              className="mt-0.5 block text-left font-bold text-sm sm:text-base hover:underline line-clamp-2"
            >
              {prod.name}
            </button>
            {productDisplay.showDescription && prod.description && (
              <p
                className="mt-1 text-xs line-clamp-2"
                style={{ color: mutedTextColor }}
              >
                {prod.description}
              </p>
            )}
            {productDisplay.showPrice && (
              <div className="mt-2.5 flex items-baseline gap-2">
                <span
                  className="text-base sm:text-lg font-extrabold tabular-nums"
                  style={{ color: theme.primaryColor }}
                >
                  {formatMoney(prod.sellingPrice, 'INR')}
                </span>
                <span className="text-xs" style={{ color: mutedTextColor }}>
                  / {prod.unit}
                </span>
                {prod.mrp && prod.mrp > prod.sellingPrice && (
                  <span
                    className="text-xs line-through tabular-nums"
                    style={{ color: mutedTextColor }}
                  >
                    {formatMoney(prod.mrp, 'INR')}
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="mt-4 flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                handleAddToEnquiryBag(
                  prod,
                  Math.max(1, prod.minimumOrderQuantity),
                  0
                )
              }
              style={getPrimaryButtonStyle()}
              className={`inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 px-3 text-xs font-bold transition-all hover:opacity-90 ${btnRadiusClass}`}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add to Enquiry</span>
            </button>
            <button
              type="button"
              onClick={() => openProductDetail(prod)}
              style={{
                borderColor: isLight ? '#CBD5E1' : '#334155',
                color: theme.textColor,
              }}
              className={`inline-flex min-h-[38px] items-center justify-center border px-3 text-xs font-semibold ${btnRadiusClass}`}
            >
              Details
            </button>
          </div>
        </div>
      </article>
    );
  };

  const announcementSection = homepageSections.find(
    (s) => s.type === 'announcement-bar' && s.enabled
  );

  return (
    <div
      style={{
        backgroundColor: theme.backgroundColor,
        color: theme.textColor,
        fontFamily: fontStack,
      }}
      className="min-h-full w-full flex flex-col"
    >
      {/* Top Preview Notice Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700/40 bg-[#050B18] px-4 py-2 text-xs text-slate-200">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span
            className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-bold ${
              isPublished
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35'
                : 'bg-amber-500/20 text-amber-300 border border-amber-500/35'
            }`}
          >
            {isPublished ? 'Published Preview · Not Live' : 'Draft Store Preview'}
          </span>
          <span className="truncate text-slate-300">
            Store preview ({`https://${domain.storeSlug}.kivosell.store`}) · Local browser only; customers cannot access this URL yet
          </span>
        </div>

        {onExitPreview && (
          <button
            type="button"
            onClick={onExitPreview}
            className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-[#1E2D47] bg-[#101C32] px-3 text-xs font-semibold text-white hover:border-[#00C6E8]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Store Builder</span>
          </button>
        )}
      </div>

      {/* Announcement Bar */}
      {announcementSection && (
        <div
          style={{ backgroundColor: theme.primaryColor, color: '#FFFFFF' }}
          className="px-4 py-2 text-center text-xs font-semibold tracking-wide"
        >
          {announcementSection.badgeText && (
            <span className="mr-2 rounded bg-white/20 px-1.5 py-0.5 text-[10px] font-bold uppercase">
              {announcementSection.badgeText}
            </span>
          )}
          <span>{announcementSection.heading}</span>
          {announcementSection.subheading && (
            <span className="hidden sm:inline opacity-90">
              {' '}
              — {announcementSection.subheading}
            </span>
          )}
        </div>
      )}

      {/* Store Header */}
      <header
        style={{
          backgroundColor: isLight ? '#FFFFFF' : '#0B1426',
          borderColor: isLight ? '#E2E8F0' : '#1E2D47',
        }}
        className="sticky top-0 z-30 border-b px-4 py-3 sm:px-6"
      >
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          {/* Brand Logo & Name */}
          <div
            className={`flex items-center gap-3 ${
              theme.headerStyle === 'centered' ? 'lg:order-2' : ''
            }`}
          >
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle storefront navigation"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-current/15 lg:hidden"
            >
              {isMobileMenuOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setRoute({ view: 'home' })}
              className="flex items-center gap-2.5 text-left"
            >
              {profile.storeLogoUrl ? (
                <img
                  src={profile.storeLogoUrl}
                  alt={profile.storeName}
                  referrerPolicy="no-referrer"
                  className="h-9 w-9 rounded-lg object-cover border border-current/15"
                />
              ) : (
                <span
                  style={{ backgroundColor: theme.primaryColor, color: '#FFFFFF' }}
                  className="flex h-9 w-9 items-center justify-center rounded-lg font-bold text-sm"
                >
                  <Store className="h-4 w-4" />
                </span>
              )}
              <span className="min-w-0">
                <span className="block text-sm sm:text-base font-extrabold tracking-tight truncate max-w-[180px] sm:max-w-[240px]">
                  {profile.storeName}
                </span>
                <span
                  className="block text-[11px] truncate max-w-[180px]"
                  style={{ color: mutedTextColor }}
                >
                  {profile.city}, {profile.state}
                </span>
              </span>
            </button>
          </div>

          {/* Navigation Links */}
          <nav
            aria-label="Public store navigation"
            className={`hidden lg:flex items-center gap-5 text-xs sm:text-sm font-semibold ${
              theme.headerStyle === 'centered' ? 'lg:order-1' : ''
            }`}
          >
            {navigationMenu
              .filter((m) => m.enabled)
              .map((item) =>
                item.linkType === 'external' ? (
                  isValidExternalMenuUrl(item.target) ? (
                    <a
                      key={item.id}
                      href={item.target}
                      target={item.openInNewTab ? '_blank' : undefined}
                      rel={item.openInNewTab ? 'noopener noreferrer' : undefined}
                      className="inline-flex items-center gap-1 hover:opacity-80"
                    >
                      <span>{item.label}</span>
                      <ExternalLink className="h-3 w-3 opacity-70" />
                    </a>
                  ) : null
                ) : (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item)}
                    style={{
                      color:
                        (item.target === 'home' && route.view === 'home') ||
                        (item.target === 'catalogues' &&
                          route.view === 'catalogues' &&
                          !route.catalogueId) ||
                        (route.view === 'page' && route.slug === item.target)
                          ? theme.primaryColor
                          : theme.textColor,
                    }}
                    className="hover:opacity-80 transition-opacity"
                  >
                    {item.label}
                  </button>
                )
              )}
          </nav>

          {/* Search & Enquiry Bag */}
          <div
            className={`flex items-center gap-2 ${
              theme.headerStyle === 'centered' ? 'lg:order-3' : ''
            }`}
          >
            <div
              className={`relative ${
                theme.headerStyle === 'search-focused'
                  ? 'w-44 sm:w-64'
                  : 'hidden sm:block sm:w-48'
              }`}
            >
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2"
                style={{ color: mutedTextColor }}
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (route.view !== 'catalogues' && e.target.value.trim()) {
                    setRoute({ view: 'catalogues' });
                  }
                }}
                placeholder="Search products..."
                style={{
                  backgroundColor: isLight ? '#F8FAFC' : '#050B18',
                  borderColor: isLight ? '#CBD5E1' : '#1E2D47',
                  color: theme.textColor,
                }}
                className="h-9 w-full rounded-lg border pl-8 pr-3 text-xs focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              style={getPrimaryButtonStyle()}
              className={`inline-flex h-9 items-center gap-1.5 px-3 text-xs font-bold ${btnRadiusClass}`}
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>Enquiry Bag ({cart.reduce((s, c) => s + c.quantity, 0)})</span>
            </button>
          </div>
        </div>

        {/* Mobile Menu Dropdown */}
        {isMobileMenuOpen && (
          <div className="mt-3 space-y-2 border-t border-current/15 pt-3 lg:hidden">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2"
                style={{ color: mutedTextColor }}
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (e.target.value.trim()) setRoute({ view: 'catalogues' });
                }}
                placeholder="Search products..."
                style={{
                  backgroundColor: isLight ? '#F8FAFC' : '#050B18',
                  borderColor: isLight ? '#CBD5E1' : '#1E2D47',
                  color: theme.textColor,
                }}
                className="h-9 w-full rounded-lg border pl-8 pr-3 text-xs"
              />
            </div>
            <div className="flex flex-col gap-1">
              {navigationMenu
                .filter((m) => m.enabled)
                .map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item)}
                    className="rounded-lg px-3 py-2 text-left text-xs font-semibold hover:bg-current/5"
                  >
                    {item.label}
                  </button>
                ))}
            </div>
          </div>
        )}
      </header>

      {/* Main Public Store Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 space-y-10">
        {route.view === 'page' ? (
          <section
            style={cardSurfaceStyle}
            className={`border p-6 sm:p-8 ${radiusClass}`}
          >
            <button
              type="button"
              onClick={() => setRoute({ view: 'home' })}
              className="inline-flex items-center gap-1.5 text-xs font-semibold hover:underline"
              style={{ color: theme.primaryColor }}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Storefront Home</span>
            </button>
            {activePage ? (
              <div className="mt-4">
                <h1 className="text-2xl sm:text-3xl font-extrabold">
                  {activePage.title}
                </h1>
                {activePage.isDraftPlaceholder && (
                  <p className="mt-2 inline-block rounded-md border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-500">
                    Draft Template Placeholder
                  </p>
                )}
                <div
                  className="mt-5 whitespace-pre-line text-sm leading-relaxed"
                  style={{ color: mutedTextColor }}
                >
                  {activePage.content}
                </div>
              </div>
            ) : (
              <div className="py-12 text-center">
                <p className="text-base font-bold">Page not published</p>
                <p className="mt-1 text-xs" style={{ color: mutedTextColor }}>
                  This store page is currently unpublished or unavailable.
                </p>
              </div>
            )}
          </section>
        ) : route.view === 'catalogues' ? (
          <div className="space-y-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h1 className="text-2xl font-extrabold">
                  {route.catalogueId
                    ? publicCatalogues.find((c) => c.id === route.catalogueId)
                        ?.name || 'Catalogue'
                    : 'All Published Catalogues'}
                </h1>
                <p className="text-xs sm:text-sm" style={{ color: mutedTextColor }}>
                  Showing active products inside published catalogues only.
                </p>
              </div>
              {route.catalogueId && (
                <button
                  type="button"
                  onClick={() => setRoute({ view: 'catalogues' })}
                  style={getPrimaryButtonStyle()}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 px-4 text-xs font-bold ${btnRadiusClass}`}
                >
                  All Catalogues
                </button>
              )}
            </div>

            {/* Catalogue Selector Chips */}
            {publicCatalogues.length > 0 && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setRoute({ view: 'catalogues' })}
                  style={
                    !route.catalogueId
                      ? getPrimaryButtonStyle()
                      : cardSurfaceStyle
                  }
                  className={`border px-3.5 py-1.5 text-xs font-semibold ${btnRadiusClass}`}
                >
                  All ({publicProducts.length})
                </button>
                {publicCatalogues.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() =>
                      setRoute({ view: 'catalogues', catalogueId: cat.id })
                    }
                    style={
                      route.catalogueId === cat.id
                        ? getPrimaryButtonStyle()
                        : cardSurfaceStyle
                    }
                    className={`border px-3.5 py-1.5 text-xs font-semibold ${btnRadiusClass}`}
                  >
                    {cat.name} ({cat.productCount})
                  </button>
                ))}
              </div>
            )}

            {!route.catalogueId && publicCatalogues.length > 0 && (
              <div className={`grid gap-4 ${catColumnsClass}`}>
                {publicCatalogues.map(renderCatalogueCard)}
              </div>
            )}

            <div className="pt-2">
              <h2 className="mb-3 text-lg font-bold">
                Products ({activeCataloguesFilteredProducts.length})
              </h2>
              {activeCataloguesFilteredProducts.length === 0 ? (
                <div
                  style={cardSurfaceStyle}
                  className={`border border-dashed p-10 text-center ${radiusClass}`}
                >
                  <Package className="mx-auto h-8 w-8 opacity-50" />
                  <p className="mt-2 font-bold text-sm">
                    No public products match your filter
                  </p>
                  <p className="mt-1 text-xs" style={{ color: mutedTextColor }}>
                    Only active products inside published catalogues are displayed publicly.
                  </p>
                </div>
              ) : (
                <div
                  className={
                    productDisplay.layout === 'list'
                      ? 'space-y-3'
                      : `grid gap-4 ${gridColumnsClass}`
                  }
                >
                  {activeCataloguesFilteredProducts.map(renderProductCard)}
                </div>
              )}
            </div>
          </div>
        ) : (
          /* HOME VIEW — Dynamically renders enabled Homepage Builder sections in order */
          <>
            {homepageSections
              .filter(
                (sec) =>
                  sec.enabled &&
                  sec.type !== 'announcement-bar' &&
                  sec.type !== 'header' &&
                  sec.type !== 'footer'
              )
              .map((section) => {
                if (section.type === 'hero-banner') {
                  const heroImage =
                    section.imageUrl || profile.storeBannerUrl;
                  return (
                    <section
                      key={section.id}
                      style={{
                        backgroundImage: heroImage
                          ? undefined
                          : `linear-gradient(135deg, ${theme.primaryColor}, ${theme.secondaryColor})`,
                        backgroundColor: theme.primaryColor,
                      }}
                      className={`relative overflow-hidden p-6 sm:p-10 text-white shadow-xl ${radiusClass}`}
                    >
                      {heroImage && (
                        <>
                          <img
                            src={heroImage}
                            alt={section.heading}
                            referrerPolicy="no-referrer"
                            className="absolute inset-0 h-full w-full object-cover"
                          />
                          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-900/75 to-slate-950/50" />
                        </>
                      )}
                      <div className="relative z-10 max-w-2xl">
                        {section.badgeText && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-white/20 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider backdrop-blur-sm">
                            <Sparkles className="h-3 w-3" />
                            {section.badgeText}
                          </span>
                        )}
                        <h1 className="mt-3 text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
                          {section.heading}
                        </h1>
                        {section.subheading && (
                          <p className="mt-2 text-sm sm:text-base font-semibold text-white/90">
                            {section.subheading}
                          </p>
                        )}
                        {section.description && (
                          <p className="mt-2.5 text-xs sm:text-sm text-white/80 leading-relaxed">
                            {section.description}
                          </p>
                        )}
                        <div className="mt-5 flex flex-wrap gap-3">
                          <button
                            type="button"
                            onClick={() =>
                              handleQuickTarget(
                                section.ctaTarget || 'catalogues'
                              )
                            }
                            className={`inline-flex min-h-[42px] items-center gap-2 bg-white px-5 text-xs sm:text-sm font-bold text-slate-900 shadow-lg hover:bg-slate-100 ${btnRadiusClass}`}
                          >
                            <span>
                              {section.ctaLabel || 'Browse Catalogues'}
                            </span>
                            <ArrowRight className="h-4 w-4" />
                          </button>
                          <a
                            href={buildWhatsappLink(
                              `Hello ${profile.storeName}, I visited your storefront and would like product details.`
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`inline-flex min-h-[42px] items-center gap-2 border border-white/40 bg-white/10 px-4 text-xs sm:text-sm font-semibold text-white backdrop-blur-sm hover:bg-white/20 ${btnRadiusClass}`}
                          >
                            <MessageCircle className="h-4 w-4" />
                            <span>WhatsApp Sales</span>
                          </a>
                        </div>
                      </div>
                    </section>
                  );
                }

                if (section.type === 'featured-catalogues') {
                  return (
                    <section key={section.id} className="space-y-4">
                      <div className="flex flex-wrap items-end justify-between gap-3">
                        <div>
                          <h2 className="text-xl sm:text-2xl font-extrabold">
                            {section.heading}
                          </h2>
                          {section.subheading && (
                            <p
                              className="mt-1 text-xs sm:text-sm"
                              style={{ color: mutedTextColor }}
                            >
                              {section.subheading}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setRoute({ view: 'catalogues' })}
                          style={{ color: theme.primaryColor }}
                          className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold hover:underline"
                        >
                          <span>{section.ctaLabel || 'View All'}</span>
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      </div>

                      {featuredCatalogues.length === 0 ? (
                        <div
                          style={cardSurfaceStyle}
                          className={`border border-dashed p-8 text-center ${radiusClass}`}
                        >
                          <BookOpen className="mx-auto h-7 w-7 opacity-45" />
                          <p className="mt-2 text-sm font-bold">
                            No published catalogues available yet
                          </p>
                          <p
                            className="mt-1 text-xs"
                            style={{ color: mutedTextColor }}
                          >
                            Draft catalogues stay hidden from customers until published.
                          </p>
                        </div>
                      ) : (
                        <div
                          className={
                            catalogueDisplay.layout === 'list'
                              ? 'space-y-3'
                              : `grid gap-4 ${catColumnsClass}`
                          }
                        >
                          {featuredCatalogues.map(renderCatalogueCard)}
                        </div>
                      )}
                    </section>
                  );
                }

                if (
                  section.type === 'featured-products' ||
                  section.type === 'new-arrivals' ||
                  section.type === 'best-sellers'
                ) {
                  const list =
                    section.type === 'new-arrivals'
                      ? newArrivalProducts
                      : section.type === 'best-sellers'
                        ? bestSellerProducts
                        : featuredProducts;

                  return (
                    <section key={section.id} className="space-y-4">
                      <div>
                        <h2 className="text-xl sm:text-2xl font-extrabold">
                          {section.heading}
                        </h2>
                        {section.subheading && (
                          <p
                            className="mt-1 text-xs sm:text-sm"
                            style={{ color: mutedTextColor }}
                          >
                            {section.subheading}
                          </p>
                        )}
                      </div>

                      {list.length === 0 ? (
                        <div
                          style={cardSurfaceStyle}
                          className={`border border-dashed p-8 text-center ${radiusClass}`}
                        >
                          <Package className="mx-auto h-7 w-7 opacity-45" />
                          <p className="mt-2 text-sm font-bold">
                            No active products published in this showcase
                          </p>
                        </div>
                      ) : (
                        <div
                          className={
                            productDisplay.layout === 'list'
                              ? 'space-y-3'
                              : `grid gap-4 ${gridColumnsClass}`
                          }
                        >
                          {list.map(renderProductCard)}
                        </div>
                      )}
                    </section>
                  );
                }

                if (section.type === 'promo-banner' || section.type === 'custom-highlight') {
                  return (
                    <section
                      key={section.id}
                      style={{
                        borderColor: `${theme.secondaryColor}45`,
                        backgroundColor: isLight
                          ? `${theme.primaryColor}0E`
                          : `${theme.primaryColor}20`,
                      }}
                      className={`border p-6 sm:p-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between ${radiusClass}`}
                    >
                      <div className="min-w-0 max-w-2xl">
                        {section.badgeText && (
                          <span
                            style={{
                              backgroundColor: theme.secondaryColor,
                              color: '#FFFFFF',
                            }}
                            className="inline-block rounded-md px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                          >
                            {section.badgeText}
                          </span>
                        )}
                        <h2 className="mt-2 text-lg sm:text-2xl font-extrabold">
                          {section.heading}
                        </h2>
                        {section.description && (
                          <p
                            className="mt-1.5 text-xs sm:text-sm leading-relaxed"
                            style={{ color: mutedTextColor }}
                          >
                            {section.description}
                          </p>
                        )}
                      </div>
                      {section.ctaLabel && (
                        <button
                          type="button"
                          onClick={() => setIsCartOpen(true)}
                          style={getPrimaryButtonStyle()}
                          className={`inline-flex min-h-[42px] shrink-0 items-center gap-2 px-5 text-xs sm:text-sm font-bold ${btnRadiusClass}`}
                        >
                          <span>{section.ctaLabel}</span>
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      )}
                    </section>
                  );
                }

                if (section.type === 'business-intro') {
                  return (
                    <section
                      key={section.id}
                      style={cardSurfaceStyle}
                      className={`border p-6 sm:p-8 ${radiusClass}`}
                    >
                      <h2 className="text-xl font-extrabold">
                        {section.heading}
                      </h2>
                      {section.subheading && (
                        <p
                          className="mt-1 text-sm font-semibold"
                          style={{ color: theme.primaryColor }}
                        >
                          {section.subheading}
                        </p>
                      )}
                      <p
                        className="mt-3 text-sm leading-relaxed"
                        style={{ color: mutedTextColor }}
                      >
                        {section.description || profile.businessDescription}
                      </p>
                    </section>
                  );
                }

                if (section.type === 'why-choose-us') {
                  const bullets =
                    section.highlights && section.highlights.length > 0
                      ? section.highlights
                      : [
                          'Verified Wholesale Quality',
                          'Fast Dispatch & GST Billing',
                        ];
                  return (
                    <section key={section.id} className="space-y-4">
                      <div>
                        <h2 className="text-xl font-extrabold">
                          {section.heading}
                        </h2>
                        {section.subheading && (
                          <p
                            className="mt-1 text-xs sm:text-sm"
                            style={{ color: mutedTextColor }}
                          >
                            {section.subheading}
                          </p>
                        )}
                      </div>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        {bullets.map((point, idx) => (
                          <div
                            key={`${section.id}-pt-${idx}`}
                            style={cardSurfaceStyle}
                            className={`border p-4 ${radiusClass}`}
                          >
                            <CheckCircle2
                              className="h-5 w-5"
                              style={{ color: theme.secondaryColor }}
                            />
                            <p className="mt-2.5 text-sm font-bold">{point}</p>
                          </div>
                        ))}
                      </div>
                    </section>
                  );
                }

                if (section.type === 'contact-section') {
                  return (
                    <section
                      key={section.id}
                      style={cardSurfaceStyle}
                      className={`border p-6 sm:p-8 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between ${radiusClass}`}
                    >
                      <div className="space-y-2 max-w-xl">
                        <h2 className="text-xl font-extrabold">
                          {section.heading}
                        </h2>
                        <p
                          className="text-sm"
                          style={{ color: mutedTextColor }}
                        >
                          {section.description}
                        </p>
                        <div className="flex flex-wrap gap-4 pt-1 text-xs font-medium">
                          {profile.contactPhone && (
                            <span className="inline-flex items-center gap-1.5">
                              <Phone
                                className="h-3.5 w-3.5"
                                style={{ color: theme.primaryColor }}
                              />
                              {profile.contactPhone}
                            </span>
                          )}
                          {profile.businessEmail && (
                            <span className="inline-flex items-center gap-1.5">
                              <Mail
                                className="h-3.5 w-3.5"
                                style={{ color: theme.primaryColor }}
                              />
                              {profile.businessEmail}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2.5 shrink-0">
                        {profile.contactPhone && (
                          <a
                            href={`tel:${profile.contactPhone.replace(/[^\d+]/g, '')}`}
                            style={{
                              borderColor: theme.primaryColor,
                              color: theme.primaryColor,
                            }}
                            className={`inline-flex min-h-[42px] items-center gap-2 border px-4 text-xs font-bold ${btnRadiusClass}`}
                          >
                            <Phone className="h-4 w-4" />
                            <span>Call Desk</span>
                          </a>
                        )}
                        <a
                          href={buildWhatsappLink(
                            `Hello ${profile.storeName}, I would like to connect regarding a wholesale order.`
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`inline-flex min-h-[42px] items-center gap-2 bg-emerald-600 px-5 text-xs font-bold text-white hover:bg-emerald-500 ${btnRadiusClass}`}
                        >
                          <MessageCircle className="h-4 w-4" />
                          <span>{section.ctaLabel || 'WhatsApp Us'}</span>
                        </a>
                      </div>
                    </section>
                  );
                }

                return null;
              })}
          </>
        )}
      </main>

      {/* Customized Store Footer */}
      <footer
        style={{
          backgroundColor: footer.backgroundColor,
          color: footer.textColor,
        }}
        className="mt-10 border-t border-white/10 px-4 py-10 sm:px-6"
      >
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 md:grid-cols-3">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              {footer.logoUrl ? (
                <img
                  src={footer.logoUrl}
                  alt={profile.storeName}
                  referrerPolicy="no-referrer"
                  className="h-9 w-9 rounded-lg object-cover"
                />
              ) : (
                <Store className="h-6 w-6" style={{ color: theme.secondaryColor }} />
              )}
              <span className="text-base font-extrabold">{profile.storeName}</span>
            </div>
            <p className="text-xs leading-relaxed opacity-80">
              {footer.businessDescription}
            </p>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-wider opacity-70">
              Quick Links
            </p>
            <ul className="space-y-1.5 text-xs">
              {footer.quickLinks.map((ql) => (
                <li key={ql.id}>
                  <button
                    type="button"
                    onClick={() => handleQuickTarget(ql.target)}
                    className="hover:underline opacity-90"
                  >
                    {ql.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2 text-xs">
            <p className="font-bold uppercase tracking-wider opacity-70">
              Contact & Location
            </p>
            {footer.contactPhone && (
              <p className="flex items-center gap-2 opacity-90">
                <Phone className="h-3.5 w-3.5 shrink-0" />
                <span>{footer.contactPhone}</span>
              </p>
            )}
            {footer.email && (
              <p className="flex items-center gap-2 opacity-90">
                <Mail className="h-3.5 w-3.5 shrink-0" />
                <span>{footer.email}</span>
              </p>
            )}
            {footer.address && (
              <p className="flex items-start gap-2 opacity-90">
                <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                <span>{footer.address}</span>
              </p>
            )}
          </div>
        </div>

        <div className="mx-auto mt-8 max-w-6xl border-t border-white/10 pt-4 text-center text-xs opacity-70">
          {footer.copyrightText}
        </div>
      </footer>

      {/* Public Product Detail Modal (Zero Private Merchant/Supplier Fields) */}
      {selectedProduct && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedProduct.name}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setSelectedProduct(null)}
        >
          <div
            style={cardSurfaceStyle}
            className={`w-full max-w-2xl overflow-hidden border shadow-2xl ${radiusClass}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2">
              <div
                className="flex aspect-square items-center justify-center"
                style={{ backgroundColor: isLight ? '#F1F5F9' : '#091224' }}
              >
                {selectedProduct.images[0]?.url ? (
                  <img
                    src={selectedProduct.images[0].url}
                    alt={selectedProduct.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Package className="h-12 w-12 opacity-40" />
                )}
              </div>

              <div className="flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-lg font-extrabold">
                      {selectedProduct.name}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setSelectedProduct(null)}
                      aria-label="Close product detail"
                      className="rounded-lg p-1 hover:bg-current/10"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  {productDisplay.showSku && selectedProduct.sku && (
                    <p className="mt-1 text-xs" style={{ color: mutedTextColor }}>
                      SKU: {selectedProduct.sku}
                    </p>
                  )}

                  {productDisplay.showPrice && (
                    <p
                      className="mt-2 text-2xl font-extrabold tabular-nums"
                      style={{ color: theme.primaryColor }}
                    >
                      {formatMoney(
                        selectedProduct.sellingPrice +
                          (selectedProduct.variants[selectedVariantIdx]
                            ?.additionalPrice ?? 0),
                        'INR'
                      )}{' '}
                      <span
                        className="text-xs font-medium"
                        style={{ color: mutedTextColor }}
                      >
                        / {selectedProduct.unit}
                      </span>
                    </p>
                  )}

                  <p className="mt-2 text-xs font-semibold">
                    MOQ: {selectedProduct.minimumOrderQuantity}{' '}
                    {selectedProduct.unit}
                  </p>

                  {productDisplay.showDescription &&
                    selectedProduct.description && (
                      <p
                        className="mt-2 text-xs leading-relaxed"
                        style={{ color: mutedTextColor }}
                      >
                        {selectedProduct.description}
                      </p>
                    )}

                  {selectedProduct.variants.length > 0 && (
                    <div className="mt-3 space-y-1.5">
                      <p className="text-xs font-bold">Select Option:</p>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedProduct.variants.map((v, idx) => (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => setSelectedVariantIdx(idx)}
                            style={
                              idx === selectedVariantIdx
                                ? getPrimaryButtonStyle()
                                : cardSurfaceStyle
                            }
                            className={`border px-2.5 py-1 text-xs font-semibold ${btnRadiusClass}`}
                          >
                            {v.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedProduct.specifications.length > 0 && (
                    <dl className="mt-3 space-y-1 border-t border-current/10 pt-2 text-xs">
                      {selectedProduct.specifications.slice(0, 4).map((sp) => (
                        <div
                          key={sp.key}
                          className="flex items-center justify-between gap-2"
                        >
                          <dt style={{ color: mutedTextColor }}>{sp.key}</dt>
                          <dd className="font-semibold">{sp.value}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </div>

                <div className="mt-5 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <label className="text-xs font-semibold">Qty:</label>
                    <input
                      type="number"
                      min={selectedProduct.minimumOrderQuantity}
                      value={modalQty}
                      onChange={(e) =>
                        setModalQty(
                          Math.max(
                            selectedProduct.minimumOrderQuantity,
                            Number(e.target.value) || 1
                          )
                        )
                      }
                      style={{
                        backgroundColor: isLight ? '#F8FAFC' : '#050B18',
                        borderColor: isLight ? '#CBD5E1' : '#1E2D47',
                        color: theme.textColor,
                      }}
                      className="h-9 w-24 rounded-lg border px-2.5 text-xs font-bold"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleAddToEnquiryBag(
                        selectedProduct,
                        modalQty,
                        selectedVariantIdx
                      )
                    }
                    style={getPrimaryButtonStyle()}
                    className={`flex min-h-[42px] w-full items-center justify-center gap-2 text-xs font-bold ${btnRadiusClass}`}
                  >
                    <ShoppingBag className="h-4 w-4" />
                    <span>Add to Enquiry Bag</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Enquiry Bag & Demo Order Submission Drawer */}
      {isCartOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Storefront Enquiry Bag"
          className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
          onClick={() => setIsCartOpen(false)}
        >
          <div
            style={cardSurfaceStyle}
            className="flex h-full w-full max-w-md flex-col border-l p-5 shadow-2xl overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-current/15 pb-3">
              <h3 className="text-base font-extrabold">
                Enquiry Bag ({cart.length})
              </h3>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                aria-label="Close enquiry bag"
                className="rounded-lg p-1.5 hover:bg-current/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {enquirySuccessMsg ? (
              <div className="my-6 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-5 text-center">
                <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-500" />
                <p className="mt-2 font-bold text-sm">{enquirySuccessMsg}</p>
                <p className="mt-1 text-xs opacity-80">
                  Your demo storefront enquiry has been recorded in Store Overview.
                </p>
              </div>
            ) : cart.length === 0 ? (
              <div className="py-12 text-center">
                <ShoppingBag className="mx-auto h-8 w-8 opacity-40" />
                <p className="mt-2 text-sm font-bold">Your enquiry bag is empty</p>
                <p className="mt-1 text-xs" style={{ color: mutedTextColor }}>
                  Add products from any published catalogue to request a wholesale quote.
                </p>
              </div>
            ) : (
              <form
                onSubmit={handleSubmitEnquiryForm}
                className="mt-4 flex flex-1 flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  {cart.map((item) => (
                    <div
                      key={`${item.productId}-${item.variantName ?? ''}`}
                      className="flex items-center justify-between gap-3 rounded-xl border border-current/15 p-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold truncate">{item.name}</p>
                        <p style={{ color: mutedTextColor }}>
                          {item.quantity} {item.unit} ×{' '}
                          {formatMoney(item.unitPrice, 'INR')}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setCart((prev) =>
                            prev.filter(
                              (x) =>
                                !(
                                  x.productId === item.productId &&
                                  x.variantName === item.variantName
                                )
                            )
                          )
                        }
                        aria-label="Remove item"
                        className="text-rose-500 hover:opacity-80"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  {productDisplay.showPrice && (
                    <div className="flex items-center justify-between border-t border-current/15 pt-2 text-sm font-extrabold">
                      <span>Estimated Total</span>
                      <span style={{ color: theme.primaryColor }}>
                        {formatMoney(cartTotal, 'INR')}
                      </span>
                    </div>
                  )}
                </div>

                <div className="space-y-3 border-t border-current/15 pt-3">
                  <p className="text-xs font-bold uppercase tracking-wide opacity-75">
                    Buyer Contact Details
                  </p>
                  {enquiryUnavailableMsg && (
                    <p role="alert" className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-700">
                      {enquiryUnavailableMsg}
                    </p>
                  )}
                  <input
                    type="text"
                    required
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    placeholder="Your Full Name *"
                    style={{
                      backgroundColor: isLight ? '#F8FAFC' : '#050B18',
                      borderColor: isLight ? '#CBD5E1' : '#1E2D47',
                      color: theme.textColor,
                    }}
                    className="h-10 w-full rounded-lg border px-3 text-xs"
                  />
                  <input
                    type="tel"
                    required
                    value={buyerPhone}
                    onChange={(e) => setBuyerPhone(e.target.value)}
                    placeholder="Mobile / WhatsApp Number *"
                    style={{
                      backgroundColor: isLight ? '#F8FAFC' : '#050B18',
                      borderColor: isLight ? '#CBD5E1' : '#1E2D47',
                      color: theme.textColor,
                    }}
                    className="h-10 w-full rounded-lg border px-3 text-xs"
                  />
                  <input
                    type="text"
                    value={buyerBusiness}
                    onChange={(e) => setBuyerBusiness(e.target.value)}
                    placeholder="Firm / Shop Name (Optional)"
                    style={{
                      backgroundColor: isLight ? '#F8FAFC' : '#050B18',
                      borderColor: isLight ? '#CBD5E1' : '#1E2D47',
                      color: theme.textColor,
                    }}
                    className="h-10 w-full rounded-lg border px-3 text-xs"
                  />
                  <textarea
                    rows={2}
                    value={buyerNotes}
                    onChange={(e) => setBuyerNotes(e.target.value)}
                    placeholder="Delivery city, carton notes, or GST request..."
                    style={{
                      backgroundColor: isLight ? '#F8FAFC' : '#050B18',
                      borderColor: isLight ? '#CBD5E1' : '#1E2D47',
                      color: theme.textColor,
                    }}
                    className="w-full rounded-lg border p-2.5 text-xs"
                  />
                  <button
                    type="submit"
                    disabled={isSubmittingEnquiry}
                    style={getPrimaryButtonStyle()}
                    className={`min-h-[42px] w-full text-xs font-bold ${btnRadiusClass}`}
                  >
                    {isSubmittingEnquiry ? "Sending…" : "Submit Storefront Enquiry"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

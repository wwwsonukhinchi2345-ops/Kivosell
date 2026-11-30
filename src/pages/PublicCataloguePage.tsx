import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Package,
  Store,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { KivoSellLogo } from '../components/brand/KivoSellLogo';
import { WhatsAppLogo } from '../components/brand/AuthProviderLogos';
import { formatMoney } from '../components/payments/paymentUtils';
import {
  buildPublicCatalogueUrl,
  buildWhatsAppShareHref,
} from '../services/cataloguesClient';
import {
  DEFAULT_CATALOGUE_SETTINGS,
  applyCatalogueSettingsToProducts,
  fetchPublicCatalogueWithSettings,
  type CatalogueSettingsData,
} from '../services/catalogueSettingsService';
import type { CatalogueItem } from '../types/dashboard';

interface PublicCataloguePageProps {
  slug: string;
  onExit?: () => void;
}

export function PublicCataloguePage({
  slug,
  onExit,
}: PublicCataloguePageProps) {
  const [businessName, setBusinessName] = useState('KivoSell Store');
  const [catalogue, setCatalogue] = useState<CatalogueItem | null>(null);
  const [catalogueSettings, setCatalogueSettings] =
    useState<CatalogueSettingsData>(DEFAULT_CATALOGUE_SETTINGS);
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);
    setCurrentPage(1);

    fetchPublicCatalogueWithSettings(slug)
      .then((res) => {
        if (cancelled) return;
        setBusinessName(res.businessName || 'KivoSell Store');
        setCatalogue(res.catalogue);
        setCatalogueSettings(res.catalogueSettings);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof Error ? err.message : 'Public catalogue not found.'
        );
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  const rawProducts = catalogue?.products ?? [];
  const {
    sortedProducts,
    pagedProducts,
    totalPages,
    currentPage: safePage,
  } = useMemo(
    () =>
      applyCatalogueSettingsToProducts(
        rawProducts,
        catalogueSettings,
        currentPage
      ),
    [rawProducts, catalogueSettings, currentPage]
  );

  const isListLayout = catalogueSettings.catalogueLayout === 'list';
  const showPrices = catalogueSettings.showPrices;
  const showSku = catalogueSettings.showSku;
  const showWhatsappEnquiry = catalogueSettings.whatsappEnquiry;
  const showProductCount = catalogueSettings.displayProductCount;

  const totalCount =
    rawProducts.length > 0 ? rawProducts.length : catalogue?.productCount ?? 0;

  const enquiryHref = catalogue
    ? buildWhatsAppShareHref(
        `Hello ${businessName}, I checked your "${catalogue.name}" catalogue (${buildPublicCatalogueUrl(catalogue)}) and would like to enquire about products.`
      )
    : '#';

  return (
    <div className="min-h-dvh w-full bg-[#050B18] px-4 py-6 text-white sm:px-6 sm:py-8">
      <div className="mx-auto w-full max-w-4xl space-y-6">
        <header className="flex items-center justify-between gap-3 border-b border-[#152544] pb-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <KivoSellLogo size="md" showWordmark={false} />
            <div className="min-w-0">
              <p className="font-display text-base font-bold text-white truncate">
                {businessName}
              </p>
              <p className="text-xs text-[#94A3B8]">Digital Product Catalogue</p>
            </div>
          </div>

          {onExit && (
            <button
              type="button"
              onClick={onExit}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border border-[#1B2E52] bg-[#0D1729] px-3.5 text-xs font-semibold text-[#CBD5E1] hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to App</span>
            </button>
          )}
        </header>

        {isLoading ? (
          <div className="space-y-4">
            <div className="h-36 animate-pulse rounded-3xl border border-[#1B2E52] bg-[#0D1729]/80" />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="h-28 animate-pulse rounded-2xl border border-[#1B2E52] bg-[#0D1729]/80" />
              <div className="h-28 animate-pulse rounded-2xl border border-[#1B2E52] bg-[#0D1729]/80" />
            </div>
          </div>
        ) : error || !catalogue ? (
          <div className="rounded-3xl border border-rose-500/35 bg-[#0D1729] p-8 text-center">
            <AlertCircle
              className="mx-auto h-8 w-8 text-rose-400"
              aria-hidden="true"
            />
            <h1 className="mt-3 font-display text-xl font-bold text-white">
              Catalogue Unavailable
            </h1>
            <p className="mt-1 text-sm text-[#94A3B8]">
              {error || 'This shared catalogue link could not be found.'}
            </p>
          </div>
        ) : (
          <>
            <section className="flex flex-col gap-4 rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <div className="flex min-w-0 items-center gap-4">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#1E355E] bg-[#081020]">
                  {catalogue.coverImage ? (
                    <img
                      src={catalogue.coverImage}
                      alt={catalogue.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <BookOpen
                      className="h-7 w-7 text-[#00C6E8]"
                      aria-hidden="true"
                    />
                  )}
                </div>

                <div className="min-w-0">
                  <h1 className="font-display text-xl sm:text-2xl font-bold text-white truncate">
                    {catalogue.name}
                  </h1>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-xs sm:text-sm tabular-nums text-[#94A3B8]">
                    {showProductCount && (
                      <>
                        <span className="font-semibold text-[#CBD5E1]">
                          {totalCount}{' '}
                          {totalCount === 1 ? 'Product' : 'Products'}
                        </span>
                        <span aria-hidden="true">·</span>
                      </>
                    )}
                    {(catalogue.category || catalogue.categoryHint) && (
                      <>
                        <span>{catalogue.category || catalogue.categoryHint}</span>
                        <span aria-hidden="true">·</span>
                      </>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <Store className="h-3.5 w-3.5 text-[#00C6E8]" aria-hidden="true" />
                      {businessName}
                    </span>
                  </p>
                </div>
              </div>

              {showWhatsappEnquiry && (
                <a
                  href={enquiryHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#16A34A] to-[#22C55E] px-5 text-sm font-semibold text-white shadow-lg transition-all hover:brightness-110"
                >
                  <WhatsAppLogo className="h-4 w-4" innerFill="#16A34A" />
                  <span>Enquire on WhatsApp</span>
                </a>
              )}
            </section>

            <section aria-label="Catalogue products" className="space-y-3">
              <h2 className="font-display text-base font-bold text-white">
                {showProductCount ? `Products (${totalCount})` : 'Products'}
              </h2>

              {sortedProducts.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#1E355E] bg-[#0D1729]/75 px-5 py-10 text-center">
                  <Package
                    className="mx-auto h-7 w-7 text-[#00C6E8]"
                    aria-hidden="true"
                  />
                  <p className="mt-2.5 text-sm font-semibold text-white">
                    No itemized products listed yet
                  </p>
                  <p className="mt-1 text-xs text-[#94A3B8]">
                    {showWhatsappEnquiry
                      ? `Tap Enquire on WhatsApp above to request details and pricing from ${businessName}.`
                      : `Check back soon for itemized product updates from ${businessName}.`}
                  </p>
                </div>
              ) : (
                <>
                  <div
                    data-layout={catalogueSettings.catalogueLayout}
                    className={
                      isListLayout
                        ? 'flex flex-col gap-3'
                        : 'grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3'
                    }
                  >
                    {pagedProducts.map((product) => {
                      const currencyCode = product.currency || 'INR';
                      const formattedPrice = formatMoney(
                        product.price,
                        currencyCode
                      );
                      const productEnquiryText = showPrices
                        ? `Hello ${businessName}, I am interested in "${product.name}" (${formattedPrice}) from your "${catalogue.name}" catalogue.`
                        : `Hello ${businessName}, I am interested in "${product.name}" from your "${catalogue.name}" catalogue.`;

                      return (
                        <article
                          key={product.id}
                          className={
                            isListLayout
                              ? 'flex flex-col overflow-hidden rounded-2xl border border-[#1B2E52] bg-[#0D1729]/95 sm:flex-row'
                              : 'flex flex-col overflow-hidden rounded-2xl border border-[#1B2E52] bg-[#0D1729]/95'
                          }
                        >
                          <div
                            className={
                              isListLayout
                                ? 'flex h-40 w-full shrink-0 items-center justify-center bg-[#081020] sm:h-auto sm:w-40'
                                : 'flex h-44 w-full items-center justify-center bg-[#081020]'
                            }
                          >
                            {product.image ? (
                              <img
                                src={product.image}
                                alt={product.name}
                                referrerPolicy="no-referrer"
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <Package
                                className="h-8 w-8 text-[#1E3A6E]"
                                aria-hidden="true"
                              />
                            )}
                          </div>
                          <div className="flex flex-1 flex-col justify-between p-4">
                            <div>
                              {showSku && product.sku && (
                                <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                                  SKU: {product.sku}
                                </p>
                              )}
                              <h3 className="text-sm sm:text-base font-semibold text-white">
                                {product.name}
                              </h3>
                              {showPrices && (
                                <p className="mt-1 font-display text-lg font-bold tabular-nums text-[#00C6E8]">
                                  {formattedPrice}
                                </p>
                              )}
                            </div>

                            {showWhatsappEnquiry && (
                              <a
                                href={buildWhatsAppShareHref(productEnquiryText)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={
                                  isListLayout
                                    ? 'mt-3 inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-[#1E355E] bg-[#081020] px-4 text-xs font-semibold text-white transition-colors hover:border-[#00C6E8]/60 hover:text-[#00C6E8] sm:w-auto sm:self-start'
                                    : 'mt-3 inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-[#1E355E] bg-[#081020] px-3 text-xs font-semibold text-white transition-colors hover:border-[#00C6E8]/60 hover:text-[#00C6E8]'
                                }
                              >
                                <WhatsAppLogo
                                  className="h-3.5 w-3.5"
                                  innerFill="#081020"
                                />
                                <span>Enquire Item</span>
                              </a>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>

                  {totalPages > 1 && (
                    <div className="flex items-center justify-between gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() =>
                          setCurrentPage((prev) => Math.max(1, prev - 1))
                        }
                        disabled={safePage <= 1}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#1B2E52] bg-[#0D1729] px-3.5 text-xs font-semibold text-white hover:border-[#00C6E8]/60 disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                        <span>Previous</span>
                      </button>

                      <span className="text-xs font-medium tabular-nums text-[#94A3B8]">
                        Page {safePage} of {totalPages}
                      </span>

                      <button
                        type="button"
                        onClick={() =>
                          setCurrentPage((prev) =>
                            Math.min(totalPages, prev + 1)
                          )
                        }
                        disabled={safePage >= totalPages}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#1B2E52] bg-[#0D1729] px-3.5 text-xs font-semibold text-white hover:border-[#00C6E8]/60 disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        <span>Next</span>
                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}

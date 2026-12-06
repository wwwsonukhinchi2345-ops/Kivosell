import { useEffect, useState } from 'react';
import { AlertCircle, LoaderCircle, Store } from 'lucide-react';
import type { StoreBuilderConfig } from '../types/storeBuilder';
import { getSupabaseClient } from '../lib/supabase';
import { PublicStorefrontView } from '../components/portal/store/PublicStorefrontView';
import type { Catalogue, Product } from '../types/portal';
import { mapDbProductToPortalProduct, mapDbProductToCatalogueProduct } from '../services/supabaseCataloguesService';
import { formatCatalogueDate } from '../utils/catalogueStorage';

interface PublicStorefrontPageProps {
  slug: string;
}

function isStoreConfig(value: unknown): value is StoreBuilderConfig {
  if (!value || typeof value !== 'object') return false;
  const config = value as Partial<StoreBuilderConfig>;
  return Boolean(
    config.profile && config.domain && config.theme &&
    Array.isArray(config.homepageSections) &&
    config.catalogueDisplay && config.productDisplay &&
    Array.isArray(config.navigationMenu) && config.footer &&
    Array.isArray(config.pages) && config.seo
  );
}

export function PublicStorefrontPage({ slug }: PublicStorefrontPageProps) {
  const [config, setConfig] = useState<StoreBuilderConfig | null>(null);
  const [catalogues, setCatalogues] = useState<Catalogue[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError('');
      const supabase = await getSupabaseClient();
      if (!supabase) {
        if (!cancelled) {
          setError('Store website is temporarily unavailable. Please try again later.');
          setLoading(false);
        }
        return;
      }
      const result = await supabase
        .from('public_storefront_settings')
        .select('company_id, published_config')
        .eq('public_slug', slug)
        .eq('is_published', true)
        .maybeSingle();
      if (cancelled) return;
      if (result.error || !result.data || !isStoreConfig(result.data.published_config)) {
        setError('This store does not exist or is not published yet.');
        setLoading(false);
        return;
      }

      const companyId = result.data.company_id;
      const catalogueResult = await supabase.from('catalogues')
        .select('id, user_id, company_id, title, created_at, updated_at, is_published')
        .eq('company_id', companyId)
        .eq('is_published', true)
        .order('created_at', { ascending: false });
      if (cancelled) return;
      if (catalogueResult.error) {
        setError('Store catalogues are temporarily unavailable. Please try again later.');
        setLoading(false);
        return;
      }

      const catalogueRows = catalogueResult.data ?? [];
      const catalogueIds = catalogueRows.map((row) => String(row.id));
      let links: Array<{ catalogue_id: string | number; product_id: string | number }> = [];
      if (catalogueIds.length) {
        const linkResult = await supabase.from('catalogue_products')
          .select('catalogue_id, product_id')
          .in('catalogue_id', catalogueIds);
        if (cancelled) return;
        if (linkResult.error) {
          setError('Store products are temporarily unavailable. Please try again later.');
          setLoading(false);
          return;
        }
        links = linkResult.data ?? [];
      }

      // Fetch only products linked to this merchant's published catalogues.
      // The public RLS policy also permits products from other published stores,
      // so an unfiltered products query would unnecessarily expose their rows.
      const linkedProductIds = [...new Set(links.map((link) => String(link.product_id)))];
      const productResult = linkedProductIds.length
        ? await supabase.from('products')
            .select('id, user_id, product_name, description, sku, price, currency, image_path, image_url, created_at, updated_at')
            .in('id', linkedProductIds)
            .order('created_at', { ascending: false })
        : { data: [], error: null };
      if (cancelled) return;
      if (productResult.error) {
        setError('Store products are temporarily unavailable. Please try again later.');
        setLoading(false);
        return;
      }

      const productRows = productResult.data ?? [];
      const productById = new Map(productRows.map((row) => [String(row.id), row]));
      const productIdsByCatalogue = new Map<string, string[]>();
      const catalogueIdsByProduct = new Map<string, string[]>();
      for (const link of links) {
        const cid = String(link.catalogue_id);
        const pid = String(link.product_id);
        if (!productById.has(pid)) continue;
        const pids = productIdsByCatalogue.get(cid) ?? [];
        if (!pids.includes(pid)) pids.push(pid);
        productIdsByCatalogue.set(cid, pids);
        const cids = catalogueIdsByProduct.get(pid) ?? [];
        if (!cids.includes(cid)) cids.push(cid);
        catalogueIdsByProduct.set(pid, cids);
      }

      const mappedProducts = productRows.map((row) =>
        mapDbProductToPortalProduct(supabase, row as never, catalogueIdsByProduct.get(String(row.id)) ?? [])
      );
      const mappedCatalogues: Catalogue[] = catalogueRows.map((row) => {
        const linked = (productIdsByCatalogue.get(String(row.id)) ?? [])
          .map((id) => productById.get(id))
          .filter((row): row is NonNullable<typeof row> => Boolean(row))
          .map((row) => mapDbProductToCatalogueProduct(supabase, row as never));
        const created = row.created_at ? new Date(row.created_at) : new Date();
        return {
          id: String(row.id), name: row.title || 'Untitled Catalogue',
          description: '', coverImage: linked.find((p) => p.image)?.image,
          createdAt: formatCatalogueDate(created), lastOpenedDate: formatCatalogueDate(row.updated_at ? new Date(row.updated_at) : created),
          productCount: linked.length, visitorCount: 0, enquiryCount: 0,
          visibility: 'published', isPublishedToHomepage: true, products: linked,
        };
      });

      setConfig(result.data.published_config);
      setCatalogues(mappedCatalogues);
      setProducts(mappedProducts);
      setLoading(false);
    }
    void load();
    return () => { cancelled = true; };
  }, [slug]);

  if (loading) {
    return <main className="grid min-h-dvh place-items-center bg-slate-950 text-white">
      <div className="flex items-center gap-3 text-sm"><LoaderCircle className="h-5 w-5 animate-spin" />Loading store…</div>
    </main>;
  }

  if (error || !config) {
    return <main className="grid min-h-dvh place-items-center bg-slate-950 px-5 text-white">
      <div className="max-w-md text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-slate-400" />
        <h1 className="mt-4 text-xl font-bold">Store unavailable</h1>
        <p className="mt-2 text-sm text-slate-400">{error || 'This store is not available.'}</p>
        <a href="https://kivosell.store" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold"><Store className="h-4 w-4" />KivoSell</a>
      </div>
    </main>;
  }

  const submitEnquiry = async (enquiry: import('../types/storeBuilder').StoreEnquiryRecord & {
    items: Array<{ productId: string; quantity: number; variantName?: string }>;
  }): Promise<string> => {
    const supabase = await getSupabaseClient();
    if (!supabase) throw new Error('Enquiry service is temporarily unavailable. Please contact the store directly.');
    const { data, error } = await supabase.functions.invoke('submit-store-enquiry', {
      body: {
        slug, customer_name: enquiry.customerName, customer_phone: enquiry.customerPhone,
        business_name: enquiry.businessName || '', notes: enquiry.notes,
        items: enquiry.items.map((item) => ({ product_id: item.productId, quantity: item.quantity, variant_name: item.variantName || '' })),
      },
    });
    if (error || !data?.ok || typeof data.reference !== 'string') {
      throw new Error(data?.error || error?.message || 'Your enquiry could not be sent. Please contact the store directly.');
    }
    return data.reference;
  };

  return <PublicStorefrontView config={config} catalogues={catalogues} products={products} isPublished onSubmitPublicEnquiry={submitEnquiry} />;
}

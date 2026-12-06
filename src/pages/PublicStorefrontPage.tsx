import { useEffect, useState } from 'react';
import { AlertCircle, LoaderCircle, Store } from 'lucide-react';
import type { StoreBuilderConfig } from '../types/storeBuilder';
import { getSupabaseClient } from '../lib/supabase';
import { PublicStorefrontView } from '../components/portal/store/PublicStorefrontView';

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
        .select('published_config')
        .eq('public_slug', slug)
        .eq('is_published', true)
        .maybeSingle();
      if (cancelled) return;
      if (result.error || !result.data || !isStoreConfig(result.data.published_config)) {
        setError('This store does not exist or is not published yet.');
      } else {
        setConfig(result.data.published_config);
      }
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

  return <PublicStorefrontView config={config} catalogues={[]} products={[]} isPublished />;
}

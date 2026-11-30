import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export interface SupabasePublicConfig {
  url: string;
  publishableKey: string;
}

const PRIVATE_OR_LOOPBACK_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\.\d+\.\d+\.\d+$/,
  /^10\.\d+\.\d+\.\d+$/,
  /^192\.168\.\d+\.\d+$/,
  /^172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+$/,
  /^169\.254\.\d+\.\d+$/,
  /^0\.0\.0\.0$/,
  /^\[?::1\]?$/,
];

function isSafeHttpsSupabaseUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    if (
      PRIVATE_OR_LOOPBACK_HOST_PATTERNS.some((pattern) =>
        pattern.test(parsed.hostname)
      )
    ) {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

function isDisallowedSecretKey(rawKey: string): boolean {
  const trimmed = rawKey.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('sb_secret_')) return true;

  // Inspect legacy JWT payload role without trusting unverified claims;
  // only used to refuse accidentally pasting a service_role key in the browser.
  const parts = trimmed.split('.');
  if (parts.length === 3) {
    try {
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
      const json = atob(padded);
      const payload = JSON.parse(json) as { role?: string };
      if (payload.role === 'service_role') {
        return true;
      }
    } catch {
      // Non-JWT publishable key or opaque token; ignore
    }
  }
  return false;
}

function readViteSupabaseEnvConfig(): SupabasePublicConfig | null {
  const viteUrl = (import.meta.env?.VITE_SUPABASE_URL ?? '').trim();
  const viteKey = (import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY ?? '').trim();

  const origin = isSafeHttpsSupabaseUrl(viteUrl);
  if (!origin || isDisallowedSecretKey(viteKey)) {
    return null;
  }

  return {
    url: origin,
    publishableKey: viteKey,
  };
}

let cachedClient: SupabaseClient | null = null;
let cachedConfigKey: string | null = null;
let pendingInitPromise: Promise<SupabaseClient | null> | null = null;
let cachedPublicAppOrigin: string | null = null;

function readVitePublicAppOrigin(): string | null {
  const viteAppUrl = (import.meta.env?.VITE_APP_URL ?? '').trim();
  return isSafeHttpsSupabaseUrl(viteAppUrl);
}

function isLocalBrowserHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  return (
    lower === 'localhost' ||
    lower === '127.0.0.1' ||
    lower === '0.0.0.0' ||
    lower === '::1' ||
    lower === '[::1]'
  );
}

/**
 * Returns the public origin to use in Supabase Auth redirect URLs.
 * Prefers the active non-local HTTPS browser origin (e.g. deployed / preview URL
 * on desktop or mobile), falling back to configured APP_URL / VITE_APP_URL when
 * running behind a local proxy so redirect URLs never hardcode localhost:3000.
 */
export function getPublicAppOrigin(): string | undefined {
  const viteOrigin = readVitePublicAppOrigin();
  if (viteOrigin) {
    cachedPublicAppOrigin = viteOrigin;
  }

  if (typeof window === 'undefined') {
    return cachedPublicAppOrigin ?? undefined;
  }

  const browserOrigin = window.location.origin;
  if (!isLocalBrowserHostname(window.location.hostname)) {
    return browserOrigin;
  }

  return cachedPublicAppOrigin ?? undefined;
}

export async function resolvePublicAppOrigin(): Promise<string | undefined> {
  const immediate = getPublicAppOrigin();
  if (immediate) {
    return immediate;
  }

  await resolveSupabasePublicConfig();
  const afterConfig = getPublicAppOrigin();
  if (afterConfig) {
    return afterConfig;
  }

  if (typeof window === 'undefined') {
    return undefined;
  }

  try {
    const response = await fetch('/api/supabase/public-config');
    if (response.ok) {
      const payload = (await response.json()) as { appUrl?: string | null };
      if (payload.appUrl) {
        const safeAppOrigin = isSafeHttpsSupabaseUrl(payload.appUrl);
        if (safeAppOrigin) {
          cachedPublicAppOrigin = safeAppOrigin;
        }
      }
    }
  } catch {
    // ignore network error resolving public config
  }

  return getPublicAppOrigin();
}

function buildClientFromConfig(config: SupabasePublicConfig): SupabaseClient {
  const nextKey = `${config.url}::${config.publishableKey.slice(0, 12)}::${config.publishableKey.length}`;
  if (cachedClient && cachedConfigKey === nextKey) {
    return cachedClient;
  }

  cachedClient = createClient(config.url, config.publishableKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
  cachedConfigKey = nextKey;
  return cachedClient;
}

/**
 * Resolves public Supabase config from Vite build-time env (`VITE_SUPABASE_*`)
 * first, and falls back to the server runtime endpoint (`/api/supabase/public-config`)
 * when AI Studio Secrets are injected into the Node environment.
 */
export async function resolveSupabasePublicConfig(): Promise<SupabasePublicConfig | null> {
  const viteConfig = readViteSupabaseEnvConfig();
  if (viteConfig) {
    return viteConfig;
  }

  if (typeof window === 'undefined') {
    return null;
  }

  try {
    const response = await fetch('/api/supabase/public-config');
    if (!response.ok) return null;

    const payload = (await response.json()) as {
      configured?: boolean;
      url?: string | null;
      publishableKey?: string | null;
      appUrl?: string | null;
    };

    if (payload.appUrl) {
      const safeAppOrigin = isSafeHttpsSupabaseUrl(payload.appUrl);
      if (safeAppOrigin) {
        cachedPublicAppOrigin = safeAppOrigin;
      }
    }

    if (!payload.configured || !payload.url || !payload.publishableKey) {
      return null;
    }

    const origin = isSafeHttpsSupabaseUrl(payload.url);
    if (!origin || isDisallowedSecretKey(payload.publishableKey)) {
      return null;
    }

    return {
      url: origin,
      publishableKey: payload.publishableKey.trim(),
    };
  } catch {
    return null;
  }
}

/**
 * Returns the reusable frontend Supabase client (lazy-initialized once).
 * Returns null when Supabase URL / Publishable Key are not configured.
 */
export async function getSupabaseClient(): Promise<SupabaseClient | null> {
  const viteConfig = readViteSupabaseEnvConfig();
  if (viteConfig) {
    if (!cachedPublicAppOrigin && typeof window !== 'undefined') {
      // Opportunistically resolve APP_URL in case browser is on a local dev proxy
      if (isLocalBrowserHostname(window.location.hostname)) {
        void resolveSupabasePublicConfig();
      }
    }
    return buildClientFromConfig(viteConfig);
  }

  if (cachedClient) {
    return cachedClient;
  }

  if (!pendingInitPromise) {
    pendingInitPromise = resolveSupabasePublicConfig()
      .then((config) => {
        if (!config) return null;
        return buildClientFromConfig(config);
      })
      .finally(() => {
        pendingInitPromise = null;
      });
  }

  return pendingInitPromise;
}

export function getCachedSupabaseClient(): SupabaseClient | null {
  const viteConfig = readViteSupabaseEnvConfig();
  if (viteConfig) {
    return buildClientFromConfig(viteConfig);
  }
  return cachedClient;
}

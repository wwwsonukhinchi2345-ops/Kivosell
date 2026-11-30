import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export interface SupabaseEnvConfig {
  url: string;
  publishableKey: string;
  host: string;
}

export interface SupabaseConnectionResult {
  configured: boolean;
  connected: boolean;
  host: string | null;
  message: string;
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

export function isValidSupabaseUrl(rawUrl: string): URL | null {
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
    return parsed;
  } catch {
    return null;
  }
}

export function readSupabaseEnvConfig(): SupabaseEnvConfig | null {
  const rawUrl = (
    process.env.SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    ''
  ).trim();
  const rawKey = (
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    ''
  ).trim();

  if (!rawUrl || !rawKey) return null;
  const parsedUrl = isValidSupabaseUrl(rawUrl);
  if (!parsedUrl) return null;

  return {
    url: `${parsedUrl.origin}`,
    publishableKey: rawKey,
    host: parsedUrl.hostname,
  };
}

let cachedClient: { cacheKey: string; client: SupabaseClient } | null = null;

export function getSupabaseServerClient(): SupabaseClient | null {
  const config = readSupabaseEnvConfig();
  if (!config) return null;

  const nextCacheKey = `${config.url}::${config.publishableKey.slice(0, 12)}::${config.publishableKey.length}`;
  if (cachedClient && cachedClient.cacheKey === nextCacheKey) {
    return cachedClient.client;
  }

  const client = createClient(config.url, config.publishableKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  cachedClient = { cacheKey: nextCacheKey, client };
  return client;
}

export function readPublicAppUrl(): string | null {
  const candidates = [
    process.env.APP_URL,
    process.env.VITE_APP_URL,
    process.env.PUBLIC_APP_URL,
  ];
  for (const raw of candidates) {
    if (!raw) continue;
    const trimmed = raw.trim();
    if (!trimmed || trimmed === 'MY_APP_URL') continue;
    const parsed = isValidSupabaseUrl(trimmed);
    if (parsed) {
      return parsed.origin;
    }
  }
  return null;
}

export function getSupabaseStatusSummary(): {
  configured: boolean;
  host: string | null;
} {
  const config = readSupabaseEnvConfig();
  return {
    configured: Boolean(config),
    host: config ? config.host : null,
  };
}

export async function verifySupabaseConnection(): Promise<SupabaseConnectionResult> {
  const rawUrl = (
    process.env.SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    ''
  ).trim();
  const rawKey = (
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    ''
  ).trim();

  if (!rawUrl || !rawKey) {
    return {
      configured: false,
      connected: false,
      host: null,
      message:
        'SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY are not configured yet.',
    };
  }

  const parsedUrl = isValidSupabaseUrl(rawUrl);
  if (!parsedUrl) {
    return {
      configured: false,
      connected: false,
      host: null,
      message:
        'SUPABASE_URL must be a valid public HTTPS Supabase project URL.',
    };
  }

  const client = getSupabaseServerClient();
  if (!client) {
    return {
      configured: false,
      connected: false,
      host: parsedUrl.hostname,
      message: 'Failed to initialize Supabase client.',
    };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);

    const headers: Record<string, string> = {
      apikey: rawKey,
    };
    if (rawKey.split('.').length === 3) {
      headers.Authorization = `Bearer ${rawKey}`;
    }

    const response = await fetch(`${parsedUrl.origin}/auth/v1/settings`, {
      method: 'GET',
      headers,
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!response.ok) {
      return {
        configured: true,
        connected: false,
        host: parsedUrl.hostname,
        message: `Supabase responded with status ${response.status}. Verify your project URL and publishable key.`,
      };
    }

    return {
      configured: true,
      connected: true,
      host: parsedUrl.hostname,
      message: 'Connected to Supabase project successfully.',
    };
  } catch {
    return {
      configured: true,
      connected: false,
      host: parsedUrl.hostname,
      message:
        'Could not reach Supabase project endpoint. Check network connectivity and project URL.',
    };
  }
}

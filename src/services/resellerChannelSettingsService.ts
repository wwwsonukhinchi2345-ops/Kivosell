import { getSupabaseClient } from '../lib/supabase';
import { fetchOwnCompany } from './companiesService';

export const RESELLER_CHANNEL_SETTINGS_TABLE = 'reseller_channel_settings';

export interface ResellerChannelSettingsData {
  isEnabled: boolean;
  autoApproveRequests: boolean;
  defaultResellerMargin: number;
}

export const DEFAULT_RESELLER_CHANNEL_SETTINGS: ResellerChannelSettingsData = {
  isEnabled: false,
  autoApproveRequests: false,
  defaultResellerMargin: 12,
};

export interface ResellerChannelSettingsRow {
  company_id: number;
  owner_user_id: string;
  is_enabled: boolean;
  auto_approve_requests: boolean;
  default_reseller_margin: number;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface FetchResellerChannelSettingsResult {
  ok: boolean;
  settings: ResellerChannelSettingsData;
  companyId?: number;
  ownerUserId?: string;
  exists?: boolean;
  unauthenticated?: boolean;
  notConfigured?: boolean;
  error?: string;
}

export interface SaveResellerChannelSettingsResult {
  ok: boolean;
  settings: ResellerChannelSettingsData;
  companyId?: number;
  ownerUserId?: string;
  error?: string;
}

function normalizeMarginValue(
  raw: unknown,
  fallback: number = DEFAULT_RESELLER_CHANNEL_SETTINGS.defaultResellerMargin
): number {
  const num = Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(80, Math.max(0, Math.round(num * 100) / 100));
}

function mapRowToResellerSettings(
  row: ResellerChannelSettingsRow | null
): ResellerChannelSettingsData {
  if (!row) {
    return { ...DEFAULT_RESELLER_CHANNEL_SETTINGS };
  }
  return {
    isEnabled: Boolean(row.is_enabled),
    autoApproveRequests: Boolean(row.auto_approve_requests),
    defaultResellerMargin: normalizeMarginValue(row.default_reseller_margin),
  };
}

function isMissingUpdatedAtColumnError(error: {
  code?: string;
  message?: string;
} | null): boolean {
  if (!error) return false;
  const msg = (error.message ?? '').toLowerCase();
  return (
    msg.includes('updated_at') &&
    (msg.includes('column') || msg.includes('schema cache'))
  );
}

/**
 * Loads `public.reseller_channel_settings` for the authenticated user's own company.
 * Company ownership (`company_id` and `owner_user_id`) is resolved strictly from
 * `fetchOwnCompany()` + authenticated Supabase Auth user.
 */
export async function fetchOwnResellerChannelSettings(): Promise<FetchResellerChannelSettingsResult> {
  const supabase = await getSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      settings: { ...DEFAULT_RESELLER_CHANNEL_SETTINGS },
      notConfigured: true,
      error:
        'Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.',
    };
  }

  const companyRes = await fetchOwnCompany();
  if (!companyRes.ok) {
    return {
      ok: false,
      settings: { ...DEFAULT_RESELLER_CHANNEL_SETTINGS },
      unauthenticated: companyRes.unauthenticated,
      notConfigured: companyRes.notConfigured,
      error:
        companyRes.error ||
        'Please sign in with your Supabase account to load reseller channel settings.',
    };
  }

  const company = companyRes.company;
  const authUser = companyRes.user;
  if (!company || !authUser) {
    return {
      ok: false,
      settings: { ...DEFAULT_RESELLER_CHANNEL_SETTINGS },
      error:
        'No Company Profile found for your account. Please save your company profile first.',
    };
  }

  if (company.user_id !== authUser.id) {
    return {
      ok: false,
      settings: { ...DEFAULT_RESELLER_CHANNEL_SETTINGS },
      error: 'Unable to verify company ownership for reseller channel settings.',
    };
  }

  const { data, error } = await supabase
    .from(RESELLER_CHANNEL_SETTINGS_TABLE)
    .select(
      'company_id, owner_user_id, is_enabled, auto_approve_requests, default_reseller_margin'
    )
    .eq('company_id', company.id)
    .maybeSingle();

  if (error) {
    return {
      ok: false,
      settings: { ...DEFAULT_RESELLER_CHANNEL_SETTINGS },
      companyId: company.id,
      ownerUserId: company.user_id,
      error:
        error.message ||
        'Unable to load reseller channel settings from Supabase.',
    };
  }

  const row = (data as unknown as ResellerChannelSettingsRow | null) ?? null;
  return {
    ok: true,
    settings: mapRowToResellerSettings(row),
    companyId: company.id,
    ownerUserId: company.user_id,
    exists: Boolean(row),
  };
}

/**
 * Upserts `public.reseller_channel_settings` for the authenticated user's verified
 * company (`company_id`, `owner_user_id`). Never trusts browser-supplied IDs.
 */
export async function saveOwnResellerChannelSettings(input: {
  isEnabled: boolean;
  autoApproveRequests: boolean;
  defaultResellerMargin: number | string;
}): Promise<SaveResellerChannelSettingsResult> {
  const rawMargin =
    typeof input.defaultResellerMargin === 'string'
      ? input.defaultResellerMargin.trim()
      : String(input.defaultResellerMargin);
  const parsedMargin = rawMargin === '' ? NaN : Number(rawMargin);

  if (!Number.isFinite(parsedMargin) || parsedMargin < 0 || parsedMargin > 80) {
    return {
      ok: false,
      settings: {
        isEnabled: Boolean(input.isEnabled),
        autoApproveRequests: Boolean(input.autoApproveRequests),
        defaultResellerMargin: Number.isFinite(parsedMargin)
          ? parsedMargin
          : DEFAULT_RESELLER_CHANNEL_SETTINGS.defaultResellerMargin,
      },
      error: 'Default reseller margin must be a number between 0 and 80.',
    };
  }

  const normalizedMargin = Math.round(parsedMargin * 100) / 100;

  const supabase = await getSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      settings: {
        isEnabled: Boolean(input.isEnabled),
        autoApproveRequests: Boolean(input.autoApproveRequests),
        defaultResellerMargin: normalizedMargin,
      },
      error:
        'Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.',
    };
  }

  const companyRes = await fetchOwnCompany();
  if (!companyRes.ok) {
    return {
      ok: false,
      settings: {
        isEnabled: Boolean(input.isEnabled),
        autoApproveRequests: Boolean(input.autoApproveRequests),
        defaultResellerMargin: normalizedMargin,
      },
      error:
        companyRes.error ||
        'Authentication required to save reseller channel settings.',
    };
  }

  const company = companyRes.company;
  const authUser = companyRes.user;
  if (!company || !authUser) {
    return {
      ok: false,
      settings: {
        isEnabled: Boolean(input.isEnabled),
        autoApproveRequests: Boolean(input.autoApproveRequests),
        defaultResellerMargin: normalizedMargin,
      },
      error:
        'No Company Profile found for your account. Please save your company profile first.',
    };
  }

  if (company.user_id !== authUser.id) {
    return {
      ok: false,
      settings: {
        isEnabled: Boolean(input.isEnabled),
        autoApproveRequests: Boolean(input.autoApproveRequests),
        defaultResellerMargin: normalizedMargin,
      },
      error: 'Only the verified company owner can update reseller channel settings.',
    };
  }

  const basePayload = {
    company_id: company.id,
    owner_user_id: company.user_id,
    is_enabled: Boolean(input.isEnabled),
    auto_approve_requests: Boolean(input.autoApproveRequests),
    default_reseller_margin: normalizedMargin,
  };

  let upsertRes = await supabase
    .from(RESELLER_CHANNEL_SETTINGS_TABLE)
    .upsert(
      {
        ...basePayload,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'company_id' }
    )
    .select(
      'company_id, owner_user_id, is_enabled, auto_approve_requests, default_reseller_margin'
    )
    .single();

  if (upsertRes.error && isMissingUpdatedAtColumnError(upsertRes.error)) {
    upsertRes = await supabase
      .from(RESELLER_CHANNEL_SETTINGS_TABLE)
      .upsert(basePayload, { onConflict: 'company_id' })
      .select(
        'company_id, owner_user_id, is_enabled, auto_approve_requests, default_reseller_margin'
      )
      .single();
  }

  if (upsertRes.error || !upsertRes.data) {
    return {
      ok: false,
      settings: {
        isEnabled: Boolean(input.isEnabled),
        autoApproveRequests: Boolean(input.autoApproveRequests),
        defaultResellerMargin: normalizedMargin,
      },
      companyId: company.id,
      ownerUserId: company.user_id,
      error:
        upsertRes.error?.message ||
        'Unable to save reseller channel settings to Supabase.',
    };
  }

  const savedRow = upsertRes.data as unknown as ResellerChannelSettingsRow;
  return {
    ok: true,
    settings: mapRowToResellerSettings(savedRow),
    companyId: company.id,
    ownerUserId: company.user_id,
  };
}

import { getSupabaseClient } from '../lib/supabase';
import { resolveAccessibleCompanyWorkspaces } from './teamAccessService';

export interface FacebookPixelSettings {
  pixelId: string;
  trackViewContent: boolean;
  trackAddToCart: boolean;
  trackPurchase: boolean;
}

export interface FacebookPixelSettingsResult {
  ok: boolean;
  settings: FacebookPixelSettings;
  error?: string;
}

const DEFAULT_SETTINGS: FacebookPixelSettings = {
  pixelId: '',
  trackViewContent: true,
  trackAddToCart: true,
  trackPurchase: true,
};

async function getOwnerContext() {
  const supabase = await getSupabaseClient();
  if (!supabase) return { error: 'Supabase client is not configured.' } as const;
  const access = await resolveAccessibleCompanyWorkspaces();
  if (!access.ok || !access.userId) return { error: access.error || 'Please sign in.' } as const;
  if (!access.activeWorkspace) return { error: 'No company profile found.' } as const;
  if (!access.activeWorkspace.isOwner) return { error: 'Only the company owner can manage Facebook Pixel settings.' } as const;
  return { supabase, companyId: access.activeWorkspace.companyId, userId: access.userId };
}

function mapSettings(row: {
  pixel_id: string | null;
  track_view_content: boolean;
  track_add_to_cart: boolean;
  track_purchase: boolean;
}): FacebookPixelSettings {
  return {
    pixelId: row.pixel_id ?? '',
    trackViewContent: Boolean(row.track_view_content),
    trackAddToCart: Boolean(row.track_add_to_cart),
    trackPurchase: Boolean(row.track_purchase),
  };
}

export async function fetchOwnFacebookPixelSettings(): Promise<FacebookPixelSettingsResult> {
  const ctx = await getOwnerContext();
  if ('error' in ctx) return { ok: false, settings: DEFAULT_SETTINGS, error: ctx.error };
  const { data, error } = await ctx.supabase
    .from('facebook_pixel_settings')
    .select('pixel_id, track_view_content, track_add_to_cart, track_purchase')
    .eq('company_id', ctx.companyId)
    .eq('user_id', ctx.userId)
    .maybeSingle();
  if (error) return { ok: false, settings: DEFAULT_SETTINGS, error: error.message };
  return { ok: true, settings: data ? mapSettings(data) : DEFAULT_SETTINGS };
}

export async function saveOwnFacebookPixelSettings(input: FacebookPixelSettings): Promise<FacebookPixelSettingsResult> {
  const ctx = await getOwnerContext();
  if ('error' in ctx) return { ok: false, settings: DEFAULT_SETTINGS, error: ctx.error };

  const pixelId = input.pixelId.trim();
  if (pixelId && !/^\d{5,30}$/.test(pixelId)) {
    return { ok: false, settings: input, error: 'Enter a valid numeric Meta Pixel ID (5–30 digits).' };
  }

  const payload = {
    company_id: ctx.companyId,
    user_id: ctx.userId,
    pixel_id: pixelId || null,
    is_enabled: Boolean(pixelId),
    track_view_content: input.trackViewContent,
    track_add_to_cart: input.trackAddToCart,
    track_purchase: input.trackPurchase,
    updated_at: new Date().toISOString(),
  };

  const { error } = await ctx.supabase
    .from('facebook_pixel_settings')
    .upsert(payload, { onConflict: 'company_id' });
  if (error) return { ok: false, settings: input, error: error.message };
  return fetchOwnFacebookPixelSettings();
}

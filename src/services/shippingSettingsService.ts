import { getSupabaseClient } from '../lib/supabase';
import { resolveAccessibleCompanyWorkspaces } from './teamAccessService';

export interface ShippingSettings {
  mode: 'free' | 'flat' | 'threshold';
  flatFee: string;
  freeThreshold: string;
}

export interface ShippingSettingsResult {
  ok: boolean;
  settings: ShippingSettings;
  error?: string;
}

const DEFAULT_SETTINGS: ShippingSettings = {
  mode: 'free',
  flatFee: '0',
  freeThreshold: '1000',
};

async function getOwnerContext() {
  const supabase = await getSupabaseClient();
  if (!supabase) return { error: 'Supabase client is not configured.' } as const;
  const access = await resolveAccessibleCompanyWorkspaces();
  if (!access.ok || !access.userId) return { error: access.error || 'Please sign in.' } as const;
  if (!access.activeWorkspace) return { error: 'No company profile found.' } as const;
  if (!access.activeWorkspace.isOwner) return { error: 'Only the company owner can manage shipping settings.' } as const;
  return { supabase, companyId: access.activeWorkspace.companyId, userId: access.userId };
}

function mapRule(row: { shipping_fee: number | string; free_shipping_min_order: number | string | null }): ShippingSettings {
  const fee = Number(row.shipping_fee);
  const threshold = row.free_shipping_min_order == null ? null : Number(row.free_shipping_min_order);
  if (fee === 0 && threshold == null) return { mode: 'free', flatFee: '0', freeThreshold: DEFAULT_SETTINGS.freeThreshold };
  if (threshold != null) return { mode: 'threshold', flatFee: String(fee), freeThreshold: String(threshold) };
  return { mode: 'flat', flatFee: String(fee), freeThreshold: DEFAULT_SETTINGS.freeThreshold };
}

export async function fetchOwnShippingSettings(): Promise<ShippingSettingsResult> {
  const ctx = await getOwnerContext();
  if ('error' in ctx) return { ok: false, settings: DEFAULT_SETTINGS, error: ctx.error };
  const { data, error } = await ctx.supabase
    .from('shipping_rules')
    .select('id, shipping_fee, free_shipping_min_order')
    .eq('company_id', ctx.companyId)
    .eq('user_id', ctx.userId)
    .eq('rule_name', 'Default Shipping')
    .eq('country_code', 'IN')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) return { ok: false, settings: DEFAULT_SETTINGS, error: error.message };
  return { ok: true, settings: data ? mapRule(data) : DEFAULT_SETTINGS };
}

export async function saveOwnShippingSettings(input: ShippingSettings): Promise<ShippingSettingsResult> {
  const ctx = await getOwnerContext();
  if ('error' in ctx) return { ok: false, settings: DEFAULT_SETTINGS, error: ctx.error };
  const fee = input.mode === 'free' ? 0 : Number(input.flatFee);
  const threshold = input.mode === 'threshold' ? Number(input.freeThreshold) : null;
  if (!Number.isFinite(fee) || fee < 0) return { ok: false, settings: input, error: 'Delivery fee must be zero or greater.' };
  if (input.mode === 'threshold' && (!Number.isFinite(threshold) || (threshold ?? -1) < 0)) {
    return { ok: false, settings: input, error: 'Free shipping threshold must be zero or greater.' };
  }

  const payload = {
    company_id: ctx.companyId,
    user_id: ctx.userId,
    rule_name: 'Default Shipping',
    country_code: 'IN',
    shipping_fee: fee,
    free_shipping_min_order: threshold,
    is_active: true,
    updated_at: new Date().toISOString(),
  };

  const existing = await ctx.supabase
    .from('shipping_rules')
    .select('id')
    .eq('company_id', ctx.companyId)
    .eq('user_id', ctx.userId)
    .eq('rule_name', 'Default Shipping')
    .eq('country_code', 'IN')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (existing.error) return { ok: false, settings: input, error: existing.error.message };

  const write = existing.data
    ? await ctx.supabase.from('shipping_rules').update(payload).eq('id', existing.data.id).eq('company_id', ctx.companyId).eq('user_id', ctx.userId)
    : await ctx.supabase.from('shipping_rules').insert(payload);
  if (write.error) return { ok: false, settings: input, error: write.error.message };
  return fetchOwnShippingSettings();
}

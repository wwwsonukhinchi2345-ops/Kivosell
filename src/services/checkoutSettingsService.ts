import { getSupabaseClient } from '../lib/supabase';
import { resolveAccessibleCompanyWorkspaces } from './teamAccessService';

export interface CheckoutSettings {
  requireEmail: boolean;
  requirePinCode: boolean;
  allowOrderNotes: boolean;
  minimumOrderAmount: string;
}
export interface CheckoutSettingsResult { ok: boolean; settings: CheckoutSettings; error?: string; }
const DEFAULT_SETTINGS: CheckoutSettings = { requireEmail: false, requirePinCode: true, allowOrderNotes: true, minimumOrderAmount: '0' };

async function getOwnerContext() {
  const supabase = await getSupabaseClient();
  if (!supabase) return { error: 'Supabase client is not configured.' } as const;
  const access = await resolveAccessibleCompanyWorkspaces();
  if (!access.ok || !access.userId) return { error: access.error || 'Please sign in.' } as const;
  if (!access.activeWorkspace) return { error: 'No company profile found.' } as const;
  if (!access.activeWorkspace.isOwner) return { error: 'Only the company owner can manage checkout settings.' } as const;
  return { supabase, companyId: access.activeWorkspace.companyId, userId: access.userId };
}
function mapRow(row: any): CheckoutSettings {
  const options = row.checkout_options && typeof row.checkout_options === 'object' && !Array.isArray(row.checkout_options) ? row.checkout_options : {};
  return { requireEmail: Boolean(row.require_customer_email), requirePinCode: typeof options.require_pin_code === 'boolean' ? options.require_pin_code : true, allowOrderNotes: Boolean(row.allow_order_notes), minimumOrderAmount: String(row.minimum_order_amount ?? 0) };
}
export async function fetchOwnCheckoutSettings(): Promise<CheckoutSettingsResult> {
  const ctx = await getOwnerContext();
  if ('error' in ctx) return { ok: false, settings: DEFAULT_SETTINGS, error: ctx.error };
  const { data, error } = await ctx.supabase.from('checkout_settings').select('require_customer_email,allow_order_notes,minimum_order_amount,checkout_options').eq('company_id',ctx.companyId).eq('user_id',ctx.userId).maybeSingle();
  if (error) return { ok: false, settings: DEFAULT_SETTINGS, error: error.message };
  return { ok: true, settings: data ? mapRow(data) : DEFAULT_SETTINGS };
}
export async function saveOwnCheckoutSettings(input: CheckoutSettings): Promise<CheckoutSettingsResult> {
  const ctx = await getOwnerContext();
  if ('error' in ctx) return { ok: false, settings: input, error: ctx.error };
  const amount = Number(input.minimumOrderAmount);
  if (!Number.isFinite(amount) || amount < 0) return { ok: false, settings: input, error: 'Minimum order amount must be zero or greater.' };
  const { data: existing, error: readError } = await ctx.supabase.from('checkout_settings').select('checkout_options').eq('company_id',ctx.companyId).eq('user_id',ctx.userId).maybeSingle();
  if (readError) return { ok: false, settings: input, error: readError.message };
  const previousOptions = existing?.checkout_options && typeof existing.checkout_options === 'object' && !Array.isArray(existing.checkout_options) ? existing.checkout_options : {};
  const { error } = await ctx.supabase.from('checkout_settings').upsert({ company_id: ctx.companyId, user_id: ctx.userId, require_customer_email: input.requireEmail, allow_order_notes: input.allowOrderNotes, minimum_order_amount: amount, checkout_options: { ...previousOptions, require_pin_code: input.requirePinCode }, updated_at: new Date().toISOString() }, { onConflict: 'company_id' });
  if (error) return { ok: false, settings: input, error: error.message };
  return fetchOwnCheckoutSettings();
}

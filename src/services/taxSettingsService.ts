import { getSupabaseClient } from '../lib/supabase';
import { resolveAccessibleCompanyWorkspaces } from './teamAccessService';

export interface TaxSettings {
  enabled: boolean;
  taxName: string;
  gstNumber: string;
  defaultRate: string;
  pricesIncludeTax: boolean;
}
export interface TaxSettingsResult { ok: boolean; settings: TaxSettings; error?: string; }
const DEFAULT_SETTINGS: TaxSettings = { enabled: false, taxName: 'GST', gstNumber: '', defaultRate: '0', pricesIncludeTax: false };

async function getOwnerContext() {
  const supabase = await getSupabaseClient();
  if (!supabase) return { error: 'Supabase client is not configured.' } as const;
  const access = await resolveAccessibleCompanyWorkspaces();
  if (!access.ok || !access.userId) return { error: access.error || 'Please sign in.' } as const;
  if (!access.activeWorkspace) return { error: 'No company profile found.' } as const;
  if (!access.activeWorkspace.isOwner) return { error: 'Only the company owner can manage tax settings.' } as const;
  return { supabase, companyId: access.activeWorkspace.companyId, userId: access.userId };
}
function mapRow(row: any): TaxSettings {
  return { enabled: Boolean(row.is_tax_enabled), taxName: row.tax_name || 'GST', gstNumber: row.tax_registration_number || '', defaultRate: String(row.default_tax_rate ?? 0), pricesIncludeTax: Boolean(row.prices_include_tax) };
}
export async function fetchOwnTaxSettings(): Promise<TaxSettingsResult> {
  const ctx = await getOwnerContext();
  if ('error' in ctx) return { ok: false, settings: DEFAULT_SETTINGS, error: ctx.error };
  const { data, error } = await ctx.supabase.from('company_tax_settings').select('is_tax_enabled,tax_name,default_tax_rate,prices_include_tax,tax_registration_number').eq('company_id',ctx.companyId).eq('user_id',ctx.userId).maybeSingle();
  if (error) return { ok: false, settings: DEFAULT_SETTINGS, error: error.message };
  return { ok: true, settings: data ? mapRow(data) : DEFAULT_SETTINGS };
}
export async function saveOwnTaxSettings(input: TaxSettings): Promise<TaxSettingsResult> {
  const ctx = await getOwnerContext();
  if ('error' in ctx) return { ok: false, settings: input, error: ctx.error };
  const rate = Number(input.defaultRate);
  if (!Number.isFinite(rate) || rate < 0 || rate > 100) return { ok: false, settings: input, error: 'Tax rate must be between 0 and 100.' };
  const gstNumber = input.gstNumber.trim().toUpperCase();
  if (gstNumber && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(gstNumber)) return { ok: false, settings: input, error: 'Enter a valid 15-character GSTIN.' };
  const { error } = await ctx.supabase.from('company_tax_settings').upsert({ company_id: ctx.companyId, user_id: ctx.userId, is_tax_enabled: input.enabled, tax_name: input.taxName.trim() || 'GST', default_tax_rate: rate, prices_include_tax: input.pricesIncludeTax, tax_registration_number: gstNumber || null, updated_at: new Date().toISOString() }, { onConflict: 'company_id' });
  if (error) return { ok: false, settings: input, error: error.message };
  return fetchOwnTaxSettings();
}

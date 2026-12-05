import { getSupabaseClient } from '../lib/supabase';
import { resolveAccessibleCompanyWorkspaces } from './teamAccessService';

export interface PaymentGatewayPreferences {
  codEnabled: boolean;
  upiEnabled: boolean;
  onlineEnabled: boolean;
  upiId: string;
}

export interface PaymentGatewayPreferencesResult {
  ok: boolean;
  settings: PaymentGatewayPreferences;
  error?: string;
}

interface PaymentGatewayRow {
  enabled_payment_methods: string[] | null;
  provider_options: Record<string, unknown> | null;
}

const DEFAULT_SETTINGS: PaymentGatewayPreferences = {
  codEnabled: true,
  upiEnabled: false,
  onlineEnabled: false,
  upiId: '',
};

async function getOwnerContext() {
  const supabase = await getSupabaseClient();
  if (!supabase) return { error: 'Supabase client is not configured.' } as const;
  const access = await resolveAccessibleCompanyWorkspaces();
  if (!access.ok || !access.userId) return { error: access.error || 'Please sign in.' } as const;
  if (!access.activeWorkspace) return { error: 'No company profile found.' } as const;
  if (!access.activeWorkspace.isOwner) return { error: 'Only the company owner can manage payment settings.' } as const;
  return { supabase, companyId: access.activeWorkspace.companyId, userId: access.userId };
}

function mapPreferences(row: PaymentGatewayRow): PaymentGatewayPreferences {
  const methods = Array.isArray(row.enabled_payment_methods) ? row.enabled_payment_methods : [];
  const options = row.provider_options ?? {};
  return {
    codEnabled: methods.includes('cod'),
    upiEnabled: methods.includes('upi'),
    onlineEnabled: methods.includes('card') || methods.includes('netbanking'),
    upiId: typeof options.upi_id === 'string' ? options.upi_id : '',
  };
}

export async function fetchOwnPaymentGatewayPreferences(): Promise<PaymentGatewayPreferencesResult> {
  const ctx = await getOwnerContext();
  if ('error' in ctx) return { ok: false, settings: DEFAULT_SETTINGS, error: ctx.error };
  const { data, error } = await ctx.supabase
    .from('payment_gateway_settings')
    .select('enabled_payment_methods, provider_options')
    .eq('company_id', ctx.companyId)
    .eq('user_id', ctx.userId)
    .maybeSingle();
  if (error) return { ok: false, settings: DEFAULT_SETTINGS, error: error.message };
  if (!data) return { ok: true, settings: DEFAULT_SETTINGS };
  return { ok: true, settings: mapPreferences(data as PaymentGatewayRow) };
}

export async function saveOwnPaymentGatewayPreferences(input: PaymentGatewayPreferences): Promise<PaymentGatewayPreferencesResult> {
  const ctx = await getOwnerContext();
  if ('error' in ctx) return { ok: false, settings: DEFAULT_SETTINGS, error: ctx.error };

  const upiId = input.upiId.trim();
  if (input.upiEnabled && !upiId) {
    return { ok: false, settings: input, error: 'Enter your UPI ID before enabling UPI payments.' };
  }
  if (input.upiEnabled && !/^[A-Za-z0-9._-]{2,256}@[A-Za-z0-9.-]{2,64}$/.test(upiId)) {
    return { ok: false, settings: input, error: 'Enter a valid UPI ID, for example store@upi.' };
  }

  const { data: current, error: readError } = await ctx.supabase
    .from('payment_gateway_settings')
    .select('provider_options')
    .eq('company_id', ctx.companyId)
    .eq('user_id', ctx.userId)
    .maybeSingle();
  if (readError) return { ok: false, settings: input, error: readError.message };

  const existingOptions = (current?.provider_options ?? {}) as Record<string, unknown>;
  const methods = [
    ...(input.codEnabled ? ['cod'] : []),
    ...(input.upiEnabled ? ['upi'] : []),
    ...(input.onlineEnabled ? ['card', 'netbanking'] : []),
  ];
  const { error } = await ctx.supabase
    .from('payment_gateway_settings')
    .upsert({
      company_id: ctx.companyId,
      user_id: ctx.userId,
      enabled_payment_methods: methods,
      provider_options: { ...existingOptions, upi_id: upiId },
      updated_at: new Date().toISOString(),
    }, { onConflict: 'company_id' });
  if (error) return { ok: false, settings: input, error: error.message };
  return fetchOwnPaymentGatewayPreferences();
}

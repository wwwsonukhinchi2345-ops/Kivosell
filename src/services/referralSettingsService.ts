import { getSupabaseClient } from '../lib/supabase';
import { resolveAccessibleCompanyWorkspaces } from './teamAccessService';

export interface ReferralSummary {
  code: string;
  enabled: boolean;
  rewardType: string;
  rewardValue: number;
  terms: string;
  invitedCount: number;
  rewardedCount: number;
}
const emptySummary: ReferralSummary = { code: '', enabled: false, rewardType: 'store_credit', rewardValue: 0, terms: '', invitedCount: 0, rewardedCount: 0 };

async function referralContext() {
  const supabase = await getSupabaseClient();
  if (!supabase) return { error: 'Supabase client is not configured.' } as const;
  const access = await resolveAccessibleCompanyWorkspaces();
  if (!access.ok || !access.userId) return { error: access.error || 'Please sign in.' } as const;
  if (!access.activeWorkspace || !access.activeWorkspace.isOwner) return { error: 'Only the company owner can manage referrals.' } as const;
  return { supabase, userId: access.userId, companyId: access.activeWorkspace.companyId };
}

export async function fetchOwnReferralSummary(): Promise<{ ok: boolean; summary: ReferralSummary; error?: string }> {
  const ctx = await referralContext();
  if ('error' in ctx) return { ok: false, summary: emptySummary, error: ctx.error };
  const { data: program, error } = await ctx.supabase.from('referral_programs')
    .select('referral_code,is_enabled,reward_type,reward_value,terms')
    .eq('company_id', ctx.companyId).eq('user_id', ctx.userId).maybeSingle();
  if (error) return { ok: false, summary: emptySummary, error: error.message };
  if (!program) return { ok: true, summary: emptySummary };
  const { data: invites, error: inviteError } = await ctx.supabase.from('referral_invites')
    .select('status').eq('company_id', ctx.companyId).eq('referrer_user_id', ctx.userId).eq('referral_code', program.referral_code);
  if (inviteError) return { ok: false, summary: emptySummary, error: inviteError.message };
  const rows = invites || [];
  return { ok: true, summary: {
    code: program.referral_code, enabled: program.is_enabled, rewardType: program.reward_type,
    rewardValue: Number(program.reward_value || 0), terms: program.terms || '',
    invitedCount: rows.length, rewardedCount: rows.filter((row) => row.status === 'rewarded').length,
  }};
}

export async function saveOwnReferralProgram(input: { enabled: boolean; rewardType: string; rewardValue: number; terms: string }): Promise<{ ok: boolean; summary?: ReferralSummary; error?: string }> {
  const ctx = await referralContext();
  if ('error' in ctx) return { ok: false, error: ctx.error };
  if (!Number.isFinite(input.rewardValue) || input.rewardValue < 0 || input.rewardValue > 1000000) return { ok: false, error: 'Enter a valid reward amount.' };
  const existing = await ctx.supabase.from('referral_programs').select('referral_code').eq('company_id', ctx.companyId).eq('user_id', ctx.userId).maybeSingle();
  if (existing.error) return { ok: false, error: existing.error.message };
  const code = existing.data?.referral_code || `KS-${crypto.randomUUID().replace(/-/g, '').slice(0, 8).toUpperCase()}`;
  const { error } = await ctx.supabase.from('referral_programs').upsert({
    company_id: ctx.companyId, user_id: ctx.userId, referral_code: code, is_enabled: input.enabled,
    reward_type: input.rewardType, reward_value: input.rewardValue, terms: input.terms.trim() || null,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'company_id' });
  if (error) return { ok: false, error: error.message };
  const refreshed = await fetchOwnReferralSummary();
  return refreshed.ok ? { ok: true, summary: refreshed.summary } : { ok: false, error: refreshed.error };
}

export async function createOwnReferralInvite(email: string): Promise<{ ok: boolean; error?: string }> {
  const ctx = await referralContext();
  if ('error' in ctx) return { ok: false, error: ctx.error };
  const inviteeEmail = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inviteeEmail)) return { ok: false, error: 'Enter a valid email address.' };
  const { data: program, error } = await ctx.supabase.from('referral_programs').select('referral_code,is_enabled').eq('company_id', ctx.companyId).eq('user_id', ctx.userId).maybeSingle();
  if (error) return { ok: false, error: error.message };
  if (!program?.is_enabled) return { ok: false, error: 'Enable your referral program before inviting friends.' };
  const { error: insertError } = await ctx.supabase.from('referral_invites').insert({
    company_id: ctx.companyId, referrer_user_id: ctx.userId, referral_code: program.referral_code,
    invitee_email: inviteeEmail, status: 'invited',
  });
  return insertError ? { ok: false, error: insertError.message } : { ok: true };
}

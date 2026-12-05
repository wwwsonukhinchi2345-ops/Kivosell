import { getSupabaseClient } from '../lib/supabase';
import { resolveAccessibleCompanyWorkspaces } from './teamAccessService';

export interface CustomerGroupRecord {
  id: string;
  name: string;
  discountPercent: number;
  memberCount: number;
}

export interface CustomerGroupsResult {
  ok: boolean;
  groups: CustomerGroupRecord[];
  error?: string;
}

async function getOwnerContext() {
  const supabase = await getSupabaseClient();
  if (!supabase) return { error: 'Supabase client is not configured.' } as const;
  const access = await resolveAccessibleCompanyWorkspaces();
  if (!access.ok || !access.userId) return { error: access.error || 'Please sign in.' } as const;
  if (!access.activeWorkspace) return { error: 'No company profile found.' } as const;
  if (!access.activeWorkspace.isOwner) return { error: 'Only the company owner can manage customer groups.' } as const;
  return { supabase, companyId: access.activeWorkspace.companyId, userId: access.userId };
}

type OwnerContext = Extract<Awaited<ReturnType<typeof getOwnerContext>>, { supabase: unknown }>;

async function fetchGroups(ctx: OwnerContext): Promise<CustomerGroupsResult> {
  const { data, error } = await ctx.supabase
    .from('customer_groups')
    .select('id, name, discount_percent')
    .eq('company_id', ctx.companyId)
    .eq('user_id', ctx.userId)
    .order('created_at', { ascending: false });
  if (error) return { ok: false, groups: [], error: error.message };

  const ids = (data ?? []).map((row) => row.id);
  let counts = new Map<string, number>();
  if (ids.length) {
    const { data: memberships, error: membersError } = await ctx.supabase
      .from('customer_group_members')
      .select('customer_group_id')
      .eq('company_id', ctx.companyId)
      .eq('user_id', ctx.userId)
      .in('customer_group_id', ids);
    if (membersError) return { ok: false, groups: [], error: membersError.message };
    counts = new Map<string, number>();
    for (const row of memberships ?? []) counts.set(row.customer_group_id, (counts.get(row.customer_group_id) ?? 0) + 1);
  }

  return {
    ok: true,
    groups: (data ?? []).map((row) => ({
      id: row.id,
      name: row.name,
      discountPercent: Number(row.discount_percent),
      memberCount: counts.get(row.id) ?? 0,
    })),
  };
}

export async function fetchOwnCustomerGroups(): Promise<CustomerGroupsResult> {
  const ctx = await getOwnerContext();
  if ('error' in ctx) return { ok: false, groups: [], error: ctx.error };
  return fetchGroups(ctx);
}

export async function createOwnCustomerGroup(input: { name: string; discountPercent: number | string }): Promise<CustomerGroupsResult> {
  const ctx = await getOwnerContext();
  if ('error' in ctx) return { ok: false, groups: [], error: ctx.error };
  const name = input.name.trim();
  const discount = Number(input.discountPercent);
  if (!name || name.length > 80) return { ok: false, groups: [], error: 'Group name must be between 1 and 80 characters.' };
  if (!Number.isFinite(discount) || discount < 0 || discount > 100) return { ok: false, groups: [], error: 'Discount must be between 0 and 100 percent.' };

  const { error } = await ctx.supabase.from('customer_groups').insert({
    company_id: ctx.companyId,
    user_id: ctx.userId,
    name,
    discount_percent: discount,
    is_active: true,
  });
  if (error) {
    const message = error.code === '23505' ? 'A customer group with this name already exists.' : error.message;
    return { ok: false, groups: [], error: message };
  }
  return fetchGroups(ctx);
}

export async function deleteOwnCustomerGroup(groupId: string): Promise<CustomerGroupsResult> {
  const ctx = await getOwnerContext();
  if ('error' in ctx) return { ok: false, groups: [], error: ctx.error };
  const { error } = await ctx.supabase
    .from('customer_groups')
    .delete()
    .eq('id', groupId)
    .eq('company_id', ctx.companyId)
    .eq('user_id', ctx.userId);
  if (error) return { ok: false, groups: [], error: error.message };
  return fetchGroups(ctx);
}

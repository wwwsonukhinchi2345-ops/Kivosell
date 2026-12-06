import { getSupabaseClient } from '../lib/supabase';
import { fetchOwnCompany } from './companiesService';
import type { StoreCustomer } from '../types/store';

const CUSTOMERS_TABLE = 'customers';
const CUSTOMER_GROUPS_TABLE = 'customer_groups';
const CUSTOMER_GROUP_MEMBERS_TABLE = 'customer_group_members';

interface CustomerRow {
  id: string;
  customer_name: string;
  phone: string | null;
}

interface CustomerGroupMemberRow {
  customer_id: string;
  customer_groups?: { name?: string | null } | null;
}

async function getCustomerWorkspace() {
  const supabase = await getSupabaseClient();
  if (!supabase) {
    return { ok: false as const, error: 'Supabase is not configured.' };
  }

  const companyRes = await fetchOwnCompany();
  if (!companyRes.ok || !companyRes.company || !companyRes.user) {
    return {
      ok: false as const,
      error: companyRes.error || 'Unable to identify your company workspace.',
    };
  }

  return {
    ok: true as const,
    supabase,
    userId: companyRes.user.id,
    companyId: companyRes.company.id,
  };
}

export async function fetchStoreCustomers(): Promise<{
  ok: boolean;
  customers: StoreCustomer[];
  error?: string;
}> {
  const ctx = await getCustomerWorkspace();
  if (!ctx.ok) return { ok: false, customers: [], error: ctx.error };

  const [customersRes, membershipsRes] = await Promise.all([
    ctx.supabase
      .from(CUSTOMERS_TABLE)
      .select('id, customer_name, phone')
      .eq('company_id', ctx.companyId)
      .eq('user_id', ctx.userId)
      .eq('is_active', true)
      .order('created_at', { ascending: false }),
    ctx.supabase
      .from(CUSTOMER_GROUP_MEMBERS_TABLE)
      .select('customer_id, customer_groups(name)')
      .eq('company_id', ctx.companyId)
      .eq('user_id', ctx.userId),
  ]);

  if (customersRes.error) {
    return { ok: false, customers: [], error: customersRes.error.message };
  }
  if (membershipsRes.error) {
    return { ok: false, customers: [], error: membershipsRes.error.message };
  }

  const groupByCustomer = new Map<string, string>();
  for (const membership of (membershipsRes.data ?? []) as CustomerGroupMemberRow[]) {
    const groupName = membership.customer_groups?.name;
    if (groupName) groupByCustomer.set(membership.customer_id, groupName);
  }

  return {
    ok: true,
    customers: ((customersRes.data ?? []) as CustomerRow[]).map((row) => ({
      id: row.id,
      name: row.customer_name,
      phone: row.phone ?? '',
      group: groupByCustomer.get(row.id) ?? 'Retail',
    })),
  };
}

export async function addStoreCustomer(input: {
  name: string;
  phone: string;
  group: string;
}): Promise<{ ok: boolean; customer?: StoreCustomer; error?: string }> {
  const ctx = await getCustomerWorkspace();
  if (!ctx.ok) return { ok: false, error: ctx.error };

  const name = input.name.trim();
  const phone = input.phone.trim();
  const groupName = input.group.trim() || 'Retail';
  if (!name || !phone) {
    return { ok: false, error: 'Enter customer name and phone number.' };
  }

  let groupRes = await ctx.supabase
    .from(CUSTOMER_GROUPS_TABLE)
    .select('id')
    .eq('company_id', ctx.companyId)
    .eq('user_id', ctx.userId)
    .eq('name', groupName)
    .maybeSingle();

  if (groupRes.error) return { ok: false, error: groupRes.error.message };

  if (!groupRes.data) {
    groupRes = await ctx.supabase
      .from(CUSTOMER_GROUPS_TABLE)
      .insert({
        company_id: ctx.companyId,
        user_id: ctx.userId,
        name: groupName,
        description: `Customers in the ${groupName} group`,
      })
      .select('id')
      .single();
  }

  if (groupRes.error || !groupRes.data) {
    return {
      ok: false,
      error: groupRes.error?.message || 'Unable to create customer group.',
    };
  }

  const customerRes = await ctx.supabase
    .from(CUSTOMERS_TABLE)
    .insert({
      company_id: ctx.companyId,
      user_id: ctx.userId,
      customer_name: name,
      phone,
      whatsapp_number: phone,
      source: 'manual',
      is_active: true,
    })
    .select('id, customer_name, phone')
    .single();

  if (customerRes.error || !customerRes.data) {
    return {
      ok: false,
      error: customerRes.error?.message || 'Unable to add customer.',
    };
  }

  const memberRes = await ctx.supabase
    .from(CUSTOMER_GROUP_MEMBERS_TABLE)
    .insert({
      customer_group_id: groupRes.data.id,
      customer_id: customerRes.data.id,
      company_id: ctx.companyId,
      user_id: ctx.userId,
    });

  if (memberRes.error) {
    await ctx.supabase
      .from(CUSTOMERS_TABLE)
      .delete()
      .eq('id', customerRes.data.id)
      .eq('company_id', ctx.companyId)
      .eq('user_id', ctx.userId);
    return { ok: false, error: memberRes.error.message };
  }

  return {
    ok: true,
    customer: {
      id: customerRes.data.id,
      name: customerRes.data.customer_name,
      phone: customerRes.data.phone ?? '',
      group: groupName,
    },
  };
}

export async function deleteStoreCustomer(
  customerId: string
): Promise<{ ok: boolean; error?: string }> {
  const ctx = await getCustomerWorkspace();
  if (!ctx.ok) return { ok: false, error: ctx.error };

  const membershipRes = await ctx.supabase
    .from(CUSTOMER_GROUP_MEMBERS_TABLE)
    .delete()
    .eq('customer_id', customerId)
    .eq('company_id', ctx.companyId)
    .eq('user_id', ctx.userId);

  if (membershipRes.error) {
    return { ok: false, error: membershipRes.error.message };
  }

  const customerRes = await ctx.supabase
    .from(CUSTOMERS_TABLE)
    .delete()
    .eq('id', customerId)
    .eq('company_id', ctx.companyId)
    .eq('user_id', ctx.userId)
    .select('id')
    .maybeSingle();

  if (customerRes.error || !customerRes.data) {
    return {
      ok: false,
      error: customerRes.error?.message || 'Customer not found or could not be deleted.',
    };
  }

  return { ok: true };
}

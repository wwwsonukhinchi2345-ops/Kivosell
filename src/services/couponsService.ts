import { getSupabaseClient } from '../lib/supabase';
import { resolveAccessibleCompanyWorkspaces } from './teamAccessService';

export interface CouponRecord {
  id: string;
  code: string;
  discountPercent: number;
  minOrderAmount: number;
  active: boolean;
}

interface CouponDbRow {
  id: string;
  code: string;
  discount_type: 'percentage' | 'fixed_amount';
  discount_value: number | string;
  minimum_order_amount: number | string;
  is_active: boolean;
}

export interface CouponsResult {
  ok: boolean;
  coupons: CouponRecord[];
  error?: string;
}

async function getOwnerContext() {
  const supabase = await getSupabaseClient();
  if (!supabase) return { error: 'Supabase client is not configured.' } as const;
  const access = await resolveAccessibleCompanyWorkspaces();
  if (!access.ok || !access.userId) {
    return { error: access.error || 'Please sign in to manage coupons.' } as const;
  }
  if (!access.activeWorkspace) {
    return { error: 'No company profile found. Please save your company profile first.' } as const;
  }
  if (!access.activeWorkspace.isOwner) {
    return { error: 'Only the company owner can manage coupons at this time.' } as const;
  }
  return {
    supabase,
    companyId: access.activeWorkspace.companyId,
    userId: access.userId,
  };
}

function mapCoupon(row: CouponDbRow): CouponRecord {
  return {
    id: row.id,
    code: row.code,
    discountPercent: row.discount_type === 'percentage' ? Number(row.discount_value) : 0,
    minOrderAmount: Number(row.minimum_order_amount),
    active: Boolean(row.is_active),
  };
}

export async function fetchOwnCoupons(): Promise<CouponsResult> {
  const ctx = await getOwnerContext();
  if ('error' in ctx) return { ok: false, coupons: [], error: ctx.error };
  const { data, error } = await ctx.supabase
    .from('coupons')
    .select('id, code, discount_type, discount_value, minimum_order_amount, is_active')
    .eq('company_id', ctx.companyId)
    .eq('user_id', ctx.userId)
    .order('created_at', { ascending: false });
  if (error) return { ok: false, coupons: [], error: error.message };
  return { ok: true, coupons: ((data ?? []) as CouponDbRow[]).map(mapCoupon) };
}

export async function createOwnCoupon(input: {
  code: string;
  discountPercent: number | string;
  minOrderAmount: number | string;
}): Promise<CouponsResult> {
  const ctx = await getOwnerContext();
  if ('error' in ctx) return { ok: false, coupons: [], error: ctx.error };

  const code = input.code.trim().toUpperCase();
  const discount = typeof input.discountPercent === 'string'
    ? Number(input.discountPercent.trim()) : Number(input.discountPercent);
  const minimum = typeof input.minOrderAmount === 'string'
    ? Number(input.minOrderAmount.trim()) : Number(input.minOrderAmount);

  if (!/^[A-Z0-9_-]{3,40}$/.test(code)) {
    return { ok: false, coupons: [], error: 'Coupon code must be 3–40 characters using A–Z, 0–9, underscore or hyphen.' };
  }
  if (!Number.isFinite(discount) || discount <= 0 || discount > 100) {
    return { ok: false, coupons: [], error: 'Discount must be a number greater than 0 and at most 100.' };
  }
  if (!Number.isFinite(minimum) || minimum < 0) {
    return { ok: false, coupons: [], error: 'Minimum order amount must be zero or greater.' };
  }

  const { error } = await ctx.supabase.from('coupons').insert({
    company_id: ctx.companyId,
    user_id: ctx.userId,
    code,
    discount_type: 'percentage',
    discount_value: discount,
    minimum_order_amount: minimum,
    is_active: true,
  });
  if (error) {
    const message = error.code === '23505'
      ? 'This coupon code already exists for your store.'
      : error.message;
    return { ok: false, coupons: [], error: message };
  }
  return fetchOwnCoupons();
}

export async function saveOwnCouponStatuses(
  coupons: CouponRecord[]
): Promise<CouponsResult> {
  const ctx = await getOwnerContext();
  if ('error' in ctx) return { ok: false, coupons: [], error: ctx.error };

  for (const coupon of coupons) {
    const { data, error } = await ctx.supabase
      .from('coupons')
      .update({ is_active: coupon.active, updated_at: new Date().toISOString() })
      .eq('id', coupon.id)
      .eq('company_id', ctx.companyId)
      .eq('user_id', ctx.userId)
      .select('id')
      .maybeSingle();
    if (error) return { ok: false, coupons: [], error: error.message };
    if (!data) {
      return { ok: false, coupons: [], error: `Could not update coupon ${coupon.code}. Please refresh and try again.` };
    }
  }
  return fetchOwnCoupons();
}

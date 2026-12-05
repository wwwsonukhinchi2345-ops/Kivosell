import { getSupabaseClient } from '../lib/supabase';
import { resolveAccessibleCompanyWorkspaces } from './teamAccessService';

export type ReportPeriod = 'Today' | 'Last 7 Days' | 'Last 30 Days' | 'All Time';
export interface ReportSummary { orderCount: number; grossSales: number; amountCollected: number; outstandingAmount: number; }
export interface ReportResult { ok: boolean; summary: ReportSummary; error?: string; }
const emptySummary: ReportSummary = { orderCount: 0, grossSales: 0, amountCollected: 0, outstandingAmount: 0 };

async function ownerContext() {
  const supabase = await getSupabaseClient();
  if (!supabase) return { error: 'Supabase client is not configured.' } as const;
  const access = await resolveAccessibleCompanyWorkspaces();
  if (!access.ok || !access.userId) return { error: access.error || 'Please sign in.' } as const;
  if (!access.activeWorkspace) return { error: 'No company profile found.' } as const;
  if (!access.activeWorkspace.isOwner) return { error: 'Only the company owner can view reports.' } as const;
  return { supabase, companyId: access.activeWorkspace.companyId, userId: access.userId };
}

function periodStart(period: ReportPeriod): string | null {
  if (period === 'All Time') return null;
  const date = new Date();
  if (period === 'Today') date.setHours(0, 0, 0, 0);
  else date.setDate(date.getDate() - (period === 'Last 7 Days' ? 6 : 29));
  return date.toISOString().slice(0, 10);
}

export async function fetchOwnReportSummary(period: ReportPeriod): Promise<ReportResult> {
  const ctx = await ownerContext();
  if ('error' in ctx) return { ok: false, summary: emptySummary, error: ctx.error };
  let query = ctx.supabase.from('report_sales_daily')
    .select('order_count,gross_sales,amount_collected,outstanding_amount')
    .eq('company_id', ctx.companyId).eq('user_id', ctx.userId);
  const start = periodStart(period);
  if (start) query = query.gte('sales_date', start);
  const { data, error } = await query;
  if (error) return { ok: false, summary: emptySummary, error: error.message };
  const summary = (data || []).reduce((acc, row) => ({
    orderCount: acc.orderCount + Number(row.order_count || 0),
    grossSales: acc.grossSales + Number(row.gross_sales || 0),
    amountCollected: acc.amountCollected + Number(row.amount_collected || 0),
    outstandingAmount: acc.outstandingAmount + Number(row.outstanding_amount || 0),
  }), { ...emptySummary });
  return { ok: true, summary };
}

export async function submitOwnFeedback(input: { category: string; message: string; rating?: number }): Promise<{ ok: boolean; error?: string }> {
  const ctx = await ownerContext();
  if ('error' in ctx) return { ok: false, error: ctx.error };
  const message = input.message.trim();
  if (!message) return { ok: false, error: 'Please enter your feedback.' };
  if (input.rating !== undefined && (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5)) {
    return { ok: false, error: 'Rating must be between 1 and 5.' };
  }
  const { error } = await ctx.supabase.from('feedback_submissions').insert({
    company_id: ctx.companyId,
    user_id: ctx.userId,
    feedback_type: input.rating === undefined ? input.category : 'rating',
    subject: input.rating === undefined ? input.category : `KivoSell rating: ${input.rating}/5`,
    message,
    app_surface: 'merchant',
    status: 'new',
  });
  return error ? { ok: false, error: error.message } : { ok: true };
}

import { getSupabaseClient } from '../lib/supabase';
import { fetchOwnCompany } from './companiesService';

export interface BillingTransactionRecord {
  id: string;
  provider: string;
  amount: number | string;
  currency: string;
  status: string;
  paid_at: string | null;
  receipt_url: string | null;
  created_at: string;
}

export interface BillingSubscriptionRecord {
  id: string;
  plan_id: string | null;
  status: string;
  billing_provider: string;
  current_period_start: string | null;
  current_period_end: string | null;
  trial_ends_at: string | null;
  cancel_at_period_end: boolean;
  cancelled_at: string | null;
  created_at: string;
}

export interface BillingOverview {
  subscription: BillingSubscriptionRecord | null;
  transactions: BillingTransactionRecord[];
}

export async function fetchOwnBillingOverview(): Promise<{
  ok: boolean;
  overview: BillingOverview;
  error?: string;
}> {
  const empty: BillingOverview = { subscription: null, transactions: [] };
  const supabase = await getSupabaseClient();
  if (!supabase) {
    return { ok: false, overview: empty, error: 'Supabase is not configured for this session.' };
  }

  const companyResult = await fetchOwnCompany();
  if (!companyResult.ok || !companyResult.company || !companyResult.user) {
    return {
      ok: false,
      overview: empty,
      error: companyResult.error || 'Sign in to view company billing records.',
    };
  }

  const companyId = companyResult.company.id;
  const userId = companyResult.user.id;

  const [subscriptionResult, transactionResult] = await Promise.all([
    supabase
      .from('company_subscriptions')
      .select('id, plan_id, status, billing_provider, current_period_start, current_period_end, trial_ends_at, cancel_at_period_end, cancelled_at, created_at')
      .eq('company_id', companyId)
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from('billing_transactions')
      .select('id, provider, amount, currency, status, paid_at, receipt_url, created_at')
      .eq('company_id', companyId)
      .order('created_at', { ascending: false })
      .limit(10),
  ]);

  if (subscriptionResult.error) {
    return { ok: false, overview: empty, error: subscriptionResult.error.message };
  }
  if (transactionResult.error) {
    return { ok: false, overview: empty, error: transactionResult.error.message };
  }

  return {
    ok: true,
    overview: {
      subscription: subscriptionResult.data as BillingSubscriptionRecord | null,
      transactions: (transactionResult.data ?? []) as BillingTransactionRecord[],
    },
  };
}

import { getSupabaseClient } from '../lib/supabase';
import type {
  CreatePaymentLinkPayload,
  PaymentGatewayProvider,
  PaymentGatewayStatus,
  PaymentLink,
  PaymentLinkStats,
  PaymentSummaryStats,
  PaymentTransaction,
} from '../types/payments';

async function buildHeaders(businessId: string): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-KivoSell-Business-Id': businessId,
  };
  const supabase = await getSupabaseClient();
  if (!supabase) throw new Error('Supabase authentication is not configured. Please sign in again.');
  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session?.access_token) throw new Error('Your session has expired. Please sign in again.');
  headers.Authorization = `Bearer ${data.session.access_token}`;
  return headers;
}

export function deriveMerchantBusinessId(
  phoneNumber?: string,
  companyName?: string
): string {
  const cleanPhone = (phoneNumber ?? '').replace(/[^a-zA-Z0-9+]/g, '').trim();
  if (cleanPhone.length >= 6) {
    return `biz_${cleanPhone}`;
  }
  const cleanCompany = (companyName ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
  return `biz_${cleanCompany || 'default-merchant'}`;
}

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as T & {
    message?: string;
    error?: string;
  };
  if (!res.ok) {
    throw new Error(
      data.message || data.error || `Request failed (${res.status})`
    );
  }
  return data;
}

export async function fetchPaymentsOverview(
  businessId: string,
  filters?: {
    startDate?: string;
    endDate?: string;
    status?: string;
    search?: string;
  }
): Promise<{
  transactions: PaymentTransaction[];
  summary: PaymentSummaryStats;
  gateway: PaymentGatewayStatus;
}> {
  const params = new URLSearchParams();
  if (filters?.startDate) params.set('startDate', filters.startDate);
  if (filters?.endDate) params.set('endDate', filters.endDate);
  if (filters?.status && filters.status !== 'All') {
    params.set('status', filters.status);
  }
  if (filters?.search?.trim()) params.set('search', filters.search.trim());

  const query = params.toString();
  const res = await fetch(`/api/payments/dashboard${query ? `?${query}` : ''}`, {
    headers: await buildHeaders(businessId),
  });
  return parseJsonResponse(res);
}

export async function fetchTransactionDetail(
  businessId: string,
  transactionId: string
): Promise<PaymentTransaction> {
  const res = await fetch(
    `/api/payments/transactions/${encodeURIComponent(transactionId)}`,
    {
      headers: await buildHeaders(businessId),
    }
  );
  const data = await parseJsonResponse<{ transaction: PaymentTransaction }>(res);
  return data.transaction;
}

export async function fetchPaymentLinks(
  businessId: string,
  filters?: {
    status?: string;
    search?: string;
  }
): Promise<{ links: PaymentLink[]; stats: PaymentLinkStats }> {
  const params = new URLSearchParams();
  if (filters?.status && filters.status !== 'All') {
    params.set('status', filters.status);
  }
  if (filters?.search?.trim()) params.set('search', filters.search.trim());
  const query = params.toString();

  const res = await fetch(`/api/payments/links${query ? `?${query}` : ''}`, {
    headers: await buildHeaders(businessId),
  });
  return parseJsonResponse(res);
}

export async function fetchPaymentLinkDetail(
  businessId: string,
  linkId: string
): Promise<PaymentLink> {
  const res = await fetch(
    `/api/payments/links/${encodeURIComponent(linkId)}`,
    {
      headers: await buildHeaders(businessId),
    }
  );
  const data = await parseJsonResponse<{ link: PaymentLink }>(res);
  return data.link;
}

export async function createPaymentLink(
  businessId: string,
  payload: CreatePaymentLinkPayload
): Promise<PaymentLink> {
  const res = await fetch('/api/payments/links', {
    method: 'POST',
    headers: await buildHeaders(businessId),
    body: JSON.stringify(payload),
  });
  const data = await parseJsonResponse<{ link: PaymentLink }>(res);
  return data.link;
}

export async function cancelPaymentLink(
  businessId: string,
  linkId: string
): Promise<PaymentLink> {
  const res = await fetch(
    `/api/payments/links/${encodeURIComponent(linkId)}/cancel`,
    {
      method: 'POST',
      headers: await buildHeaders(businessId),
    }
  );
  const data = await parseJsonResponse<{ link: PaymentLink }>(res);
  return data.link;
}

export async function fetchGatewayConfig(
  businessId: string
): Promise<PaymentGatewayStatus> {
  const res = await fetch('/api/payments/gateway', {
    headers: await buildHeaders(businessId),
  });
  const data = await parseJsonResponse<{ gateway: PaymentGatewayStatus }>(res);
  return data.gateway;
}

export async function saveGatewayConfig(
  businessId: string,
  payload: {
    provider: PaymentGatewayProvider;
    publishableKeyId?: string;
    merchantUpiId?: string;
    codEnabled?: boolean;
    upiEnabled?: boolean;
    onlineEnabled?: boolean;
    isLiveMode?: boolean;
  }
): Promise<PaymentGatewayStatus> {
  const res = await fetch('/api/payments/gateway', {
    method: 'PUT',
    headers: await buildHeaders(businessId),
    body: JSON.stringify(payload),
  });
  const data = await parseJsonResponse<{ gateway: PaymentGatewayStatus }>(res);
  return data.gateway;
}

export async function fetchPublicPaymentLink(linkCode: string): Promise<{
  link: PaymentLink;
  gateway: PaymentGatewayStatus;
}> {
  const res = await fetch(
    `/api/payments/public/${encodeURIComponent(linkCode)}`
  );
  return parseJsonResponse(res);
}

export async function initiatePublicCheckout(
  linkCode: string,
  payload: {
    customerName?: string;
    customerPhone?: string;
    customerEmail?: string;
    paymentMethod?: string;
  }
): Promise<{
  ok: boolean;
  mode?: 'razorpay_order' | 'upi_pending';
  transaction?: PaymentTransaction;
  gatewayOrderId?: string;
  publishableKeyId?: string;
  upiDeepLink?: string;
  code?: string;
  message?: string;
}> {
  const res = await fetch(
    `/api/payments/public/${encodeURIComponent(linkCode)}/checkout`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }
  );
  const data = await res.json().catch(() => ({}));
  return data;
}

export async function reportCheckoutFailure(
  linkCode: string,
  transactionId: string,
  reason: string
): Promise<void> {
  await fetch(`/api/payments/public/${encodeURIComponent(linkCode)}/fail`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ transactionId, reason }),
  });
}

export async function verifyGatewayCheckoutSignature(payload: {
  gatewayOrderId: string;
  gatewayPaymentId: string;
  gatewaySignature: string;
  paymentMethod?: string;
}): Promise<{ ok: boolean; transaction: PaymentTransaction }> {
  const res = await fetch('/api/payments/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse(res);
}

import { getSupabaseClient } from '../lib/supabase';
import type { CatalogueItem, CatalogueLabel } from '../types/dashboard';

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

async function parseJson<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as T & {
    message?: string;
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.message || data.error || `Request failed (${res.status})`);
  }
  return data;
}

export function buildPublicCatalogueUrl(catalogue: CatalogueItem): string {
  const slug = (catalogue.publicSlug || catalogue.id).trim();
  if (typeof window !== 'undefined' && window.location.origin) {
    return `${window.location.origin}/?catalogue=${encodeURIComponent(slug)}`;
  }
  return `/?catalogue=${encodeURIComponent(slug)}`;
}

export function buildBulkShareMessage(
  catalogues: CatalogueItem[],
  customIntro?: string
): string {
  const intro =
    customIntro?.trim() ||
    (catalogues.length === 1
      ? `Hello! Here is the ${catalogues[0].name} catalogue you requested.`
      : 'Hello! Here are the catalogues you requested.');

  const lines = catalogues.map((cat, idx) => {
    const url = buildPublicCatalogueUrl(cat);
    const title = cat.name.trim() || 'Catalogue';
    return `${idx + 1}. ${title} – ${url}`;
  });

  return `${intro}\n\n${lines.join('\n')}\n\nPlease check the products and let us know which items you like.`;
}

export function buildWhatsAppShareHref(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export async function fetchCataloguesAndLabels(
  businessId: string
): Promise<{ catalogues: CatalogueItem[]; labels: CatalogueLabel[] }> {
  const res = await fetch('/api/catalogues', {
    headers: await buildHeaders(businessId),
  });
  return parseJson(res);
}

export async function syncCataloguesAndLabels(
  businessId: string,
  businessName: string,
  catalogues: CatalogueItem[],
  labels: CatalogueLabel[]
): Promise<{ catalogues: CatalogueItem[]; labels: CatalogueLabel[] }> {
  const res = await fetch('/api/catalogues/sync', {
    method: 'POST',
    headers: await buildHeaders(businessId),
    body: JSON.stringify({ businessName, catalogues, labels }),
  });
  return parseJson(res);
}

export async function saveCatalogueRecord(
  businessId: string,
  businessName: string,
  catalogue: CatalogueItem
): Promise<CatalogueItem> {
  const res = await fetch('/api/catalogues', {
    method: 'POST',
    headers: await buildHeaders(businessId),
    body: JSON.stringify({ businessName, catalogue }),
  });
  const data = await parseJson<{ catalogue: CatalogueItem }>(res);
  return data.catalogue;
}

export async function setCatalogueLabelsRecord(
  businessId: string,
  catalogueId: string,
  labelIds: string[]
): Promise<CatalogueItem> {
  const res = await fetch(
    `/api/catalogues/${encodeURIComponent(catalogueId)}/labels`,
    {
      method: 'PUT',
      headers: await buildHeaders(businessId),
      body: JSON.stringify({ labelIds }),
    }
  );
  const data = await parseJson<{ catalogue: CatalogueItem }>(res);
  return data.catalogue;
}

export async function createLabelRecord(
  businessId: string,
  name: string,
  id?: string
): Promise<CatalogueLabel> {
  const res = await fetch('/api/catalogue-labels', {
    method: 'POST',
    headers: await buildHeaders(businessId),
    body: JSON.stringify({ id, name }),
  });
  const data = await parseJson<{ label: CatalogueLabel }>(res);
  return data.label;
}

export async function renameLabelRecord(
  businessId: string,
  labelId: string,
  name: string
): Promise<CatalogueLabel> {
  const res = await fetch(
    `/api/catalogue-labels/${encodeURIComponent(labelId)}`,
    {
      method: 'PUT',
      headers: await buildHeaders(businessId),
      body: JSON.stringify({ name }),
    }
  );
  const data = await parseJson<{ label: CatalogueLabel }>(res);
  return data.label;
}

export async function deleteLabelRecord(
  businessId: string,
  labelId: string
): Promise<void> {
  const res = await fetch(
    `/api/catalogue-labels/${encodeURIComponent(labelId)}`,
    {
      method: 'DELETE',
      headers: await buildHeaders(businessId),
    }
  );
  await parseJson(res);
}

export async function bulkPublishCatalogues(
  businessId: string,
  catalogueIds: string[],
  publish: boolean = true
): Promise<{ updatedCount: number; catalogues: CatalogueItem[] }> {
  const res = await fetch('/api/catalogues/bulk/publish', {
    method: 'POST',
    headers: await buildHeaders(businessId),
    body: JSON.stringify({ catalogueIds, publish }),
  });
  return parseJson(res);
}

export async function bulkAddLabels(
  businessId: string,
  catalogueIds: string[],
  labelIds: string[]
): Promise<{ addedAssignments: number; catalogues: CatalogueItem[] }> {
  const res = await fetch('/api/catalogues/bulk/labels/add', {
    method: 'POST',
    headers: await buildHeaders(businessId),
    body: JSON.stringify({ catalogueIds, labelIds }),
  });
  return parseJson(res);
}

export async function bulkRemoveLabels(
  businessId: string,
  catalogueIds: string[],
  labelIds: string[]
): Promise<{ removedAssignments: number; catalogues: CatalogueItem[] }> {
  const res = await fetch('/api/catalogues/bulk/labels/remove', {
    method: 'POST',
    headers: await buildHeaders(businessId),
    body: JSON.stringify({ catalogueIds, labelIds }),
  });
  return parseJson(res);
}

export async function bulkDeleteCatalogues(
  businessId: string,
  catalogueIds: string[]
): Promise<{ deletedCount: number; catalogues: CatalogueItem[] }> {
  const res = await fetch('/api/catalogues/bulk/delete', {
    method: 'POST',
    headers: await buildHeaders(businessId),
    body: JSON.stringify({ catalogueIds }),
  });
  return parseJson(res);
}

export async function fetchPublicCatalogue(slug: string): Promise<{
  businessName: string;
  catalogue: CatalogueItem;
}> {
  const res = await fetch(`/api/public/catalogues/${encodeURIComponent(slug)}`);
  return parseJson(res);
}

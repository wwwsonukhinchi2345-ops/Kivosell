import { getSupabaseClient } from '../lib/supabase';
import { resolveAccessibleCompanyWorkspaces } from './teamAccessService';

export type CustomFieldUiType = 'Text' | 'Number' | 'Dropdown';

export interface CustomFieldRecord {
  id: string;
  label: string;
  type: CustomFieldUiType;
  enabled: boolean;
}

interface CustomFieldDbRow {
  id: string;
  label: string;
  field_type: string;
  is_active: boolean;
  sort_order: number;
}

export interface CustomFieldsResult {
  ok: boolean;
  fields: CustomFieldRecord[];
  error?: string;
}

function mapFieldType(value: string): CustomFieldUiType {
  if (value === 'number') return 'Number';
  if (value === 'select' || value === 'multi_select') return 'Dropdown';
  return 'Text';
}

async function getOwnerContext() {
  const supabase = await getSupabaseClient();
  if (!supabase) return { error: 'Supabase client is not configured.' } as const;

  const access = await resolveAccessibleCompanyWorkspaces();
  if (!access.ok || !access.userId) {
    return { error: access.error || 'Please sign in to manage custom fields.' } as const;
  }
  if (!access.activeWorkspace) {
    return { error: 'No company profile found. Please save your company profile first.' } as const;
  }
  if (!access.activeWorkspace.isOwner) {
    return { error: 'Only the company owner can manage custom fields at this time.' } as const;
  }

  return {
    supabase,
    companyId: access.activeWorkspace.companyId,
    userId: access.userId,
  };
}

export async function fetchOwnCustomFields(): Promise<CustomFieldsResult> {
  const ctx = await getOwnerContext();
  if ('error' in ctx) return { ok: false, fields: [], error: ctx.error };

  const { data, error } = await ctx.supabase
    .from('custom_field_definitions')
    .select('id, label, field_type, is_active, sort_order')
    .eq('company_id', ctx.companyId)
    .eq('user_id', ctx.userId)
    .eq('entity_type', 'product')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });

  if (error) return { ok: false, fields: [], error: error.message };

  return {
    ok: true,
    fields: ((data ?? []) as CustomFieldDbRow[]).map((row) => ({
      id: row.id,
      label: row.label,
      type: mapFieldType(row.field_type),
      enabled: row.is_active,
    })),
  };
}

function createFieldKey(label: string): string {
  const base = label
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .replace(/^[^a-z]+/, '');
  const safe = (base || 'custom_field').slice(0, 63);
  return safe.length >= 2 ? safe : `field_${safe}`;
}

export async function createOwnCustomField(input: {
  label: string;
  type: CustomFieldUiType;
}): Promise<CustomFieldsResult> {
  const ctx = await getOwnerContext();
  if ('error' in ctx) return { ok: false, fields: [], error: ctx.error };

  const label = input.label.trim();
  if (!label || label.length > 100) {
    return { ok: false, fields: [], error: 'Field name must contain 1 to 100 characters.' };
  }

  const fieldType =
    input.type === 'Number' ? 'number' : input.type === 'Dropdown' ? 'select' : 'text';
  const baseKey = createFieldKey(label);

  const existing = await ctx.supabase
    .from('custom_field_definitions')
    .select('field_key')
    .eq('company_id', ctx.companyId)
    .eq('entity_type', 'product')
    .like('field_key', `${baseKey}%`);

  if (existing.error) return { ok: false, fields: [], error: existing.error.message };
  const used = new Set((existing.data ?? []).map((row: { field_key: string }) => row.field_key));
  let fieldKey = baseKey;
  let suffix = 2;
  while (used.has(fieldKey)) {
    const ending = `_${suffix++}`;
    fieldKey = `${baseKey.slice(0, 63 - ending.length)}${ending}`;
  }

  const maxOrderRes = await ctx.supabase
    .from('custom_field_definitions')
    .select('sort_order')
    .eq('company_id', ctx.companyId)
    .eq('entity_type', 'product')
    .order('sort_order', { ascending: false })
    .limit(1);
  if (maxOrderRes.error) return { ok: false, fields: [], error: maxOrderRes.error.message };
  const nextOrder = Number(maxOrderRes.data?.[0]?.sort_order ?? -1) + 1;

  const { error } = await ctx.supabase.from('custom_field_definitions').insert({
    company_id: ctx.companyId,
    user_id: ctx.userId,
    entity_type: 'product',
    field_key: fieldKey,
    label,
    field_type: fieldType,
    options: [],
    is_required: false,
    is_active: true,
    sort_order: nextOrder,
  });

  if (error) return { ok: false, fields: [], error: error.message };
  return fetchOwnCustomFields();
}

export async function saveOwnCustomFieldStatuses(
  fields: CustomFieldRecord[]
): Promise<CustomFieldsResult> {
  const ctx = await getOwnerContext();
  if ('error' in ctx) return { ok: false, fields: [], error: ctx.error };

  for (const field of fields) {
    const { data, error } = await ctx.supabase
      .from('custom_field_definitions')
      .update({ is_active: field.enabled, updated_at: new Date().toISOString() })
      .eq('id', field.id)
      .eq('company_id', ctx.companyId)
      .eq('user_id', ctx.userId)
      .eq('entity_type', 'product')
      .select('id')
      .maybeSingle();

    if (error) return { ok: false, fields: [], error: error.message };
    if (!data) {
      return {
        ok: false,
        fields: [],
        error: `Could not update "${field.label}". Please refresh and try again.`,
      };
    }
  }

  return fetchOwnCustomFields();
}

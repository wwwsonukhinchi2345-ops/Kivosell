import { getSupabaseClient } from '../lib/supabase';
import { resolveAccessibleCompanyWorkspaces } from './teamAccessService';

export interface DemoRequestInput {
  requestedBy: string;
  contactEmail: string;
  contactPhone?: string;
  preferredDate?: string;
  preferredChannel: 'video-call' | 'phone' | 'in-person';
  message?: string;
}

export async function submitOwnDemoRequest(input: DemoRequestInput): Promise<{ ok: boolean; error?: string }> {
  const supabase = await getSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase client is not configured.' };
  const access = await resolveAccessibleCompanyWorkspaces();
  if (!access.ok || !access.userId) return { ok: false, error: access.error || 'Please sign in.' };
  const requestedBy = input.requestedBy.trim();
  const contactEmail = input.contactEmail.trim().toLowerCase();
  if (!requestedBy) return { ok: false, error: 'Please enter your name.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) return { ok: false, error: 'Enter a valid contact email.' };
  if (!['video-call', 'phone', 'in-person'].includes(input.preferredChannel)) return { ok: false, error: 'Choose a valid demo channel.' };
  const preferredDate = input.preferredDate?.trim() || null;
  if (preferredDate && Number.isNaN(Date.parse(preferredDate))) return { ok: false, error: 'Choose a valid preferred date.' };
  const { error } = await supabase.from('product_demo_requests').insert({
    company_id: access.activeWorkspace?.companyId ?? null,
    user_id: access.userId,
    requested_by: requestedBy,
    contact_email: contactEmail,
    contact_phone: input.contactPhone?.trim() || null,
    preferred_date: preferredDate,
    preferred_channel: input.preferredChannel,
    message: input.message?.trim() || null,
    status: 'requested',
  });
  return error ? { ok: false, error: error.message } : { ok: true };
}

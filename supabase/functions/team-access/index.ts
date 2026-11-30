import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const ASSIGNABLE_ROLES = new Set(['admin', 'manager', 'staff', 'viewer']);
const ALLOWED_STATUSES = new Set(['active', 'suspended', 'revoked']);

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
    },
  });
}

function normalizeEmail(raw: unknown): string {
  return typeof raw === 'string' ? raw.trim().toLowerCase() : '';
}

function escapeIlikeLiteral(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}

function normalizeRole(raw: unknown): string {
  return typeof raw === 'string' ? raw.trim().toLowerCase() : '';
}

function isValidHttpsRedirectUrl(raw: unknown): raw is string {
  if (typeof raw !== 'string' || !raw.trim()) return false;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

async function resolveCallerAuthority(
  adminClient: ReturnType<typeof createClient>,
  companyId: number,
  userId: string
): Promise<{
  allowed: boolean;
  isOwner: boolean;
  callerRole: 'owner' | 'admin' | null;
  companyName: string;
}> {
  const { data: company, error: companyErr } = await adminClient
    .from('Companies')
    .select('id, user_id, company_name, name')
    .eq('id', companyId)
    .maybeSingle();

  if (companyErr || !company) {
    return {
      allowed: false,
      isOwner: false,
      callerRole: null,
      companyName: '',
    };
  }

  const companyName =
    (typeof company.company_name === 'string' && company.company_name.trim()) ||
    (typeof company.name === 'string' && company.name.trim()) ||
    `Company #${companyId}`;

  if (company.user_id === userId) {
    return {
      allowed: true,
      isOwner: true,
      callerRole: 'owner',
      companyName,
    };
  }

  const { data: membership } = await adminClient
    .from('company_members')
    .select('id, role, status')
    .eq('company_id', companyId)
    .eq('member_user_id', userId)
    .eq('status', 'active')
    .maybeSingle();

  const roleLower = normalizeRole(membership?.role);
  if (roleLower === 'admin') {
    return {
      allowed: true,
      isOwner: false,
      callerRole: 'admin',
      companyName,
    };
  }

  return {
    allowed: false,
    isOwner: false,
    callerRole: null,
    companyName,
  };
}

async function fetchCompanyNameMap(
  adminClient: ReturnType<typeof createClient>,
  companyIds: number[]
): Promise<Map<number, string>> {
  const map = new Map<number, string>();
  if (companyIds.length === 0) return map;

  const { data } = await adminClient
    .from('Companies')
    .select('id, company_name, name')
    .in('id', companyIds);

  if (Array.isArray(data)) {
    for (const row of data) {
      const idNum = Number(row.id);
      if (!Number.isFinite(idNum)) continue;
      const label =
        (typeof row.company_name === 'string' && row.company_name.trim()) ||
        (typeof row.name === 'string' && row.name.trim()) ||
        `Company #${idNum}`;
      map.set(idNum, label);
    }
  }

  return map;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { status: 200, headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse(
      { error: 'Edge Function server configuration is incomplete' },
      500
    );
  }

  const authHeader = req.headers.get('Authorization') ?? '';
  const tokenMatch = authHeader.match(/^Bearer\s+(.+)$/i);
  const jwt = tokenMatch?.[1]?.trim() ?? '';
  if (!jwt) {
    return jsonResponse({ error: 'Authentication required' }, 401);
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  const { data: userData, error: userErr } = await adminClient.auth.getUser(jwt);
  const authUser = userData?.user ?? null;
  if (userErr || !authUser) {
    return jsonResponse({ error: 'Authentication required' }, 401);
  }

  let body: Record<string, unknown> = {};
  try {
    const parsed = await req.json();
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      body = parsed as Record<string, unknown>;
    }
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body' }, 400);
  }

  const action = typeof body.action === 'string' ? body.action.trim() : '';
  const verifiedEmail = normalizeEmail(authUser.email);

  const isEmailVerified = Boolean(
    authUser.email_confirmed_at ||
      (authUser as { confirmed_at?: string | null }).confirmed_at
  );

  // -----------------------------------------------------------------------
  // Action: list_pending_invites (Invitees check their own pending invites)
  // Strictly uses authUser.email from auth.getUser() — never body.email
  // -----------------------------------------------------------------------
  if (action === 'list_pending_invites') {
    if (!verifiedEmail || !isEmailVerified) {
      return jsonResponse(
        { error: 'Authenticated user does not have a verified email' },
        403
      );
    }

    const { data: pendingRows, error: pendingErr } = await adminClient
      .from('company_members')
      .select('*')
      .ilike('invited_email', escapeIlikeLiteral(verifiedEmail))
      .eq('status', 'invited');

    if (pendingErr) {
      return jsonResponse({ error: pendingErr.message }, 500);
    }

    const nowMs = Date.now();
    const rows = (Array.isArray(pendingRows) ? pendingRows : [])
      .filter((r) => {
        if (normalizeEmail(r.invited_email) !== verifiedEmail) return false;
        if (typeof r.expires_at === 'string' && r.expires_at.trim()) {
          const expMs = Date.parse(r.expires_at);
          if (!Number.isNaN(expMs) && expMs <= nowMs) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const aTs = Date.parse(
          String(a.invited_at || a.created_at || '')
        );
        const bTs = Date.parse(
          String(b.invited_at || b.created_at || '')
        );
        return (Number.isNaN(bTs) ? 0 : bTs) - (Number.isNaN(aTs) ? 0 : aTs);
      });
    const companyIds = Array.from(
      new Set(
        rows
          .map((r) => Number(r.company_id))
          .filter((id) => Number.isFinite(id) && id > 0)
      )
    );
    const companyNames = await fetchCompanyNameMap(adminClient, companyIds);

    const invites = rows.map((row) => {
      const companyIdNum = Number(row.company_id);
      return {
        id: row.id,
        company_id: companyIdNum,
        company_name:
          companyNames.get(companyIdNum) || `Company #${companyIdNum}`,
        role: normalizeRole(row.role) || 'viewer',
        invited_at:
          (typeof row.invited_at === 'string' && row.invited_at) ||
          (typeof row.created_at === 'string' && row.created_at) ||
          null,
      };
    });

    return jsonResponse({
      ok: true,
      invites,
    });
  }

  // -----------------------------------------------------------------------
  // Action: list_my_memberships (Active team memberships for authUser.id)
  // -----------------------------------------------------------------------
  if (action === 'list_my_memberships') {
    const { data: activeRows, error: activeErr } = await adminClient
      .from('company_members')
      .select('*')
      .eq('member_user_id', authUser.id)
      .eq('status', 'active');

    if (activeErr) {
      return jsonResponse({ error: activeErr.message }, 500);
    }

    const rows = (Array.isArray(activeRows) ? activeRows : []).sort((a, b) => {
      const aTs = Date.parse(
        String(a.accepted_at || a.invited_at || a.created_at || '')
      );
      const bTs = Date.parse(
        String(b.accepted_at || b.invited_at || b.created_at || '')
      );
      return (Number.isNaN(bTs) ? 0 : bTs) - (Number.isNaN(aTs) ? 0 : aTs);
    });
    const companyIds = Array.from(
      new Set(
        rows
          .map((r) => Number(r.company_id))
          .filter((id) => Number.isFinite(id) && id > 0)
      )
    );
    const companyNames = await fetchCompanyNameMap(adminClient, companyIds);

    const memberships = rows.map((row) => {
      const companyIdNum = Number(row.company_id);
      return {
        id: row.id,
        company_id: companyIdNum,
        company_name:
          companyNames.get(companyIdNum) || `Company #${companyIdNum}`,
        role: normalizeRole(row.role) || 'viewer',
        status: 'active',
        accepted_at:
          (typeof row.accepted_at === 'string' && row.accepted_at) ||
          (typeof row.created_at === 'string' && row.created_at) ||
          null,
      };
    });

    return jsonResponse({
      ok: true,
      memberships,
    });
  }

  // -----------------------------------------------------------------------
  // Action: accept (Invitee explicitly accepts a verified pending invite)
  // Never trusts frontend-supplied email or unverified company_id alone
  // -----------------------------------------------------------------------
  if (action === 'accept') {
    if (!verifiedEmail || !isEmailVerified) {
      return jsonResponse(
        {
          error:
            'A verified authenticated user email is required to accept invitations',
        },
        403
      );
    }

    const rawInvitationId =
      body.invitation_id ?? body.member_id ?? body.id ?? null;
    const rawCompanyId =
      body.company_id !== undefined && body.company_id !== null
        ? Number(body.company_id)
        : null;

    let pendingRow: Record<string, unknown> | null = null;

    if (rawInvitationId !== null && String(rawInvitationId).trim() !== '') {
      const { data: row, error: rowErr } = await adminClient
        .from('company_members')
        .select('*')
        .eq('id', rawInvitationId)
        .maybeSingle();

      if (rowErr) {
        return jsonResponse({ error: rowErr.message }, 500);
      }
      if (!row) {
        return jsonResponse({ error: 'Invitation not found' }, 404);
      }
      pendingRow = row as Record<string, unknown>;
    } else if (rawCompanyId !== null && Number.isFinite(rawCompanyId)) {
      const { data: rows, error: rowsErr } = await adminClient
        .from('company_members')
        .select('*')
        .eq('company_id', rawCompanyId)
        .ilike('invited_email', escapeIlikeLiteral(verifiedEmail))
        .eq('status', 'invited')
        .limit(5);

      if (rowsErr) {
        return jsonResponse({ error: rowsErr.message }, 500);
      }
      const exactMatch = (rows ?? []).find(
        (r) => normalizeEmail(r.invited_email) === verifiedEmail
      );
      if (!exactMatch) {
        return jsonResponse(
          { error: 'No pending invitation found for your verified email' },
          404
        );
      }
      pendingRow = exactMatch as Record<string, unknown>;
    } else {
      return jsonResponse(
        { error: 'invitation_id is required to accept an invitation' },
        400
      );
    }

    const rowInvitedEmail = normalizeEmail(pendingRow.invited_email);
    if (!rowInvitedEmail || rowInvitedEmail !== verifiedEmail) {
      return jsonResponse(
        { error: 'You are not authorized to accept this invitation' },
        403
      );
    }

    if (
      rawCompanyId !== null &&
      Number.isFinite(rawCompanyId) &&
      Number(pendingRow.company_id) !== rawCompanyId
    ) {
      return jsonResponse(
        { error: 'Invitation does not match the specified company_id' },
        403
      );
    }

    const currentStatus =
      typeof pendingRow.status === 'string'
        ? pendingRow.status.trim().toLowerCase()
        : '';
    if (currentStatus !== 'invited') {
      return jsonResponse(
        { error: `Invitation is already ${currentStatus || 'processed'}` },
        409
      );
    }

    if (
      typeof pendingRow.expires_at === 'string' &&
      pendingRow.expires_at.trim()
    ) {
      const expMs = Date.parse(pendingRow.expires_at);
      if (!Number.isNaN(expMs) && expMs <= Date.now()) {
        return jsonResponse({ error: 'This invitation has expired' }, 410);
      }
    }

    const targetCompanyId = Number(pendingRow.company_id);
    const { data: existingActiveRow, error: existingActiveErr } =
      await adminClient
        .from('company_members')
        .select('id')
        .eq('company_id', targetCompanyId)
        .eq('member_user_id', authUser.id)
        .eq('status', 'active')
        .neq('id', pendingRow.id)
        .maybeSingle();

    if (existingActiveErr) {
      return jsonResponse({ error: existingActiveErr.message }, 500);
    }
    if (existingActiveRow) {
      return jsonResponse(
        { error: 'You are already an active member of this company' },
        409
      );
    }

    const acceptedAt = new Date().toISOString();
    const { data: updatedRow, error: updateErr } = await adminClient
      .from('company_members')
      .update({
        member_user_id: authUser.id,
        status: 'active',
        accepted_at: acceptedAt,
      })
      .eq('id', pendingRow.id)
      .eq('status', 'invited')
      .select('*')
      .maybeSingle();

    if (updateErr) {
      return jsonResponse({ error: updateErr.message }, 500);
    }
    if (!updatedRow) {
      return jsonResponse(
        { error: 'Invitation could not be accepted or was already processed' },
        409
      );
    }

    const acceptedCompanyId = Number(updatedRow.company_id);
    const companyNames = await fetchCompanyNameMap(adminClient, [
      acceptedCompanyId,
    ]);

    return jsonResponse({
      ok: true,
      status: 'active',
      membership: {
        id: updatedRow.id,
        company_id: acceptedCompanyId,
        company_name:
          companyNames.get(acceptedCompanyId) || `Company #${acceptedCompanyId}`,
        role: normalizeRole(updatedRow.role) || 'viewer',
        status: updatedRow.status,
        member_user_id: updatedRow.member_user_id,
        accepted_at: updatedRow.accepted_at ?? acceptedAt,
      },
    });
  }

  // -----------------------------------------------------------------------
  // Owner/Admin-scoped actions: invite | set_status | set_role
  // -----------------------------------------------------------------------
  const companyId = Number(body.company_id);
  if (!Number.isFinite(companyId) || companyId <= 0) {
    return jsonResponse({ error: 'Valid company_id is required' }, 400);
  }

  const authority = await resolveCallerAuthority(
    adminClient,
    companyId,
    authUser.id
  );
  if (!authority.allowed) {
    return jsonResponse(
      { error: 'Only company Owners or Admins can manage team access' },
      403
    );
  }

  if (action === 'invite') {
    const targetEmail = normalizeEmail(body.email);
    const targetRole = normalizeRole(body.role);
    const redirectTo = body.redirect_to;

    if (!targetEmail || !targetEmail.includes('@')) {
      return jsonResponse({ error: 'Valid email is required' }, 400);
    }
    if (!ASSIGNABLE_ROLES.has(targetRole)) {
      return jsonResponse(
        { error: 'You are not allowed to assign this role' },
        403
      );
    }
    if (!authority.isOwner && targetRole === 'admin') {
      return jsonResponse(
        { error: 'You are not allowed to assign this role' },
        403
      );
    }
    if (!isValidHttpsRedirectUrl(redirectTo)) {
      return jsonResponse(
        { error: 'redirect_to is required for the invitation link' },
        400
      );
    }
    if (verifiedEmail && targetEmail === verifiedEmail) {
      return jsonResponse(
        { error: 'You cannot invite your own email address' },
        400
      );
    }

    // Prevent duplicate invitations or duplicate active member rows
    const { data: existingRowsRaw, error: existingErr } = await adminClient
      .from('company_members')
      .select('id, status, invited_email')
      .eq('company_id', companyId)
      .ilike('invited_email', escapeIlikeLiteral(targetEmail));

    if (existingErr) {
      return jsonResponse({ error: existingErr.message }, 500);
    }

    const existingRows = (existingRowsRaw ?? []).filter(
      (r) => normalizeEmail(r.invited_email) === targetEmail
    );

    const activeOrPending = existingRows.find((r) => {
      const st = String(r.status || '').trim().toLowerCase();
      return st === 'invited' || st === 'active';
    });

    if (activeOrPending) {
      return jsonResponse(
        {
          error:
            activeOrPending.status === 'active'
              ? 'This user is already an active member of your company'
              : 'A pending invitation already exists for this email',
        },
        409
      );
    }

    // Send invite email via Supabase Auth for new accounts; detect existing accounts cleanly
    let emailDelivery = 'sent';
    const inviteRes = await adminClient.auth.admin.inviteUserByEmail(
      targetEmail,
      {
        redirectTo,
        data: {
          invited_company_id: companyId,
          invited_role: targetRole,
        },
      }
    );

    if (inviteRes.error) {
      const msg = (inviteRes.error.message ?? '').toLowerCase();
      const errCode = String(
        (inviteRes.error as { code?: unknown }).code ?? ''
      ).toLowerCase();
      if (
        errCode === 'email_exists' ||
        msg.includes('already been registered') ||
        msg.includes('already exists') ||
        msg.includes('already registered')
      ) {
        emailDelivery = 'not_sent_existing_account';
      } else {
        return jsonResponse(
          { error: inviteRes.error.message || 'Failed to send invitation' },
          400
        );
      }
    }

    const { data: companyOwner, error: companyOwnerErr } = await adminClient
      .from('Companies')
      .select('user_id')
      .eq('id', companyId)
      .maybeSingle();

    if (companyOwnerErr) {
      return jsonResponse({ error: companyOwnerErr.message }, 500);
    }
    if (!companyOwner?.user_id) {
      return jsonResponse({ error: 'Company owner record not found' }, 404);
    }

    const revokedRow = (existingRows ?? []).find(
      (r) => String(r.status || '').trim().toLowerCase() === 'revoked'
    );

    const invitePayload = {
      company_id: companyId,
      owner_user_id: companyOwner.user_id,
      invited_email: targetEmail,
      role: targetRole,
      status: 'invited',
      member_user_id: null,
      invited_at: new Date().toISOString(),
      accepted_at: null,
      expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    };

    const mutation = revokedRow
      ? await adminClient
          .from('company_members')
          .update(invitePayload)
          .eq('id', revokedRow.id)
          .select('*')
          .single()
      : await adminClient
          .from('company_members')
          .insert(invitePayload)
          .select('*')
          .single();

    if (mutation.error) {
      return jsonResponse({ error: mutation.error.message }, 500);
    }

    return jsonResponse({
      ok: true,
      status: 'invited',
      email_delivery: emailDelivery,
      member: mutation.data,
    });
  }

  if (action === 'set_role') {
    const memberId = body.member_id;
    const nextRole = normalizeRole(body.role);

    if (!memberId) {
      return jsonResponse({ error: 'member_id is required' }, 400);
    }
    if (!ASSIGNABLE_ROLES.has(nextRole)) {
      return jsonResponse(
        { error: 'You are not allowed to assign this role' },
        403
      );
    }
    if (!authority.isOwner && nextRole === 'admin') {
      return jsonResponse(
        { error: 'You are not allowed to assign this role' },
        403
      );
    }

    const { data: targetRow, error: targetErr } = await adminClient
      .from('company_members')
      .select('id, company_id, role')
      .eq('id', memberId)
      .eq('company_id', companyId)
      .maybeSingle();

    if (targetErr) {
      return jsonResponse({ error: targetErr.message }, 500);
    }
    if (!targetRow) {
      return jsonResponse({ error: 'Team member not found' }, 404);
    }
    if (normalizeRole(targetRow.role) === 'owner') {
      return jsonResponse(
        { error: 'Cannot change the role of the company Owner' },
        403
      );
    }
    if (!authority.isOwner && normalizeRole(targetRow.role) === 'admin') {
      return jsonResponse(
        { error: 'Only the company Owner can modify Admin roles' },
        403
      );
    }

    const { data: updated, error: updateErr } = await adminClient
      .from('company_members')
      .update({ role: nextRole })
      .eq('id', memberId)
      .eq('company_id', companyId)
      .select('*')
      .single();

    if (updateErr) {
      return jsonResponse({ error: updateErr.message }, 500);
    }

    return jsonResponse({ ok: true, member: updated });
  }

  if (action === 'set_status') {
    const memberId = body.member_id;
    const nextStatus =
      typeof body.status === 'string' ? body.status.trim().toLowerCase() : '';

    if (!memberId) {
      return jsonResponse({ error: 'member_id is required' }, 400);
    }
    if (!ALLOWED_STATUSES.has(nextStatus)) {
      return jsonResponse(
        { error: 'Status must be active, suspended, or revoked' },
        400
      );
    }

    const { data: targetRow, error: targetErr } = await adminClient
      .from('company_members')
      .select('id, company_id, role')
      .eq('id', memberId)
      .eq('company_id', companyId)
      .maybeSingle();

    if (targetErr) {
      return jsonResponse({ error: targetErr.message }, 500);
    }
    if (!targetRow) {
      return jsonResponse({ error: 'Team member not found' }, 404);
    }
    if (normalizeRole(targetRow.role) === 'owner') {
      return jsonResponse(
        { error: 'Cannot suspend or revoke the company Owner' },
        403
      );
    }
    if (!authority.isOwner && normalizeRole(targetRow.role) === 'admin') {
      return jsonResponse(
        { error: 'Only the company Owner can change Admin status' },
        403
      );
    }

    const { data: updated, error: updateErr } = await adminClient
      .from('company_members')
      .update({ status: nextStatus })
      .eq('id', memberId)
      .eq('company_id', companyId)
      .select('*')
      .single();

    if (updateErr) {
      return jsonResponse({ error: updateErr.message }, 500);
    }

    return jsonResponse({ ok: true, member: updated });
  }

  return jsonResponse({ error: `Unsupported action: ${action}` }, 400);
});

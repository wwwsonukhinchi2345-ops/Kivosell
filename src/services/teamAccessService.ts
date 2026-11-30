import { getSupabaseClient, resolvePublicAppOrigin } from '../lib/supabase';
import type { TeamMemberRecord, TeamMemberRole } from '../types/accountSettings';
import { TEAM_ROLE_PERMISSIONS } from '../utils/accountSettingsStorage';
import {
  fetchCompanyByIdViaRls,
  fetchOwnCompany,
  getSelectedWorkspaceCompanyId,
  setSelectedWorkspaceCompanyId,
  type CompanyRecord,
} from './companiesService';

export type TeamAccessAction =
  | 'invite'
  | 'accept'
  | 'set_status'
  | 'set_role'
  | 'list_pending_invites'
  | 'list_my_memberships';
export type TeamMemberStatusValue = 'active' | 'suspended' | 'revoked';

export interface PendingTeamInvite {
  id: string;
  companyId: number;
  companyName: string;
  role: TeamMemberRole;
  rawRole: string;
  invitedAt: string;
}

export interface ActiveTeamMembership {
  id: string;
  companyId: number;
  companyName: string;
  role: TeamMemberRole;
  rawRole: string;
  acceptedAt: string;
  status: string;
}

export interface AccessibleCompanyWorkspace {
  companyId: number;
  companyName: string;
  role: TeamMemberRole;
  isOwner: boolean;
  companyRecord: CompanyRecord | null;
}

export interface AccessibleCompanyContextResult {
  ok: boolean;
  unauthenticated?: boolean;
  userId: string | null;
  email: string;
  ownCompany: CompanyRecord | null;
  teamMemberships: ActiveTeamMembership[];
  workspaces: AccessibleCompanyWorkspace[];
  activeWorkspace: AccessibleCompanyWorkspace | null;
  error: string | null;
}

export interface ListPendingInvitesResult {
  ok: boolean;
  unauthenticated?: boolean;
  status: number | null;
  invites: PendingTeamInvite[];
  unsupportedAction?: boolean;
  rawResponse: unknown;
  error: string | null;
}

export interface OwnerTeamAccessContext {
  ok: boolean;
  unauthenticated?: boolean;
  userId: string | null;
  ownerEmail: string | null;
  companyId: number | null;
  companyName: string;
  isOwner?: boolean;
  callerRole?: TeamMemberRole;
  error: string | null;
}

export interface TeamAccessInvocationResult<T = unknown> {
  ok: boolean;
  unauthenticated?: boolean;
  status: number | null;
  action: TeamAccessAction;
  companyId: number | null;
  ownerEmail: string | null;
  data: T | null;
  rawResponse: unknown;
  error: string | null;
}

export interface SupabaseQueryErrorDetails {
  code: string | null;
  message: string;
  details: string | null;
  hint: string | null;
}

export interface FetchTeamMembersRlsResult {
  ok: boolean;
  unauthenticated?: boolean;
  outcome: 'rows_returned' | 'empty_array' | 'query_error';
  status: number | null;
  statusText: string | null;
  count: number | null;
  companyId: number | null;
  ownerEmail: string | null;
  members: TeamMemberRecord[];
  rawRows: Record<string, unknown>[];
  error: string | null;
  errorDetails: SupabaseQueryErrorDetails | null;
}

export function normalizeTeamRoleForEdgeFunction(role: string): string {
  return role.trim().toLowerCase();
}

export function normalizeRoleLabel(rawRole: unknown): TeamMemberRole {
  const value = typeof rawRole === 'string' ? rawRole.trim().toLowerCase() : '';
  if (value === 'owner') return 'Owner';
  if (value === 'admin') return 'Admin';
  if (value === 'staff') return 'Staff';
  if (value === 'viewer') return 'Viewer';
  return 'Manager';
}

function extractErrorDetailsFromInvokeError(err: unknown): {
  status: number | null;
  message: string;
  rawBody: unknown;
} {
  if (!err || typeof err !== 'object') {
    return {
      status: null,
      message: 'Unknown Edge Function error.',
      rawBody: null,
    };
  }

  const errObj = err as {
    message?: string;
    name?: string;
    context?: unknown;
  };

  return {
    status: null,
    message: errObj.message || 'Edge Function request failed.',
    rawBody: errObj.context ?? null,
  };
}

async function readInvokeErrorAsync(err: unknown): Promise<{
  status: number | null;
  message: string;
  rawBody: unknown;
}> {
  const base = extractErrorDetailsFromInvokeError(err);
  if (!err || typeof err !== 'object') return base;

  const ctx = (err as { context?: unknown }).context;
  if (ctx && typeof ctx === 'object' && 'status' in ctx) {
    const resp = ctx as Response;
    const status = typeof resp.status === 'number' ? resp.status : null;
    try {
      const target = typeof resp.clone === 'function' ? resp.clone() : resp;
      const text = await target.text();
      if (text) {
        try {
          const parsed = JSON.parse(text) as Record<string, unknown>;
          const msg =
            (typeof parsed.error === 'string' && parsed.error) ||
            (typeof parsed.message === 'string' && parsed.message) ||
            base.message;
          return { status, message: msg, rawBody: parsed };
        } catch {
          return { status, message: text, rawBody: text };
        }
      }
      return { status, message: base.message, rawBody: null };
    } catch {
      return { status, message: base.message, rawBody: null };
    }
  }

  return base;
}

/**
 * Resolves the current logged-in user's active company context via `supabase.auth.getSession()`
 * and accessible company workspaces (Own Company + active accepted team memberships).
 */
export async function resolveOwnerTeamAccessContext(): Promise<OwnerTeamAccessContext> {
  const ctx = await resolveAccessibleCompanyWorkspaces();
  if (!ctx.ok || !ctx.userId) {
    return {
      ok: false,
      unauthenticated: ctx.unauthenticated,
      userId: ctx.userId,
      ownerEmail: ctx.email || null,
      companyId: null,
      companyName: '',
      error:
        ctx.error ||
        'No active authenticated session. Please sign in first.',
    };
  }

  if (!ctx.activeWorkspace) {
    return {
      ok: false,
      userId: ctx.userId,
      ownerEmail: ctx.email || null,
      companyId: null,
      companyName: '',
      error:
        'Could not resolve an accessible Company record (company_id) for your account.',
    };
  }

  return {
    ok: true,
    userId: ctx.userId,
    ownerEmail: ctx.email || null,
    companyId: ctx.activeWorkspace.companyId,
    companyName: ctx.activeWorkspace.companyName,
    isOwner: ctx.activeWorkspace.isOwner,
    callerRole: ctx.activeWorkspace.role,
    error: null,
  };
}

const INVITEE_SCOPED_ACTIONS = new Set<TeamAccessAction>([
  'accept',
  'list_pending_invites',
  'list_my_memberships',
]);

/**
 * Invokes the `team-access` Edge Function using supported actions:
 * `invite` | `accept` | `set_status` | `set_role` | `list_pending_invites` | `list_my_memberships`.
 */
export async function invokeTeamAccessAction<T = unknown>(
  action: TeamAccessAction,
  payload: Record<string, unknown> = {}
): Promise<TeamAccessInvocationResult<T>> {
  const supabase = await getSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      status: null,
      action,
      companyId: null,
      ownerEmail: null,
      data: null,
      rawResponse: null,
      error: 'Supabase client is not configured.',
    };
  }

  let companyId: number | null = null;
  let ownerEmail: string | null = null;

  if (INVITEE_SCOPED_ACTIONS.has(action)) {
    const { data: sessionData, error: sessionError } =
      await supabase.auth.getSession();
    if (sessionError || !sessionData?.session?.user) {
      return {
        ok: false,
        unauthenticated: true,
        status: 401,
        action,
        companyId: null,
        ownerEmail: null,
        data: null,
        rawResponse: null,
        error:
          sessionError?.message ||
          'Authentication required to access team invitations.',
      };
    }
    ownerEmail = sessionData.session.user.email ?? null;
  } else {
    const ctx = await resolveOwnerTeamAccessContext();
    if (!ctx.ok || ctx.companyId === null) {
      return {
        ok: false,
        unauthenticated: ctx.unauthenticated,
        status: ctx.unauthenticated ? 401 : null,
        action,
        companyId: ctx.companyId,
        ownerEmail: ctx.ownerEmail,
        data: null,
        rawResponse: null,
        error: ctx.error || 'Unable to resolve session and company_id.',
      };
    }
    companyId = ctx.companyId;
    ownerEmail = ctx.ownerEmail;
  }

  const normalizedPayload: Record<string, unknown> = { ...payload };
  if (typeof normalizedPayload.role === 'string') {
    normalizedPayload.role = normalizeTeamRoleForEdgeFunction(
      normalizedPayload.role
    );
  }

  const body =
    companyId !== null
      ? { action, company_id: companyId, ...normalizedPayload }
      : { action, ...normalizedPayload };

  const { data, error } = await supabase.functions.invoke<T>('team-access', {
    body,
  });

  if (error) {
    const parsedErr = await readInvokeErrorAsync(error);
    return {
      ok: false,
      status: parsedErr.status,
      action,
      companyId,
      ownerEmail,
      data: null,
      rawResponse: parsedErr.rawBody ?? { message: parsedErr.message },
      error: parsedErr.message,
    };
  }

  const dataRecord =
    data && typeof data === 'object' && !Array.isArray(data)
      ? (data as Record<string, unknown>)
      : null;

  if (
    dataRecord &&
    (dataRecord.ok === false ||
      (typeof dataRecord.error === 'string' && dataRecord.error.trim() !== ''))
  ) {
    return {
      ok: false,
      status: 200,
      action,
      companyId,
      ownerEmail,
      data,
      rawResponse: data,
      error:
        (typeof dataRecord.error === 'string' && dataRecord.error) ||
        (typeof dataRecord.message === 'string' && dataRecord.message) ||
        'Edge Function returned an error payload.',
    };
  }

  const membershipObj =
    dataRecord &&
    dataRecord.membership &&
    typeof dataRecord.membership === 'object' &&
    !Array.isArray(dataRecord.membership)
      ? (dataRecord.membership as Record<string, unknown>)
      : null;
  const resolvedCompanyId =
    companyId ??
    (membershipObj &&
    Number.isFinite(Number(membershipObj.company_id)) &&
    Number(membershipObj.company_id) > 0
      ? Number(membershipObj.company_id)
      : typeof normalizedPayload.company_id === 'number' &&
          Number.isFinite(normalizedPayload.company_id) &&
          normalizedPayload.company_id > 0
        ? normalizedPayload.company_id
        : null);

  return {
    ok: true,
    status: 200,
    action,
    companyId: resolvedCompanyId,
    ownerEmail,
    data: data ?? null,
    rawResponse: data ?? null,
    error: null,
  };
}

/**
 * Authenticated list operation using Supabase client + RLS on `company_members`
 * (since Edge Function `team-access` v2 only handles invite/accept/set_status/set_role).
 */
export async function fetchTeamMembersViaRls(): Promise<FetchTeamMembersRlsResult> {
  const ctx = await resolveOwnerTeamAccessContext();
  if (!ctx.ok || ctx.companyId === null) {
    const errMsg =
      ctx.error || 'Unable to resolve Owner session and company_id.';
    return {
      ok: false,
      unauthenticated: ctx.unauthenticated,
      outcome: 'query_error',
      status: ctx.unauthenticated ? 401 : null,
      statusText: null,
      count: null,
      companyId: ctx.companyId,
      ownerEmail: ctx.ownerEmail,
      members: [],
      rawRows: [],
      error: errMsg,
      errorDetails: {
        code: ctx.unauthenticated ? 'UNAUTHENTICATED' : 'CONTEXT_ERROR',
        message: errMsg,
        details: null,
        hint: null,
      },
    };
  }

  const supabase = await getSupabaseClient();
  if (!supabase) {
    const errMsg = 'Supabase client is not configured.';
    return {
      ok: false,
      outcome: 'query_error',
      status: null,
      statusText: null,
      count: null,
      companyId: ctx.companyId,
      ownerEmail: ctx.ownerEmail,
      members: [],
      rawRows: [],
      error: errMsg,
      errorDetails: {
        code: 'CLIENT_NOT_CONFIGURED',
        message: errMsg,
        details: null,
        hint: null,
      },
    };
  }

  const { data, error, count, status, statusText } = await supabase
    .from('company_members')
    .select('*', { count: 'exact' })
    .eq('company_id', ctx.companyId);

  if (error) {
    const errorDetails: SupabaseQueryErrorDetails = {
      code: error.code ?? null,
      message: error.message,
      details: error.details ?? null,
      hint: error.hint ?? null,
    };
    if (import.meta.env?.DEV) {
      console.warn('[TeamAccess Dev] fetchTeamMembersViaRls error:', {
        status,
        statusText,
        companyId: ctx.companyId,
        error: errorDetails,
      });
    }
    return {
      ok: false,
      outcome: 'query_error',
      status: typeof status === 'number' ? status : null,
      statusText: statusText ?? null,
      count: typeof count === 'number' ? count : null,
      companyId: ctx.companyId,
      ownerEmail: ctx.ownerEmail,
      members: [],
      rawRows: [],
      error: error.message,
      errorDetails,
    };
  }

  const rawRows = (Array.isArray(data) ? data : []).filter(
    (item): item is Record<string, unknown> =>
      Boolean(item) && typeof item === 'object' && !Array.isArray(item)
  );

  const outcome = rawRows.length > 0 ? 'rows_returned' : 'empty_array';
  if (import.meta.env?.DEV) {
    console.info('[TeamAccess Dev] fetchTeamMembersViaRls result:', {
      outcome,
      status,
      statusText,
      companyId: ctx.companyId,
      returnedRowCount: rawRows.length,
      exactCount: count,
      error: null,
    });
  }

  return {
    ok: true,
    outcome,
    status: typeof status === 'number' ? status : 200,
    statusText: statusText ?? null,
    count: typeof count === 'number' ? count : rawRows.length,
    companyId: ctx.companyId,
    ownerEmail: ctx.ownerEmail,
    members: normalizeCompanyMemberRows(rawRows),
    rawRows,
    error: null,
    errorDetails: null,
  };
}

export async function resolveTeamInviteRedirectUrl(): Promise<
  string | null
> {
  const origin = await resolvePublicAppOrigin();
  if (!origin) return null;
  return new URL('/', origin).toString();
}

export async function inviteTeamMemberViaFunction(params: {
  email: string;
  role: string;
  name?: string;
}): Promise<TeamAccessInvocationResult> {
  const email = params.email.trim().toLowerCase();
  const role = normalizeTeamRoleForEdgeFunction(params.role);
  const name = params.name?.trim();
  const redirectTo = await resolveTeamInviteRedirectUrl();

  if (!redirectTo) {
    return {
      ok: false,
      status: null,
      action: 'invite',
      companyId: null,
      ownerEmail: null,
      data: null,
      rawResponse: null,
      error:
        'Unable to determine a valid public application origin for redirect_to. Open the app via its HTTPS URL or configure APP_URL / VITE_APP_URL.',
    };
  }

  return invokeTeamAccessAction('invite', {
    email,
    role,
    redirect_to: redirectTo,
    ...(name ? { name } : {}),
  });
}

export async function acceptTeamInviteViaFunction(params: {
  invitationId: string;
  companyId?: number;
}): Promise<TeamAccessInvocationResult> {
  return invokeTeamAccessAction('accept', {
    invitation_id: params.invitationId,
    ...(params.companyId !== undefined ? { company_id: params.companyId } : {}),
  });
}

function normalizePendingInviteRows(rawInvites: unknown): PendingTeamInvite[] {
  if (!Array.isArray(rawInvites)) return [];

  const result: PendingTeamInvite[] = [];
  for (const item of rawInvites) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const row = item as Record<string, unknown>;
    const companyIdNum = Number(row.company_id ?? row.companyId);
    if (!Number.isFinite(companyIdNum) || companyIdNum <= 0) continue;

    const rawId = row.id ?? row.invitation_id ?? row.member_id;
    if (rawId === undefined || rawId === null || String(rawId).trim() === '') {
      continue;
    }

    const rawRole =
      typeof row.role === 'string' && row.role.trim()
        ? row.role.trim().toLowerCase()
        : 'viewer';
    const companyName =
      (typeof row.company_name === 'string' && row.company_name.trim()) ||
      (typeof row.companyName === 'string' && row.companyName.trim()) ||
      `Company #${companyIdNum}`;
    const invitedAtRaw =
      (typeof row.invited_at === 'string' && row.invited_at) ||
      (typeof row.invitedAt === 'string' && row.invitedAt) ||
      (typeof row.created_at === 'string' && row.created_at) ||
      '';

    result.push({
      id: String(rawId),
      companyId: companyIdNum,
      companyName,
      role: normalizeRoleLabel(rawRole),
      rawRole,
      invitedAt: invitedAtRaw ? invitedAtRaw.slice(0, 10) : '',
    });
  }
  return result;
}

/**
 * Queries `team-access` (`action: "list_pending_invites"`).
 * Backend resolves the invitee strictly from `auth.getUser()` verified email.
 */
export async function listPendingTeamInvitesViaFunction(): Promise<ListPendingInvitesResult> {
  const res = await invokeTeamAccessAction<{
    ok?: boolean;
    invites?: unknown;
  }>('list_pending_invites', {});

  if (!res.ok) {
    const errLower = (res.error || '').toLowerCase();
    const unsupportedAction =
      res.status === 400 &&
      (errLower.includes('unsupported action') ||
        errLower.includes('list_pending_invites'));
    return {
      ok: false,
      unauthenticated: res.unauthenticated,
      status: res.status,
      invites: [],
      unsupportedAction,
      rawResponse: res.rawResponse,
      error: res.error,
    };
  }

  const rawInvites =
    res.data && typeof res.data === 'object' && 'invites' in res.data
      ? (res.data as { invites?: unknown }).invites
      : [];

  return {
    ok: true,
    status: res.status ?? 200,
    invites: normalizePendingInviteRows(rawInvites),
    rawResponse: res.rawResponse,
    error: null,
  };
}

/**
 * Loads the authenticated user's active team memberships (`status = 'active'`)
 * via `team-access` (`action: "list_my_memberships"`) with RLS fallback on `company_members`.
 */
export async function fetchActiveTeamMemberships(): Promise<
  ActiveTeamMembership[]
> {
  const fnRes = await invokeTeamAccessAction<{
    ok?: boolean;
    memberships?: unknown;
  }>('list_my_memberships', {});

  if (fnRes.ok && fnRes.data && Array.isArray(fnRes.data.memberships)) {
    const parsed: ActiveTeamMembership[] = [];
    for (const item of fnRes.data.memberships) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
      const row = item as Record<string, unknown>;
      const companyIdNum = Number(row.company_id ?? row.companyId);
      if (!Number.isFinite(companyIdNum) || companyIdNum <= 0) continue;
      const rawRole =
        typeof row.role === 'string' && row.role.trim()
          ? row.role.trim().toLowerCase()
          : 'viewer';
      const acceptedAt =
        (typeof row.accepted_at === 'string' && row.accepted_at) ||
        (typeof row.created_at === 'string' && row.created_at) ||
        '';
      parsed.push({
        id: String(row.id ?? `${companyIdNum}-${parsed.length}`),
        companyId: companyIdNum,
        companyName:
          (typeof row.company_name === 'string' && row.company_name.trim()) ||
          `Company #${companyIdNum}`,
        role: normalizeRoleLabel(rawRole),
        rawRole,
        acceptedAt: acceptedAt ? acceptedAt.slice(0, 10) : '',
        status: 'active',
      });
    }
    return parsed;
  }

  // Fallback to RLS query on company_members for active memberships of authUser.id
  const supabase = await getSupabaseClient();
  if (!supabase) return [];

  const { data: sessionData } = await supabase.auth.getSession();
  const userId = sessionData.session?.user?.id;
  if (!userId) return [];

  const { data: memberRows, error } = await supabase
    .from('company_members')
    .select('*')
    .eq('member_user_id', userId)
    .eq('status', 'active');

  if (error || !Array.isArray(memberRows)) return [];

  const results: ActiveTeamMembership[] = [];
  for (const rawRow of memberRows) {
    if (!rawRow || typeof rawRow !== 'object') continue;
    const row = rawRow as Record<string, unknown>;
    const companyIdNum = Number(row.company_id);
    if (!Number.isFinite(companyIdNum) || companyIdNum <= 0) continue;

    const companyRec = await fetchCompanyByIdViaRls(companyIdNum);
    const companyName =
      companyRec?.company_name?.trim() ||
      companyRec?.name?.trim() ||
      `Company #${companyIdNum}`;
    const rawRole =
      typeof row.role === 'string' && row.role.trim()
        ? row.role.trim().toLowerCase()
        : 'viewer';
    const acceptedAt =
      (typeof row.accepted_at === 'string' && row.accepted_at) ||
      (typeof row.created_at === 'string' && row.created_at) ||
      '';

    results.push({
      id: String(row.id ?? `${companyIdNum}-${results.length}`),
      companyId: companyIdNum,
      companyName,
      role: normalizeRoleLabel(rawRole),
      rawRole,
      acceptedAt: acceptedAt ? acceptedAt.slice(0, 10) : '',
      status: 'active',
    });
  }

  return results;
}

/**
 * Resolves all companies accessible to the authenticated user:
 * - Their own `"Companies"` row (Owner, always preserved)
 * - Active accepted team memberships (`company_members` with `status = 'active'`)
 */
export async function resolveAccessibleCompanyWorkspaces(): Promise<AccessibleCompanyContextResult> {
  const supabase = await getSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      userId: null,
      email: '',
      ownCompany: null,
      teamMemberships: [],
      workspaces: [],
      activeWorkspace: null,
      error: 'Supabase client is not configured.',
    };
  }

  const { data: sessionData, error: sessionError } =
    await supabase.auth.getSession();
  const user = sessionData.session?.user ?? null;
  if (sessionError || !user) {
    return {
      ok: false,
      unauthenticated: true,
      userId: null,
      email: '',
      ownCompany: null,
      teamMemberships: [],
      workspaces: [],
      activeWorkspace: null,
      error:
        sessionError?.message ||
        'No active authenticated Supabase session.',
    };
  }

  const [ownCompanyRes, teamMemberships] = await Promise.all([
    fetchOwnCompany(),
    fetchActiveTeamMemberships(),
  ]);

  const ownCompany = ownCompanyRes.ok ? ownCompanyRes.company : null;
  const workspaces: AccessibleCompanyWorkspace[] = [];

  if (ownCompany) {
    workspaces.push({
      companyId: ownCompany.id,
      companyName:
        ownCompany.company_name?.trim() ||
        ownCompany.name?.trim() ||
        `Company #${ownCompany.id}`,
      role: 'Owner',
      isOwner: true,
      companyRecord: ownCompany,
    });
  }

  for (const membership of teamMemberships) {
    if (ownCompany && membership.companyId === ownCompany.id) continue;
    if (workspaces.some((w) => w.companyId === membership.companyId)) continue;

    const rlsCompany = await fetchCompanyByIdViaRls(membership.companyId);
    const resolvedName =
      rlsCompany?.company_name?.trim() ||
      rlsCompany?.name?.trim() ||
      membership.companyName;

    workspaces.push({
      companyId: membership.companyId,
      companyName: resolvedName,
      role: membership.role,
      isOwner: false,
      companyRecord: rlsCompany ?? {
        id: membership.companyId,
        user_id: '',
        company_name: resolvedName,
        name: resolvedName,
        currency: 'INR',
        domain: null,
        phone_number: null,
        address: null,
        about_you: null,
        business_category: null,
        business_type: null,
        gstin: null,
        website_url: null,
        contact_person: null,
        facebook_page: null,
        instagram: null,
        youtube_channel: null,
        twitter_x: null,
        whatsapp_business_number: null,
        logo_url: null,
        created_at: membership.acceptedAt || '',
        updated_at: membership.acceptedAt || '',
      },
    });
  }

  const selectedId = getSelectedWorkspaceCompanyId(user.id);
  const activeWorkspace =
    (selectedId !== null
      ? workspaces.find((w) => w.companyId === selectedId)
      : undefined) ??
    workspaces[0] ??
    null;

  if (selectedId !== null && activeWorkspace && activeWorkspace.companyId !== selectedId) {
    setSelectedWorkspaceCompanyId(user.id, activeWorkspace.companyId);
  }

  return {
    ok: true,
    userId: user.id,
    email: (user.email || ownCompanyRes.email || '').trim(),
    ownCompany,
    teamMemberships,
    workspaces,
    activeWorkspace,
    error: null,
  };
}

export async function setTeamMemberRoleViaFunction(params: {
  memberId: string;
  role: string;
}): Promise<TeamAccessInvocationResult> {
  return invokeTeamAccessAction('set_role', {
    member_id: params.memberId,
    role: normalizeTeamRoleForEdgeFunction(params.role),
  });
}

export async function setTeamMemberStatusViaFunction(params: {
  memberId: string;
  status: TeamMemberStatusValue;
}): Promise<TeamAccessInvocationResult> {
  return invokeTeamAccessAction('set_status', {
    member_id: params.memberId,
    status: params.status,
  });
}

export function normalizeCompanyMemberRows(
  rows: unknown
): TeamMemberRecord[] {
  if (!Array.isArray(rows)) return [];

  return rows
    .filter(
      (item): item is Record<string, unknown> =>
        Boolean(item) && typeof item === 'object' && !Array.isArray(item)
    )
    .filter((row) => {
      const statusText =
        typeof row.status === 'string' ? row.status.trim().toLowerCase() : '';
      return statusText !== 'revoked';
    })
    .map((row, idx) => {
      const role = normalizeRoleLabel(row.role);
      const statusText =
        typeof row.status === 'string' ? row.status.trim().toLowerCase() : '';
      const isActive =
        statusText === 'active'
          ? true
          : statusText === 'suspended' ||
              statusText === 'revoked' ||
              statusText === 'inactive' ||
              statusText === 'pending' ||
              statusText === 'invited'
            ? false
            : typeof row.is_active === 'boolean'
              ? row.is_active
              : typeof row.isActive === 'boolean'
                ? row.isActive
                : true;

      const email =
        (typeof row.email === 'string' && row.email) ||
        (typeof row.invited_email === 'string' && row.invited_email) ||
        (typeof row.member_email === 'string' && row.member_email) ||
        '';
      const name =
        (typeof row.name === 'string' && row.name.trim()) ||
        (typeof row.full_name === 'string' && row.full_name.trim()) ||
        (typeof row.display_name === 'string' && row.display_name.trim()) ||
        (email ? email.split('@')[0] : `Member ${idx + 1}`);

      const rawId = row.id ?? row.member_id ?? `${email || 'member'}-${idx}`;
      const perms = Array.isArray(row.permissions)
        ? row.permissions.filter((p): p is string => typeof p === 'string')
        : TEAM_ROLE_PERMISSIONS[role];

      const rawDate =
        (typeof row.created_at === 'string' && row.created_at) ||
        (typeof row.invited_at === 'string' && row.invited_at) ||
        (typeof row.added_at === 'string' && row.added_at) ||
        '';

      return {
        id: String(rawId),
        name,
        email,
        role,
        permissions: perms,
        isActive,
        addedAt: rawDate ? rawDate.slice(0, 10) : '',
      };
    });
}

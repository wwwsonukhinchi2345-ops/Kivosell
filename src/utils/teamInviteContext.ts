export const TEAM_INVITE_CONTEXT_STORAGE_KEY = 'kivosell_team_invite_context_v1';

export interface TeamInviteFlowContext {
  isInviteFlow: boolean;
  companyIdHint?: number | null;
  emailHint?: string | null;
  capturedAt: number;
}

export interface InviteUrlSignals {
  isInviteUrl: boolean;
  companyIdHint: number | null;
  tokenHash: string | null;
  urlType: string | null;
  hashAccessToken: string | null;
  hashRefreshToken: string | null;
  hashType: string | null;
  queryCode: string | null;
  errorCode: string | null;
  errorDescription: string | null;
  errorMessage: string | null;
}

function parsePositiveInt(raw: string | null | undefined): number | null {
  if (!raw || !raw.trim()) return null;
  const num = Number(raw.trim());
  return Number.isInteger(num) && num > 0 ? num : null;
}

export function extractInviteUrlSignals(locationLike?: {
  search?: string;
  hash?: string;
}): InviteUrlSignals {
  const search =
    locationLike?.search ??
    (typeof window !== 'undefined' ? window.location.search : '');
  const hash =
    locationLike?.hash ??
    (typeof window !== 'undefined' ? window.location.hash : '');

  const searchParams = new URLSearchParams(search);
  const rawHash = hash.startsWith('#') ? hash.slice(1) : hash;
  const hashParams = new URLSearchParams(rawHash);

  const mode = (searchParams.get('mode') || '').trim().toLowerCase();
  const inviteFlag = (searchParams.get('invite') || '').trim().toLowerCase();
  const urlType = (searchParams.get('type') || '').trim().toLowerCase() || null;
  const hashType = (hashParams.get('type') || '').trim().toLowerCase() || null;
  const tokenHash = searchParams.get('token_hash');
  const hashAccessToken = hashParams.get('access_token');
  const hashRefreshToken = hashParams.get('refresh_token');
  const queryCode = searchParams.get('code');

  const companyIdHint =
    parsePositiveInt(searchParams.get('company_id')) ??
    parsePositiveInt(searchParams.get('invited_company_id')) ??
    parsePositiveInt(hashParams.get('company_id')) ??
    null;

  const isInviteUrl =
    urlType === 'invite' ||
    hashType === 'invite' ||
    mode === 'team-invite' ||
    inviteFlag === '1' ||
    inviteFlag === 'true' ||
    companyIdHint !== null;

  const errorCode =
    searchParams.get('error_code') || hashParams.get('error_code');
  const errorDescription =
    searchParams.get('error_description') || hashParams.get('error_description');

  const errorMessage =
    isInviteUrl && (errorDescription || errorCode)
      ? errorDescription ||
        'This team invitation link is invalid or has expired. Ask your company Owner or Admin for a new invitation or sign in with your invited email.'
      : null;

  return {
    isInviteUrl,
    companyIdHint,
    tokenHash,
    urlType,
    hashAccessToken,
    hashRefreshToken,
    hashType,
    queryCode,
    errorCode,
    errorDescription,
    errorMessage,
  };
}

const TEAM_INVITE_CONTEXT_TTL_MS = 24 * 60 * 60 * 1000;

export function userHasInviteMetadata(
  user:
    | {
        user_metadata?: Record<string, unknown> | null;
      }
    | null
    | undefined
): boolean {
  const meta = user?.user_metadata;
  if (!meta || typeof meta !== 'object') return false;
  if (meta.is_team_invite === true || meta.is_team_invite === 'true') {
    return true;
  }
  const rawId = meta.invited_company_id;
  if (typeof rawId === 'number') {
    return Number.isInteger(rawId) && rawId > 0;
  }
  if (typeof rawId === 'string') {
    return parsePositiveInt(rawId) !== null;
  }
  return false;
}

export function getInviteCompanyIdFromMetadata(
  user:
    | {
        user_metadata?: Record<string, unknown> | null;
      }
    | null
    | undefined
): number | null {
  const meta = user?.user_metadata;
  if (!meta || typeof meta !== 'object') return null;
  const rawId = meta.invited_company_id;
  if (typeof rawId === 'number') {
    return Number.isInteger(rawId) && rawId > 0 ? rawId : null;
  }
  if (typeof rawId === 'string') {
    return parsePositiveInt(rawId);
  }
  return null;
}

function parseTeamInviteContextRaw(raw: string | null): TeamInviteFlowContext | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return null;
    }
    const obj = parsed as Record<string, unknown>;
    if (obj.isInviteFlow !== true) return null;
    const companyIdHint =
      typeof obj.companyIdHint === 'number' &&
      Number.isInteger(obj.companyIdHint) &&
      obj.companyIdHint > 0
        ? obj.companyIdHint
        : null;
    const emailHint =
      typeof obj.emailHint === 'string' && obj.emailHint.trim()
        ? obj.emailHint.trim().toLowerCase()
        : null;
    const capturedAt =
      typeof obj.capturedAt === 'number' && Number.isFinite(obj.capturedAt)
        ? obj.capturedAt
        : Date.now();
    if (Date.now() - capturedAt > TEAM_INVITE_CONTEXT_TTL_MS) {
      return null;
    }
    return {
      isInviteFlow: true,
      companyIdHint,
      emailHint,
      capturedAt,
    };
  } catch {
    return null;
  }
}

export function getTeamInviteContext(): TeamInviteFlowContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const fromLocal = parseTeamInviteContextRaw(
      window.localStorage.getItem(TEAM_INVITE_CONTEXT_STORAGE_KEY)
    );
    if (fromLocal) return fromLocal;

    // Clear stale localStorage if expired
    if (window.localStorage.getItem(TEAM_INVITE_CONTEXT_STORAGE_KEY)) {
      window.localStorage.removeItem(TEAM_INVITE_CONTEXT_STORAGE_KEY);
    }

    const fromSession = parseTeamInviteContextRaw(
      window.sessionStorage.getItem(TEAM_INVITE_CONTEXT_STORAGE_KEY)
    );
    if (fromSession) {
      window.localStorage.setItem(
        TEAM_INVITE_CONTEXT_STORAGE_KEY,
        JSON.stringify(fromSession)
      );
      return fromSession;
    }
    return null;
  } catch {
    return null;
  }
}

export function setTeamInviteContext(
  ctx: TeamInviteFlowContext | null
): void {
  if (typeof window === 'undefined') return;
  try {
    if (!ctx || !ctx.isInviteFlow) {
      window.localStorage.removeItem(TEAM_INVITE_CONTEXT_STORAGE_KEY);
      window.sessionStorage.removeItem(TEAM_INVITE_CONTEXT_STORAGE_KEY);
      return;
    }
    const serialized = JSON.stringify({
      isInviteFlow: true,
      companyIdHint: ctx.companyIdHint ?? null,
      emailHint: ctx.emailHint ?? null,
      capturedAt: ctx.capturedAt || Date.now(),
    });
    window.localStorage.setItem(TEAM_INVITE_CONTEXT_STORAGE_KEY, serialized);
    window.sessionStorage.setItem(TEAM_INVITE_CONTEXT_STORAGE_KEY, serialized);
  } catch {
    // ignore storage errors
  }
}

export function clearTeamInviteContext(): void {
  setTeamInviteContext(null);
}

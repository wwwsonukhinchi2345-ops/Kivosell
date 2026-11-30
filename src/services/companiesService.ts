import type { Session, SupabaseClient, User } from '@supabase/supabase-js';
import {
  getPublicAppOrigin,
  getSupabaseClient,
  resolvePublicAppOrigin,
} from '../lib/supabase';
import type { BusinessTypeOption, CompanyDetailsData } from '../types/settings';
import {
  clearTeamInviteContext,
  getTeamInviteContext,
  setTeamInviteContext,
  userHasInviteMetadata,
} from '../utils/teamInviteContext';

const COMPANIES_TABLE = 'Companies';

const COMPANY_SELECT_COLUMNS = [
  'id',
  'user_id',
  'company_name',
  'name',
  'currency',
  'domain',
  'phone_number',
  'address',
  'about_you',
  'business_category',
  'business_type',
  'gstin',
  'website_url',
  'contact_person',
  'facebook_page',
  'instagram',
  'youtube_channel',
  'twitter_x',
  'whatsapp_business_number',
  'logo_url',
  'created_at',
  'updated_at',
].join(', ');

// Per-user in-flight mutex prevents duplicate concurrent INSERTs during signup / auth state listeners
const inFlightEnsureByUserId = new Map<string, Promise<SaveCompanyResult>>();

export interface CompanyRecord {
  id: number;
  user_id: string;
  company_name: string | null;
  name: string | null;
  currency: string | null;
  domain: string | null;
  phone_number: string | null;
  address: string | null;
  about_you: string | null;
  business_category: string | null;
  business_type: string | null;
  gstin: string | null;
  website_url: string | null;
  contact_person: string | null;
  facebook_page: string | null;
  instagram: string | null;
  youtube_channel: string | null;
  twitter_x: string | null;
  whatsapp_business_number: string | null;
  logo_url: string | null;
  created_at: string;
  updated_at: string;
}

export type CompanyEditablePatch = Partial<{
  company_name: string;
  name: string;
  currency: string;
  domain: string;
  phone_number: string;
  address: string;
  about_you: string;
  business_category: string;
  business_type: string;
  gstin: string;
  website_url: string;
  contact_person: string;
  facebook_page: string;
  instagram: string;
  youtube_channel: string;
  twitter_x: string;
  whatsapp_business_number: string;
  logo_url: string | null;
}>;

export interface FetchCompanyResult {
  ok: boolean;
  company: CompanyRecord | null;
  user: User | null;
  email: string;
  notConfigured?: boolean;
  unauthenticated?: boolean;
  error?: string;
}

export interface SaveCompanyResult {
  ok: boolean;
  company: CompanyRecord | null;
  created?: boolean;
  missingRecord?: boolean;
  error?: string;
}

export interface EmailSignupResult {
  ok: boolean;
  needsEmailConfirmation?: boolean;
  session?: Session | null;
  user?: User | null;
  company?: CompanyRecord | null;
  pendingCompanyName?: string;
  error?: string;
}

export type SignInErrorKind =
  | 'unconfirmed_email'
  | 'unregistered_email'
  | 'invalid_credentials'
  | 'rate_limited'
  | 'network'
  | 'config'
  | 'unknown';

export interface EmailSignInResult {
  ok: boolean;
  session?: Session | null;
  user?: User | null;
  company?: CompanyRecord | null;
  emailUnconfirmed?: boolean;
  errorKind?: SignInErrorKind;
  error?: string;
}

export function classifySupabaseSignInError(error: {
  message?: string;
  code?: string;
  status?: number;
  name?: string;
}): {
  errorKind: SignInErrorKind;
  emailUnconfirmed: boolean;
  message: string;
} {
  const rawMessage = (error.message ?? '').trim();
  const lower = rawMessage.toLowerCase();
  const code = (error.code ?? '').trim().toLowerCase();

  if (
    code === 'email_not_confirmed' ||
    lower.includes('email not confirmed') ||
    lower.includes('not confirmed')
  ) {
    return {
      errorKind: 'unconfirmed_email',
      emailUnconfirmed: true,
      message:
        'Your email address is not confirmed yet. Open the confirmation link sent to your inbox, or resend the confirmation email below.',
    };
  }

  if (
    code === 'user_not_found' ||
    lower.includes('user not found') ||
    lower.includes('no user found') ||
    lower.includes('email not found')
  ) {
    return {
      errorKind: 'unregistered_email',
      emailUnconfirmed: false,
      message:
        'No account was found with this email address. Please check for typos or create a new account using Sign Up.',
    };
  }

  if (
    code === 'invalid_credentials' ||
    lower.includes('invalid login credentials') ||
    lower.includes('invalid credentials')
  ) {
    return {
      errorKind: 'invalid_credentials',
      emailUnconfirmed: false,
      message:
        'Incorrect password or unregistered email. Double-check your password, confirm your email if you recently signed up, or sign up with Email if you have not created an email account yet.',
    };
  }

  if (code === 'user_banned' || lower.includes('user is banned')) {
    return {
      errorKind: 'unknown',
      emailUnconfirmed: false,
      message: 'This account is currently disabled. Please contact support.',
    };
  }

  if (
    code === 'over_request_rate_limit' ||
    error.status === 429 ||
    lower.includes('too many requests') ||
    lower.includes('rate limit')
  ) {
    return {
      errorKind: 'rate_limited',
      emailUnconfirmed: false,
      message: 'Too many sign-in attempts. Please wait a minute and try again.',
    };
  }

  if (
    error.name === 'AuthRetryableFetchError' ||
    lower.includes('failed to fetch') ||
    lower.includes('network')
  ) {
    return {
      errorKind: 'network',
      emailUnconfirmed: false,
      message:
        'Unable to reach Supabase authentication. Check your internet connection and try again.',
    };
  }

  return {
    errorKind: 'unknown',
    emailUnconfirmed: false,
    message: rawMessage || 'Unable to sign in.',
  };
}

const VALID_BUSINESS_TYPES: readonly BusinessTypeOption[] = [
  'Manufacturer',
  'Wholesaler',
  'Distributor',
  'Retailer',
  'Other',
];

function normalizeBusinessType(value: string | null | undefined): BusinessTypeOption | '' {
  const trimmed = (value ?? '').trim();
  return VALID_BUSINESS_TYPES.find((item) => item === trimmed) ?? '';
}

export function mapCompanyRecordToDetails(
  record: CompanyRecord | null,
  authenticatedEmail: string,
  fallback?: Partial<CompanyDetailsData>
): CompanyDetailsData {
  return {
    name: record?.name ?? fallback?.name ?? '',
    companyName: record?.company_name ?? fallback?.companyName ?? '',
    businessLogoUrl: record?.logo_url ?? fallback?.businessLogoUrl ?? '',
    currency: (record?.currency ?? fallback?.currency ?? 'INR') || 'INR',
    domain: record?.domain ?? fallback?.domain ?? '',
    emailAddress: authenticatedEmail || fallback?.emailAddress || '',
    mobileNumber: record?.phone_number ?? fallback?.mobileNumber ?? '',
    businessAddress: record?.address ?? fallback?.businessAddress ?? '',
    aboutYou: record?.about_you ?? fallback?.aboutYou ?? '',
    businessCategory:
      record?.business_category ?? fallback?.businessCategory ?? '',
    businessType:
      record?.business_type != null
        ? normalizeBusinessType(record.business_type)
        : fallback?.businessType ?? '',
    gstin: record?.gstin ?? fallback?.gstin ?? '',
    websiteUrl: record?.website_url ?? fallback?.websiteUrl ?? '',
    contactPerson: record?.contact_person ?? fallback?.contactPerson ?? '',
    facebookPage: record?.facebook_page ?? fallback?.facebookPage ?? '',
    instagram: record?.instagram ?? fallback?.instagram ?? '',
    youtubeChannel: record?.youtube_channel ?? fallback?.youtubeChannel ?? '',
    twitterHandle: record?.twitter_x ?? fallback?.twitterHandle ?? '',
    whatsappBusinessNumber:
      record?.whatsapp_business_number ??
      fallback?.whatsappBusinessNumber ??
      '',
  };
}

const DETAILS_KEY_TO_COLUMN: Partial<
  Record<keyof CompanyDetailsData, keyof CompanyEditablePatch>
> = {
  name: 'name',
  companyName: 'company_name',
  businessLogoUrl: 'logo_url',
  currency: 'currency',
  domain: 'domain',
  mobileNumber: 'phone_number',
  businessAddress: 'address',
  aboutYou: 'about_you',
  businessCategory: 'business_category',
  businessType: 'business_type',
  gstin: 'gstin',
  websiteUrl: 'website_url',
  contactPerson: 'contact_person',
  facebookPage: 'facebook_page',
  instagram: 'instagram',
  youtubeChannel: 'youtube_channel',
  twitterHandle: 'twitter_x',
  whatsappBusinessNumber: 'whatsapp_business_number',
};

export function getCompanyColumnForDetailKey(
  key: keyof CompanyDetailsData
): keyof CompanyEditablePatch | null {
  return DETAILS_KEY_TO_COLUMN[key] ?? null;
}

async function queryOwnCompanyRow(supabase: SupabaseClient, userId: string) {
  const res = await supabase
    .from(COMPANIES_TABLE)
    .select(COMPANY_SELECT_COLUMNS)
    .eq('user_id', userId)
    .order('id', { ascending: true })
    .limit(1)
    .maybeSingle();

  return {
    data: (res.data as unknown as CompanyRecord | null) ?? null,
    error: res.error,
  };
}

export async function getAuthenticatedSupabaseSession(): Promise<{
  configured: boolean;
  session: Session | null;
  user: User | null;
}> {
  const supabase = await getSupabaseClient();
  if (!supabase) {
    return { configured: false, session: null, user: null };
  }

  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session) {
    return { configured: true, session: null, user: null };
  }

  return {
    configured: true,
    session: data.session,
    user: data.session.user ?? null,
  };
}

async function resolveAuthenticatedUser(supabase: SupabaseClient): Promise<{
  user: User | null;
  email: string;
}> {
  const { data: sessionData } = await supabase.auth.getSession();
  const sessionUser = sessionData.session?.user ?? null;

  const { data: userData, error: userError } = await supabase.auth.getUser();
  const resolvedUser = !userError && userData.user ? userData.user : sessionUser;

  if (!resolvedUser) {
    return { user: null, email: '' };
  }

  const email = (resolvedUser.email || sessionUser?.email || '').trim();
  return { user: resolvedUser, email };
}

/**
 * Fetches the authenticated merchant's record from `"Companies"` and reads
 * the user's email from the authenticated Supabase Auth session.
 * Scoped by `.eq('user_id', user.id)` and enforced by Supabase Row Level Security.
 */
export async function fetchOwnCompany(): Promise<FetchCompanyResult> {
  const supabase = await getSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      company: null,
      user: null,
      email: '',
      notConfigured: true,
      error:
        'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.',
    };
  }

  const { user, email } = await resolveAuthenticatedUser(supabase);
  if (!user) {
    return {
      ok: false,
      company: null,
      user: null,
      email: '',
      unauthenticated: true,
      error: 'No authenticated Supabase user session.',
    };
  }

  const { data, error } = await queryOwnCompanyRow(supabase, user.id);

  if (error) {
    return {
      ok: false,
      company: null,
      user,
      email,
      error: error.message || 'Unable to load company profile from Supabase.',
    };
  }

  return {
    ok: true,
    company: data,
    user,
    email,
  };
}

/**
 * Creates a single `"Companies"` row during Signup if one does not already exist.
 * Deduplicates concurrent calls per `user_id` to prevent duplicate signup-triggered inserts.
 */
export async function ensureCompanyForUser(
  companyName: string
): Promise<SaveCompanyResult> {
  const supabase = await getSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      company: null,
      error:
        'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.',
    };
  }

  const { user } = await resolveAuthenticatedUser(supabase);
  if (!user) {
    return {
      ok: false,
      company: null,
      error: 'Authentication required to save company profile.',
    };
  }

  const existingPromise = inFlightEnsureByUserId.get(user.id);
  if (existingPromise) {
    return existingPromise;
  }

  const trimmedName = companyName.trim();

  const runEnsure = (async (): Promise<SaveCompanyResult> => {
    const { data: existingRow, error: selectError } = await queryOwnCompanyRow(
      supabase,
      user.id
    );

    if (selectError) {
      return {
        ok: false,
        company: null,
        error:
          selectError.message ||
          'Unable to verify existing company profile in Supabase.',
      };
    }

    if (existingRow) {
      return {
        ok: true,
        company: existingRow,
        created: false,
      };
    }

    if (!trimmedName) {
      return {
        ok: true,
        company: null,
        created: false,
      };
    }

    const { data, error } = await supabase
      .from(COMPANIES_TABLE)
      .insert({
        user_id: user.id,
        company_name: trimmedName,
      })
      .select(COMPANY_SELECT_COLUMNS)
      .single();

    if (error) {
      const retry = await queryOwnCompanyRow(supabase, user.id);
      if (!retry.error && retry.data) {
        return {
          ok: true,
          company: retry.data,
          created: false,
        };
      }

      return {
        ok: false,
        company: null,
        error: error.message || 'Unable to create company record in Supabase.',
      };
    }

    return {
      ok: true,
      company: data as unknown as CompanyRecord,
      created: true,
    };
  })().finally(() => {
    inFlightEnsureByUserId.delete(user.id);
  });

  inFlightEnsureByUserId.set(user.id, runEnsure);
  return runEnsure;
}

/**
 * Updates the existing `"Companies"` record belonging to the logged-in user
 * (`eq('user_id', user.id)`) and reloads from Supabase to confirm saved values.
 * Never inserts a duplicate row on Company Profile edits.
 */
export async function updateOwnCompanyProfile(
  patch: CompanyEditablePatch
): Promise<SaveCompanyResult> {
  if ('company_name' in patch && !(patch.company_name ?? '').trim()) {
    return {
      ok: false,
      company: null,
      error: 'Company Name cannot be empty.',
    };
  }

  const supabase = await getSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      company: null,
      error: 'Supabase is not configured.',
    };
  }

  const { user } = await resolveAuthenticatedUser(supabase);
  if (!user) {
    return {
      ok: false,
      company: null,
      error:
        'Please sign in with your Supabase account before updating Company Profile.',
    };
  }

  const { data: existingRow, error: selectError } = await queryOwnCompanyRow(
    supabase,
    user.id
  );

  if (selectError) {
    return {
      ok: false,
      company: null,
      error:
        selectError.message ||
        'Unable to verify your existing company record in Supabase.',
    };
  }

  if (!existingRow) {
    return {
      ok: false,
      company: null,
      missingRecord: true,
      error:
        'No existing company record found for your account. Company records are created during signup.',
    };
  }

  const { error: updateError } = await supabase
    .from(COMPANIES_TABLE)
    .update({
      ...patch,
      updated_at: new Date().toISOString(),
    })
    .eq('id', existingRow.id)
    .eq('user_id', user.id);

  if (updateError) {
    return {
      ok: false,
      company: null,
      error: updateError.message || 'Unable to save changes to Supabase.',
    };
  }

  const refreshed = await fetchOwnCompany();
  if (!refreshed.ok || !refreshed.company) {
    return {
      ok: false,
      company: null,
      error:
        refreshed.error ||
        'Changes were saved, but reloading company profile failed.',
    };
  }

  return {
    ok: true,
    company: refreshed.company,
    created: false,
  };
}

async function checkUserHasTeamInviteOrMembership(
  supabase: SupabaseClient,
  userId: string
): Promise<{
  hasPendingInvite: boolean;
  firstInvitedCompanyId: number | null;
  hasActiveMembership: boolean;
}> {
  let hasPendingInvite = false;
  let firstInvitedCompanyId: number | null = null;
  let hasActiveMembership = false;

  try {
    const { data: fnData, error: fnErr } = await supabase.functions.invoke<{
      ok?: boolean;
      invites?: Array<{ company_id?: unknown; companyId?: unknown }>;
    }>('team-access', {
      body: { action: 'list_pending_invites' },
    });

    if (!fnErr && fnData && Array.isArray(fnData.invites) && fnData.invites.length > 0) {
      hasPendingInvite = true;
      const firstId = Number(
        fnData.invites[0]?.company_id ?? fnData.invites[0]?.companyId
      );
      if (Number.isFinite(firstId) && firstId > 0) {
        firstInvitedCompanyId = firstId;
      }
    }
  } catch {
    // non-fatal when deployed Edge Function is older than v3 or unreachable
  }

  try {
    const { data: memberRows } = await supabase
      .from('company_members')
      .select('company_id')
      .eq('member_user_id', userId)
      .eq('status', 'active')
      .limit(1);
    if (Array.isArray(memberRows) && memberRows.length > 0) {
      hasActiveMembership = true;
    }
  } catch {
    // ignore RLS/table errors
  }

  return { hasPendingInvite, firstInvitedCompanyId, hasActiveMembership };
}

export async function signUpWithEmailCompany(params: {
  email: string;
  password: string;
  companyName: string;
  isInviteFlow?: boolean;
}): Promise<EmailSignupResult> {
  const supabase = await getSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      error:
        'Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.',
    };
  }

  const isInviteFlow =
    Boolean(params.isInviteFlow) || Boolean(getTeamInviteContext()?.isInviteFlow);
  const trimmedEmail = params.email.trim().toLowerCase();
  const trimmedCompany = isInviteFlow ? '' : params.companyName.trim();
  const redirectUrl = await resolvePublicAppOrigin();
  const existingCtx = getTeamInviteContext();

  if (isInviteFlow) {
    setTeamInviteContext({
      isInviteFlow: true,
      companyIdHint: existingCtx?.companyIdHint ?? null,
      emailHint: trimmedEmail,
      capturedAt: existingCtx?.capturedAt ?? Date.now(),
    });
  }

  const signupMetadata: Record<string, unknown> | undefined = isInviteFlow
    ? {
        is_team_invite: true,
        ...(existingCtx?.companyIdHint
          ? { invited_company_id: existingCtx.companyIdHint }
          : {}),
      }
    : trimmedCompany
      ? { company_name: trimmedCompany }
      : undefined;

  const { data, error } = await supabase.auth.signUp({
    email: trimmedEmail,
    password: params.password,
    options: {
      emailRedirectTo: redirectUrl,
      data: signupMetadata,
    },
  });

  if (error) {
    return {
      ok: false,
      error: error.message || 'Unable to create account.',
    };
  }

  if (data.session && data.user) {
    let company: CompanyRecord | null = null;
    let shouldSkipCompanyCreation =
      isInviteFlow || userHasInviteMetadata(data.user);

    if (!shouldSkipCompanyCreation) {
      const teamCheck = await checkUserHasTeamInviteOrMembership(
        supabase,
        data.user.id
      );
      if (teamCheck.hasPendingInvite || teamCheck.hasActiveMembership) {
        shouldSkipCompanyCreation = true;
        if (teamCheck.hasPendingInvite) {
          setTeamInviteContext({
            isInviteFlow: true,
            companyIdHint: teamCheck.firstInvitedCompanyId,
            emailHint: trimmedEmail,
            capturedAt: Date.now(),
          });
        }
      }
    }

    if (trimmedCompany && !shouldSkipCompanyCreation) {
      const saved = await ensureCompanyForUser(trimmedCompany);
      if (!saved.ok) {
        return {
          ok: false,
          session: data.session,
          user: data.user,
          error:
            saved.error ||
            'Account created, but saving company profile failed.',
        };
      }
      company = saved.company;
    }

    return {
      ok: true,
      needsEmailConfirmation: false,
      session: data.session,
      user: data.user,
      company,
      pendingCompanyName: shouldSkipCompanyCreation ? '' : trimmedCompany,
    };
  }

  if (
    data.user &&
    Array.isArray(data.user.identities) &&
    data.user.identities.length === 0
  ) {
    return {
      ok: false,
      error:
        'An account with this email already exists. Please use Sign In instead.',
    };
  }

  return {
    ok: true,
    needsEmailConfirmation: true,
    session: null,
    user: data.user ?? null,
    company: null,
    pendingCompanyName: trimmedCompany,
  };
}

export async function signInWithEmail(params: {
  email: string;
  password: string;
  pendingCompanyName?: string;
}): Promise<EmailSignInResult> {
  const supabase = await getSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      errorKind: 'config',
      error:
        'Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.',
    };
  }

  const trimmedEmail = params.email.trim().toLowerCase();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: trimmedEmail,
    password: params.password,
  });

  if (error) {
    const classified = classifySupabaseSignInError({
      message: error.message,
      code: (error as { code?: string }).code,
      status: error.status,
      name: error.name,
    });
    return {
      ok: false,
      emailUnconfirmed: classified.emailUnconfirmed,
      errorKind: classified.errorKind,
      error: classified.message,
    };
  }

  const user = data.user ?? data.session?.user ?? null;
  let company: CompanyRecord | null = null;

  if (user && data.session) {
    const existing = await fetchOwnCompany();
    if (existing.ok && existing.company) {
      company = existing.company;
    } else if (existing.ok && !existing.company) {
      let isInvitedOrTeamUser =
        userHasInviteMetadata(user) || Boolean(getTeamInviteContext()?.isInviteFlow);
      if (!isInvitedOrTeamUser) {
        const teamCheck = await checkUserHasTeamInviteOrMembership(
          supabase,
          user.id
        );
        if (teamCheck.hasPendingInvite) {
          isInvitedOrTeamUser = true;
          setTeamInviteContext({
            isInviteFlow: true,
            companyIdHint: teamCheck.firstInvitedCompanyId,
            emailHint: trimmedEmail,
            capturedAt: Date.now(),
          });
        } else if (teamCheck.hasActiveMembership) {
          isInvitedOrTeamUser = true;
        }
      }
      const metaCompany =
        typeof user.user_metadata?.company_name === 'string'
          ? user.user_metadata.company_name.trim()
          : '';
      const resolvedPending =
        params.pendingCompanyName?.trim() || metaCompany;
      if (resolvedPending && !isInvitedOrTeamUser) {
        const created = await ensureCompanyForUser(resolvedPending);
        if (created.ok) {
          company = created.company;
        }
      }
    }
  }

  return {
    ok: true,
    session: data.session ?? null,
    user,
    company,
  };
}

export async function resendSignupConfirmationEmail(
  email: string
): Promise<{ ok: boolean; error?: string }> {
  const supabase = await getSupabaseClient();
  if (!supabase) {
    return { ok: false, error: 'Supabase is not configured.' };
  }

  const redirectUrl = await resolvePublicAppOrigin();

  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: email.trim(),
    options: { emailRedirectTo: redirectUrl },
  });

  if (error) {
    return {
      ok: false,
      error: error.message || 'Failed to resend confirmation email.',
    };
  }

  return { ok: true };
}

const COMPANY_LOGO_PRIMARY_BUCKET = 'company-logos';
const STORE_ASSETS_PRIMARY_BUCKET = 'store-assets';
const FALLBACK_IMAGES_BUCKET = 'kivosell-product-images';
const MAX_LOGO_OR_ASSET_BYTES = 5 * 1024 * 1024;
const ALLOWED_UPLOAD_MIMES = new Map<string, string>([
  ['image/png', 'png'],
  ['image/jpeg', 'jpg'],
  ['image/jpg', 'jpg'],
  ['image/webp', 'webp'],
  ['image/gif', 'gif'],
]);

function validateImageUploadFile(file: File): {
  ok: boolean;
  ext?: string;
  contentType?: string;
  error?: string;
} {
  if (!file) {
    return { ok: false, error: 'Please select an image file.' };
  }
  const mime = (file.type || '').toLowerCase();
  const extFromMime = ALLOWED_UPLOAD_MIMES.get(mime);
  if (!extFromMime) {
    return {
      ok: false,
      error: 'Unsupported image format. Please upload PNG, JPG, WebP, or GIF.',
    };
  }
  if (file.size <= 0 || file.size > MAX_LOGO_OR_ASSET_BYTES) {
    return {
      ok: false,
      error: 'Image size must be under 5 MB.',
    };
  }
  return {
    ok: true,
    ext: extFromMime,
    contentType: mime === 'image/jpg' ? 'image/jpeg' : mime,
  };
}

async function uploadToStorageWithFallback(params: {
  supabase: SupabaseClient;
  primaryBucket: string;
  primaryPath: string;
  fallbackBucket: string;
  fallbackPath: string;
  file: File;
  contentType: string;
}): Promise<{
  ok: boolean;
  publicUrl?: string;
  storagePath?: string;
  bucketUsed?: string;
  error?: string;
}> {
  const tryBucket = async (bucket: string, objectPath: string) => {
    const res = await params.supabase.storage
      .from(bucket)
      .upload(objectPath, params.file, {
        cacheControl: '3600',
        contentType: params.contentType,
        upsert: true,
      });
    if (res.error) {
      return { ok: false as const, error: res.error.message };
    }
    const urlRes = params.supabase.storage.from(bucket).getPublicUrl(objectPath);
    const publicUrl = urlRes.data?.publicUrl?.trim();
    if (!publicUrl) {
      return { ok: false as const, error: 'Uploaded file URL could not be resolved.' };
    }
    return {
      ok: true as const,
      publicUrl,
      storagePath: objectPath,
      bucketUsed: bucket,
    };
  };

  const firstAttempt = await tryBucket(params.primaryBucket, params.primaryPath);
  if (firstAttempt.ok) {
    return firstAttempt;
  }

  const fallbackAttempt = await tryBucket(
    params.fallbackBucket,
    params.fallbackPath
  );
  if (fallbackAttempt.ok) {
    return fallbackAttempt;
  }

  return {
    ok: false,
    error:
      fallbackAttempt.error ||
      firstAttempt.error ||
      'Unable to upload image to Supabase Storage.',
  };
}

export async function uploadStoreAssetFile(
  file: File,
  category: 'logo' | 'banner' | 'seo'
): Promise<{
  ok: boolean;
  publicUrl?: string;
  storagePath?: string;
  bucketUsed?: string;
  error?: string;
}> {
  const checked = validateImageUploadFile(file);
  if (!checked.ok || !checked.ext || !checked.contentType) {
    return { ok: false, error: checked.error };
  }

  const supabase = await getSupabaseClient();
  if (!supabase) {
    return { ok: false, error: 'Supabase is not configured.' };
  }

  const { user } = await resolveAuthenticatedUser(supabase);
  if (!user) {
    return {
      ok: false,
      error: 'Please sign in with your Supabase account to upload images.',
    };
  }

  const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${checked.ext}`;
  return uploadToStorageWithFallback({
    supabase,
    primaryBucket: STORE_ASSETS_PRIMARY_BUCKET,
    primaryPath: `${user.id}/${category}/${uniqueName}`,
    fallbackBucket: FALLBACK_IMAGES_BUCKET,
    fallbackPath: `${user.id}/store-${category}/${uniqueName}`,
    file,
    contentType: checked.contentType,
  });
}

/**
 * Uploads the merchant's Company Logo to Supabase Storage (`company-logos`, with
 * automatic fallback to verified `kivosell-product-images`) and saves `logo_url`
 * onto their existing `"Companies"` row.
 */
export async function uploadCompanyLogoFile(file: File): Promise<{
  ok: boolean;
  logoUrl?: string;
  storagePath?: string;
  bucketUsed?: string;
  company?: CompanyRecord | null;
  error?: string;
}> {
  const checked = validateImageUploadFile(file);
  if (!checked.ok || !checked.ext || !checked.contentType) {
    return { ok: false, error: checked.error };
  }

  const supabase = await getSupabaseClient();
  if (!supabase) {
    return { ok: false, error: 'Supabase is not configured.' };
  }

  const { user } = await resolveAuthenticatedUser(supabase);
  if (!user) {
    return {
      ok: false,
      error: 'Please sign in with your Supabase account to upload your company logo.',
    };
  }

  const uniqueName = `company-logo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${checked.ext}`;
  const uploaded = await uploadToStorageWithFallback({
    supabase,
    primaryBucket: COMPANY_LOGO_PRIMARY_BUCKET,
    primaryPath: `${user.id}/${uniqueName}`,
    fallbackBucket: FALLBACK_IMAGES_BUCKET,
    fallbackPath: `${user.id}/company-logo/${uniqueName}`,
    file,
    contentType: checked.contentType,
  });

  if (!uploaded.ok || !uploaded.publicUrl) {
    return {
      ok: false,
      error: uploaded.error || 'Unable to upload company logo.',
    };
  }

  const saved = await updateOwnCompanyProfile({ logo_url: uploaded.publicUrl });
  if (!saved.ok) {
    return {
      ok: false,
      logoUrl: uploaded.publicUrl,
      storagePath: uploaded.storagePath,
      bucketUsed: uploaded.bucketUsed,
      error: saved.error || 'Logo uploaded, but saving to Companies failed.',
    };
  }

  return {
    ok: true,
    logoUrl: uploaded.publicUrl,
    storagePath: uploaded.storagePath,
    bucketUsed: uploaded.bucketUsed,
    company: saved.company,
  };
}

export function getPasswordResetRedirectUrl(): string | undefined {
  const origin = getPublicAppOrigin();
  if (!origin) return undefined;
  return new URL('/?mode=reset-password', origin).toString();
}

export async function resolvePasswordResetRedirectUrl(): Promise<
  string | undefined
> {
  const origin = await resolvePublicAppOrigin();
  if (!origin) return undefined;
  return new URL('/?mode=reset-password', origin).toString();
}

export async function requestPasswordResetEmail(
  email: string
): Promise<{ ok: boolean; redirectTo?: string; error?: string }> {
  const trimmedEmail = email.trim().toLowerCase();
  if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    return { ok: false, error: 'Enter a valid email address.' };
  }

  const supabase = await getSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      error:
        'Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.',
    };
  }

  const redirectTo = await resolvePasswordResetRedirectUrl();
  const { error } = await supabase.auth.resetPasswordForEmail(
    trimmedEmail,
    redirectTo ? { redirectTo } : undefined
  );

  if (error) {
    const rawMessage = (error.message ?? '').trim();
    const lower = rawMessage.toLowerCase();
    const code = (
      typeof (error as { code?: unknown }).code === 'string'
        ? (error as { code: string }).code
        : ''
    )
      .trim()
      .toLowerCase();

    if (
      code === 'over_email_send_rate_limit' ||
      code === 'over_request_rate_limit' ||
      error.status === 429 ||
      lower.includes('rate limit') ||
      lower.includes('too many requests')
    ) {
      return {
        ok: false,
        redirectTo,
        error:
          'Too many password reset requests. Please wait a minute and try again.',
      };
    }

    if (
      error.name === 'AuthRetryableFetchError' ||
      lower.includes('failed to fetch') ||
      lower.includes('network')
    ) {
      return {
        ok: false,
        redirectTo,
        error:
          'Unable to reach Supabase authentication. Check your internet connection and try again.',
      };
    }

    return {
      ok: false,
      redirectTo,
      error: rawMessage || 'Unable to send password reset email.',
    };
  }

  return { ok: true, redirectTo };
}

export async function updateSupabasePassword(
  newPassword: string
): Promise<{ ok: boolean; error?: string }> {
  if (!newPassword || newPassword.length < 6) {
    return {
      ok: false,
      error: 'New password must be at least 6 characters.',
    };
  }

  const supabase = await getSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      error:
        'Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.',
    };
  }

  const { data: sessionData, error: sessionError } =
    await supabase.auth.getSession();
  if (sessionError || !sessionData.session) {
    return {
      ok: false,
      error:
        'Your password reset session is missing or has expired. Please request a new reset link.',
    };
  }

  const { error } = await supabase.auth.updateUser({
    password: newPassword,
  });

  if (error) {
    const rawMessage = (error.message ?? '').trim();
    const lower = rawMessage.toLowerCase();
    const code = (
      typeof (error as { code?: unknown }).code === 'string'
        ? (error as { code: string }).code
        : ''
    )
      .trim()
      .toLowerCase();

    if (
      code === 'same_password' ||
      lower.includes('different from the old password')
    ) {
      return {
        ok: false,
        error:
          'Please choose a new password that is different from your previous password.',
      };
    }

    if (
      code === 'session_expired' ||
      code === 'session_not_found' ||
      lower.includes('session missing') ||
      lower.includes('expired')
    ) {
      return {
        ok: false,
        error:
          'Your password reset session has expired. Please request a new reset link.',
      };
    }

    if (
      error.name === 'AuthRetryableFetchError' ||
      lower.includes('failed to fetch') ||
      lower.includes('network')
    ) {
      return {
        ok: false,
        error:
          'Unable to reach Supabase authentication. Check your internet connection and try again.',
      };
    }

    return {
      ok: false,
      error: rawMessage || 'Unable to update your password. Please try again.',
    };
  }

  return { ok: true };
}

const ACTIVE_WORKSPACE_COMPANY_PREFIX = 'kivosell_active_workspace_company_v1_';

export function getSelectedWorkspaceCompanyId(userId: string): number | null {
  if (typeof window === 'undefined' || !userId) return null;
  try {
    const raw = window.sessionStorage.getItem(
      `${ACTIVE_WORKSPACE_COMPANY_PREFIX}${userId}`
    );
    if (!raw) return null;
    const num = Number(raw);
    return Number.isFinite(num) && num > 0 ? num : null;
  } catch {
    return null;
  }
}

export function setSelectedWorkspaceCompanyId(
  userId: string,
  companyId: number | null
): void {
  if (typeof window === 'undefined' || !userId) return;
  try {
    const key = `${ACTIVE_WORKSPACE_COMPANY_PREFIX}${userId}`;
    if (companyId === null || !Number.isFinite(companyId) || companyId <= 0) {
      window.sessionStorage.removeItem(key);
    } else {
      window.sessionStorage.setItem(key, String(companyId));
    }
  } catch {
    // ignore storage errors
  }
}

export function clearSelectedWorkspaceCompanyId(userId?: string): void {
  if (typeof window === 'undefined') return;
  try {
    if (userId) {
      window.sessionStorage.removeItem(
        `${ACTIVE_WORKSPACE_COMPANY_PREFIX}${userId}`
      );
      return;
    }
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.sessionStorage.length; i += 1) {
      const k = window.sessionStorage.key(i);
      if (k && k.startsWith(ACTIVE_WORKSPACE_COMPANY_PREFIX)) {
        keysToRemove.push(k);
      }
    }
    for (const k of keysToRemove) {
      window.sessionStorage.removeItem(k);
    }
  } catch {
    // ignore storage errors
  }
}

export async function fetchCompanyByIdViaRls(
  companyId: number
): Promise<CompanyRecord | null> {
  if (!Number.isFinite(companyId) || companyId <= 0) return null;
  const supabase = await getSupabaseClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from(COMPANIES_TABLE)
    .select(COMPANY_SELECT_COLUMNS)
    .eq('id', companyId)
    .maybeSingle();

  if (error || !data) return null;
  return data as unknown as CompanyRecord;
}

export async function signOutSupabase(): Promise<void> {
  clearSelectedWorkspaceCompanyId();
  clearTeamInviteContext();
  const supabase = await getSupabaseClient();
  if (!supabase) return;
  await supabase.auth.signOut();
}

import { getSupabaseClient } from '../lib/supabase';
import type { OtpFlowMode,
  TruecallerProfile,
  WhatsAppDeliveryMode,
} from '../types/auth';

export interface SendWhatsAppOtpResult {
  ok: boolean;
  deliveryMode?: WhatsAppDeliveryMode;
  expiresInSeconds?: number;
  message?: string;
}

export interface VerifyWhatsAppOtpResult {
  ok: boolean;
  verified?: boolean;
  deliveryMode?: WhatsAppDeliveryMode;
  message?: string;
}

export interface TruecallerAuthResult {
  ok: boolean;
  profile?: TruecallerProfile;
  errorMessage?: string;
}

export interface AccountExistenceResult {
  exists: boolean;
  hasCompletedOnboarding: boolean;
  accountStatusLabel: string;
}

/**
 * Simulated account-existence check for frontend testing after OTP verification.
 * Existing login accounts resolve directly to the Dashboard without repeating onboarding.
 */
export function checkAccountExists(
  e164Phone: string,
  mode: OtpFlowMode
): AccountExistenceResult {
  const normalized = e164Phone.trim();
  if (mode === 'login' && /^\+[1-9]\d{7,14}$/.test(normalized)) {
    return {
      exists: true,
      hasCompletedOnboarding: true,
      accountStatusLabel: 'Existing Registered Account',
    };
  }

  return {
    exists: false,
    hasCompletedOnboarding: false,
    accountStatusLabel: 'New Account',
  };
}

export async function sendWhatsAppOtp(
  e164Phone: string,
  mode: OtpFlowMode
): Promise<SendWhatsAppOtpResult> {
  try {
    const response = await fetch('/api/auth/whatsapp/send-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ e164Phone, mode }),
    });

    const data = (await response.json()) as SendWhatsAppOtpResult;
    if (!response.ok) {
      return {
        ok: false,
        message: data.message || 'Unable to send WhatsApp verification code.',
      };
    }
    return data;
  } catch {
    return {
      ok: false,
      message: 'Network error while connecting to WhatsApp authentication.',
    };
  }
}

export async function verifyWhatsAppOtp(
  e164Phone: string,
  token: string
): Promise<VerifyWhatsAppOtpResult> {
  try {
    const response = await fetch('/api/auth/whatsapp/verify-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ e164Phone, token }),
    });

    const data = (await response.json()) as VerifyWhatsAppOtpResult;
    if (!response.ok) {
      return {
        ok: false,
        message: data.message || 'Unable to verify WhatsApp code.',
      };
    }
    return data;
  } catch {
    return {
      ok: false,
      message: 'Network error while verifying WhatsApp code.',
    };
  }
}

/**
 * Initiates official Truecaller Mobile Web SDK verification via backend nonce
 * and truecallersdk:// deep link, polling the server callback result.
 */
export async function authenticateWithTruecaller(
  mode: OtpFlowMode,
  companyName = ''
): Promise<TruecallerAuthResult> {
  try {
    const initResponse = await fetch('/api/auth/truecaller/init', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode, companyName }),
    });

    const initData = (await initResponse.json()) as {
      ok: boolean;
      configured?: boolean;
      requestNonce?: string;
      deepLinkUrl?: string;
      message?: string;
    };

    if (!initResponse.ok || !initData.ok || !initData.deepLinkUrl || !initData.requestNonce) {
      return {
        ok: false,
        errorMessage:
          initData.message ||
          'Truecaller authentication is not configured yet.',
      };
    }

    // Trigger official Truecaller Mobile Web SDK bottom-sheet intent
    window.location.href = initData.deepLinkUrl;

    // Detect if Truecaller mobile app did not intercept the deep link
    const appOpened = await new Promise<boolean>((resolve) => {
      window.setTimeout(() => {
        resolve(!document.hasFocus());
      }, 700);
    });

    if (!appOpened) {
      return {
        ok: false,
        errorMessage:
          'Truecaller app was not detected on this device/browser. Please use Continue with WhatsApp or open KivoSell on a mobile device with Truecaller installed.',
      };
    }

    // Poll backend callback status for up to 45 seconds
    const requestNonce = initData.requestNonce;
    const deadline = Date.now() + 45_000;

    while (Date.now() < deadline) {
      await new Promise((resolve) => window.setTimeout(resolve, 1500));

      const statusRes = await fetch(
        `/api/auth/truecaller/status?requestNonce=${encodeURIComponent(requestNonce)}`
      );
      const statusData = (await statusRes.json()) as {
        status: 'pending' | 'verified' | 'failed';
        errorMessage?: string;
        profile?: TruecallerProfile;
      };

      if (statusData.status === 'verified' && statusData.profile) {
        return { ok: true, profile: statusData.profile };
      }

      if (statusData.status === 'failed') {
        return {
          ok: false,
          errorMessage:
            statusData.errorMessage || 'Truecaller authentication failed.',
        };
      }
    }

    return {
      ok: false,
      errorMessage: 'Truecaller verification timed out. Please try again.',
    };
  } catch {
    return {
      ok: false,
      errorMessage: 'Unable to initiate Truecaller authentication.',
    };
  }
}


/**
 * Phone OTP login backed by Supabase Auth. Enable only after the Send SMS Hook
 * and Phone provider are configured in the Supabase project.
 */
export function isSupabaseWhatsAppAuthEnabled(): boolean {
  return import.meta.env?.VITE_SUPABASE_WHATSAPP_AUTH_ENABLED === 'true';
}

export async function sendSupabasePhoneOtp(
  e164Phone: string,
  options: { shouldCreateUser?: boolean } = {}
): Promise<SendWhatsAppOtpResult> {
  const supabase = await getSupabaseClient();
  if (!supabase) return { ok: false, message: 'Supabase authentication is not configured.' };

  const { error } = await supabase.auth.signInWithOtp({
    phone: e164Phone,
    options: { shouldCreateUser: options.shouldCreateUser === true },
  });
  if (error) return { ok: false, message: error.message || 'Unable to send verification code.' };
  return { ok: true, deliveryMode: 'supabase_auth' };
}

/**
 * Starts phone signup through Supabase Auth. The caller must keep this behind
 * the WhatsApp auth feature flag until the Send SMS Hook and Meta delivery
 * have been verified in the live project.
 */
export async function sendSupabasePhoneSignupOtp(
  e164Phone: string
): Promise<SendWhatsAppOtpResult> {
  if (!isSupabaseWhatsAppAuthEnabled()) {
    return { ok: false, message: 'WhatsApp phone signup is not enabled yet.' };
  }
  return sendSupabasePhoneOtp(e164Phone, { shouldCreateUser: true });
}

export async function verifySupabasePhoneOtp(
  e164Phone: string,
  token: string
): Promise<VerifyWhatsAppOtpResult> {
  const supabase = await getSupabaseClient();
  if (!supabase) return { ok: false, message: 'Supabase authentication is not configured.' };

  const { data, error } = await supabase.auth.verifyOtp({
    phone: e164Phone,
    token,
    type: 'sms',
  });
  if (error) return { ok: false, message: error.message || 'Unable to verify code.' };
  if (!data.session || !data.user || data.user.phone !== e164Phone) {
    return { ok: false, message: 'Verification did not create a valid phone login session.' };
  }
  return { ok: true, verified: true, deliveryMode: 'supabase_auth' };
}

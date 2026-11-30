import type {
  OtpFlowMode,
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

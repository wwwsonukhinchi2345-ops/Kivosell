export interface CountryCodeOption {
  code: string;
  dialCode: string;
  name: string;
  maxDigits: number;
  minDigits: number;
}

export interface PhoneFormValues {
  dialCode: string;
  phoneNumber: string;
}

export interface SignupFormValues extends PhoneFormValues {
  companyName: string;
}

export interface SignupValidationErrors {
  companyName?: string;
  phoneNumber?: string;
}

export type OtpFlowMode = 'signup' | 'login' | 'recovery';

export type AuthProvider = 'whatsapp' | 'truecaller';

export type WhatsAppDeliveryMode =
  | 'whatsapp_cloud_api'
  | 'dev_preview'
  | 'simulated'
  | 'supabase_auth';

/**
 * Normalized auth payload structured for WhatsApp OTP and Truecaller
 * (ready for future Supabase Auth & user profile sync).
 */
export interface AuthSubmissionPayload {
  companyName: string;
  e164Phone: string;
  dialCode: string;
  nationalNumber: string;
  deliveryMode?: WhatsAppDeliveryMode;
  statusMessage?: string;
  provider?: AuthProvider;
}

/**
 * Verified auth session payload returned after WhatsApp OTP or Truecaller verification.
 */
export interface OtpVerificationPayload {
  e164Phone: string;
  token?: string;
  companyName: string;
  mode: OtpFlowMode;
  provider: AuthProvider;
  fullName?: string;
}

export interface TruecallerProfile {
  phoneNumber: string;
  firstName?: string;
  lastName?: string;
}

export type AuthUtilityView = 'forgot-login' | 'sign-in' | 'otp-preview' | null;

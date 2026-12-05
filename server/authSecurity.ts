import crypto from 'node:crypto';

export function isValidE164Phone(phone: unknown): phone is string {
  return typeof phone === 'string' && /^\+[1-9]\d{7,14}$/.test(phone.trim());
}

export function isValidFlowMode(
  mode: unknown
): mode is 'signup' | 'login' | 'recovery' {
  return mode === 'signup' || mode === 'login' || mode === 'recovery';
}

export function hashOtp(otp: string, salt: string): string {
  return crypto.scryptSync(otp, salt, 32).toString('hex');
}

export function verifyOtpHash(otp: string, salt: string, expectedHex: string): boolean {
  const actual = Buffer.from(hashOtp(otp, salt), 'hex');
  const expected = Buffer.from(expectedHex, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

export function isAllowedTruecallerEndpoint(rawUrl: unknown): rawUrl is string {
  if (typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl);
    return (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'truecaller.com' ||
        parsed.hostname.endsWith('.truecaller.com'))
    );
  } catch {
    return false;
  }
}

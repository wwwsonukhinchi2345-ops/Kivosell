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


export function verifyStandardWebhook(
  rawBody: string,
  headers: {
    webhookId?: string | null;
    webhookTimestamp?: string | null;
    webhookSignature?: string | null;
  },
  secret: string,
  nowSeconds = Math.floor(Date.now() / 1000),
  toleranceSeconds = 300
): boolean {
  const webhookId = headers.webhookId?.trim() ?? '';
  const timestampText = headers.webhookTimestamp?.trim() ?? '';
  const signatureHeader = headers.webhookSignature?.trim() ?? '';
  if (!webhookId || !/^\d+$/.test(timestampText) || !signatureHeader) return false;

  const timestamp = Number(timestampText);
  if (!Number.isSafeInteger(timestamp) || Math.abs(nowSeconds - timestamp) > toleranceSeconds) {
    return false;
  }

  const secretMatch = /^v1,whsec_([A-Za-z0-9+/]+=*)$/.exec(secret.trim());
  if (!secretMatch) return false;

  let key: Buffer;
  try {
    key = Buffer.from(secretMatch[1], 'base64');
  } catch {
    return false;
  }
  if (key.length === 0) return false;

  const signedContent = `${webhookId}.${timestampText}.${rawBody}`;
  const expected = crypto.createHmac('sha256', key).update(signedContent).digest();
  const candidates = signatureHeader.split(/\s+/);
  for (const candidate of candidates) {
    const match = /^v1,([A-Za-z0-9+/]+=*)$/.exec(candidate);
    if (!match) continue;
    let supplied: Buffer;
    try {
      supplied = Buffer.from(match[1], 'base64');
    } catch {
      continue;
    }
    if (supplied.length === expected.length && crypto.timingSafeEqual(supplied, expected)) {
      return true;
    }
  }
  return false;
}


export interface SupabaseSmsHookPayload {
  phone: string;
  otp: string;
}

export function parseSupabaseSmsHookPayload(payload: unknown): SupabaseSmsHookPayload | null {
  if (!payload || typeof payload !== 'object') return null;
  const body = payload as {
    user?: { phone?: unknown };
    sms?: { otp?: unknown };
  };
  const phone = body.user?.phone;
  const otp = body.sms?.otp;
  if (!isValidE164Phone(phone) || typeof otp !== 'string' || !/^\d{6}$/.test(otp)) {
    return null;
  }
  return { phone: phone.trim(), otp };
}


export function getMetaGraphApiVersion(value: unknown): string {
  if (typeof value !== 'string') return 'v21.0';
  const normalized = value.trim();
  return /^v\d{1,3}\.0$/.test(normalized) ? normalized : 'v21.0';
}

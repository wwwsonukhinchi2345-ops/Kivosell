import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createClient } from '@supabase/supabase-js';
import {
  hashOtp,
  isAllowedTruecallerEndpoint,
  isValidE164Phone,
  parseSupabaseSmsHookPayload,
  isValidFlowMode,
  verifyOtpHash,
  verifyStandardWebhook,
} from './server/authSecurity.ts';
import { createServer as createViteServer } from 'vite';
import {
  cancelPaymentLinkRecord,
  createPaymentLinkRecord,
  getGatewayStatus,
  getPaymentLinkById,
  getPublicPaymentLinkByCode,
  getTransactionById,
  initiateCheckoutAttemptForLink,
  listPaymentLinksForBusiness,
  listTransactionsForBusiness,
  normalizeBusinessId,
  processVerifiedWebhookEvent,
  recordGatewayCheckoutFailure,
  upsertGatewayConfig,
  verifyGatewayPaymentSignature,
} from './server/paymentsDb.ts';
import {
  bootstrapCataloguesAndLabels,
  bulkAddLabelsToCatalogues,
  bulkDeleteCataloguesForBusiness,
  bulkPublishCataloguesToHomepage,
  bulkRemoveLabelsFromCatalogues,
  createLabelForBusiness,
  createOrUpdateCatalogueForBusiness,
  deleteLabelForBusiness,
  getPublicCatalogueBySlug,
  listCataloguesAndLabelsForBusiness,
  renameLabelForBusiness,
  setCatalogueLabelsForBusiness,
} from './server/cataloguesDb.ts';
import {
  getSupabaseServerClient,
  getSupabaseStatusSummary,
  readPublicAppUrl,
  readSupabaseEnvConfig,
  verifySupabaseConnection,
} from './server/supabaseClient.ts';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

const OTP_TTL_MS = 5 * 60 * 1000;
const OTP_RESEND_COOLDOWN_MS = 30 * 1000;
const MAX_OTP_ATTEMPTS = 5;
const TRUECALLER_TTL_MS = 5 * 60 * 1000;

interface OtpRecord {
  salt: string;
  hash: string;
  expiresAt: number;
  lastSentAt: number;
  attempts: number;
  deliveryMode: 'whatsapp_cloud_api' | 'dev_preview';
}

interface TruecallerSession {
  requestNonce: string;
  mode: 'signup' | 'login' | 'recovery';
  companyName: string;
  status: 'pending' | 'verified' | 'failed';
  createdAt: number;
  expiresAt: number;
  errorMessage?: string;
  profile?: {
    phoneNumber: string;
    firstName?: string;
    lastName?: string;
  };
}

// In-memory auth challenge stores (replace with Supabase / Redis in production)
const otpStore = new Map<string, OtpRecord>();
const truecallerStore = new Map<string, TruecallerSession>();



async function sendMetaWhatsAppOtp(
  toPhoneE164: string,
  otpCode: string
): Promise<{ ok: true } | { ok: false; message: string }> {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  const templateName =
    process.env.WHATSAPP_OTP_TEMPLATE_NAME?.trim() || 'kivosell_otp_auth';

  if (!accessToken || !phoneNumberId) {
    return { ok: false, message: 'WhatsApp credentials not configured.' };
  }

  const configuredApiVersion = process.env.WHATSAPP_GRAPH_API_VERSION?.trim() || 'v21.0';
  // Keep the version configurable for a tested Meta Graph API upgrade/rollback.
  const apiVersion = /^v\\d{1,3}\\.0$/.test(configuredApiVersion)
    ? configuredApiVersion
    : 'v21.0';
  const endpoint = `https://graph.facebook.com/${apiVersion}/${encodeURIComponent(
    phoneNumberId
  )}/messages`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: toPhoneE164.replace(/^\+/, ''),
      type: 'template',
      template: {
        name: templateName,
        language: { code: 'en' },
        components: [
          {
            type: 'body',
            parameters: [{ type: 'text', text: otpCode }],
          },
          {
            type: 'button',
            sub_type: 'url',
            index: '0',
            parameters: [{ type: 'text', text: otpCode }],
          },
        ],
      },
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text().catch(() => '');
    return {
      ok: false,
      message: `Meta WhatsApp API error (${response.status}): ${errorBody || response.statusText}`,
    };
  }

  return { ok: true };
}

function getBaseUrl(req: Request): string {
  const appUrl = process.env.APP_URL?.trim();
  if (appUrl) return appUrl.replace(/\/+$/, '');
  const forwardedProto = req.get('x-forwarded-proto');
  const proto = forwardedProto ? forwardedProto.split(',')[0].trim() : req.protocol;
  return `${proto}://${req.get('host')}`;
}

function getBusinessIdFromRequest(req: Request, res: Response): string | null {
  const businessId = (req as Request & { authorizedBusinessId?: string }).authorizedBusinessId;
  if (!businessId) {
    res.status(401).json({ ok: false, message: 'Authenticated company access is required.' });
    return null;
  }
  return businessId;
}

function isMerchantScopedApiPath(pathname: string): boolean {
  if (pathname.startsWith('/api/payments/')) {
    return !(pathname.startsWith('/api/payments/public/') || pathname === '/api/payments/verify' || pathname === '/api/payments/webhook');
  }
  return pathname === '/api/catalogues' || pathname.startsWith('/api/catalogues/') ||
    pathname === '/api/catalogue-labels' || pathname.startsWith('/api/catalogue-labels/');
}

function deriveAuthorizedBusinessId(company: { phone_number?: string | null; company_name?: string | null; name?: string | null }, user: { phone?: string; user_metadata?: Record<string, unknown> }): string {
  const phone = (company.phone_number || user.phone || '').replace(/[^a-zA-Z0-9+]/g, '').trim();
  if (phone.length >= 6) return normalizeBusinessId(`biz_${phone}`);
  const metadataName = typeof user.user_metadata?.company_name === 'string' ? user.user_metadata.company_name :
    typeof user.user_metadata?.companyName === 'string' ? user.user_metadata.companyName : '';
  const companyName = (company.company_name || company.name || metadataName).toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
  return normalizeBusinessId(`biz_${companyName || 'default-merchant'}`);
}

async function authenticateMerchantCompany(req: Request, res: Response, next: NextFunction): Promise<void> {
  if (!isMerchantScopedApiPath(req.path)) { next(); return; }
  const authorization = req.get('authorization') || '';
  const tokenMatch = authorization.match(/^Bearer\s+(.+)$/i);
  const suppliedBusinessId = normalizeBusinessId(req.get('x-kivosell-business-id'));
  if (!tokenMatch || !suppliedBusinessId) {
    res.status(401).json({ ok: false, message: 'Sign in is required to access this company data.' });
    return;
  }
  const supabase = getSupabaseServerClient();
  if (!supabase) {
    res.status(503).json({ ok: false, message: 'Company authentication service is not configured.' });
    return;
  }
  try {
    const { data: authData, error: authError } = await supabase.auth.getUser(tokenMatch[1].trim());
    if (authError || !authData.user) {
      res.status(401).json({ ok: false, message: 'Your session is invalid or expired. Please sign in again.' });
      return;
    }
    const config = readSupabaseEnvConfig();
    if (!config) {
      res.status(503).json({ ok: false, message: 'Company authentication service is not configured.' });
      return;
    }
    const userScopedClient = createClient(config.url, config.publishableKey, {
      global: { headers: { Authorization: `Bearer ${tokenMatch[1].trim()}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: company, error: companyError } = await userScopedClient.from('Companies')
      .select('phone_number, company_name, name').eq('user_id', authData.user.id).limit(1).maybeSingle();
    if (companyError || !company) {
      res.status(403).json({ ok: false, message: 'No company is linked to this signed-in account.' });
      return;
    }
    const authorizedBusinessId = deriveAuthorizedBusinessId(company, authData.user);
    if (!authorizedBusinessId || suppliedBusinessId !== authorizedBusinessId) {
      res.status(403).json({ ok: false, message: 'You do not have permission to access this company.' });
      return;
    }
    (req as Request & { authorizedBusinessId?: string }).authorizedBusinessId = authorizedBusinessId;
    next();
  } catch {
    res.status(503).json({ ok: false, message: 'Unable to verify company access right now. Please try again.' });
  }
}

async function createApp() {
  const app = express();
  app.use(
    express.json({
      limit: '128kb',
      verify: (req, _res, buf) => {
        (req as Request & { rawBody?: string }).rawBody = buf.toString('utf8');
      },
    })
  );

  app.use(authenticateMerchantCompany);

  // Supabase Auth Send SMS Hook. Authenticates with Standard Webhooks signatures,
  // not a user JWT, because this endpoint is called before a session exists.
  app.post('/api/auth/hooks/send-sms', async (req: Request, res: Response) => {
    const rawBody = (req as Request & { rawBody?: string }).rawBody;
    const hookSecret = process.env.SEND_SMS_HOOK_SECRET?.trim();
    if (!hookSecret || typeof rawBody !== 'string') {
      res.status(503).json({ error: 'WhatsApp authentication delivery is not configured.' });
      return;
    }

    const signatureIsValid = verifyStandardWebhook(
      rawBody,
      {
        webhookId: req.get('webhook-id'),
        webhookTimestamp: req.get('webhook-timestamp'),
        webhookSignature: req.get('webhook-signature'),
      },
      hookSecret
    );
    if (!signatureIsValid) {
      res.status(401).json({ error: 'Invalid or expired webhook signature.' });
      return;
    }

    const payload = parseSupabaseSmsHookPayload(req.body);
    if (!payload) {
      res.status(400).json({ error: 'Invalid phone authentication payload.' });
      return;
    }

    try {
      const delivery = await sendMetaWhatsAppOtp(payload.phone, payload.otp);
      if (!delivery.ok) {
        // Avoid returning provider response details or OTP-related data to Auth logs.
        res.set('Retry-After', 'true');
        res.status(503).json({ error: 'WhatsApp message delivery is temporarily unavailable.' });
        return;
      }
    } catch {
      res.set('Retry-After', 'true');
      res.status(503).json({ error: 'WhatsApp message delivery is temporarily unavailable.' });
      return;
    }

    res.status(200).json({});
  });


  app.get('/api/auth/config', (_req: Request, res: Response) => {
    const whatsappConfigured = Boolean(
      process.env.WHATSAPP_ACCESS_TOKEN?.trim() &&
        process.env.WHATSAPP_PHONE_NUMBER_ID?.trim()
    );
    const truecallerConfigured = Boolean(
      process.env.TRUECALLER_PARTNER_KEY?.trim()
    );

    res.json({
      whatsappConfigured,
      truecallerConfigured,
      truecallerPartnerName:
        process.env.TRUECALLER_PARTNER_NAME?.trim() || 'KivoSell',
      isDevelopment: !IS_PRODUCTION,
    });
  });

  app.post('/api/auth/whatsapp/send-otp', async (req: Request, res: Response) => {
    const { e164Phone, mode } = req.body ?? {};

    if (!isValidE164Phone(e164Phone) || !isValidFlowMode(mode)) {
      res.status(400).json({
        ok: false,
        message: 'Provide a valid mobile number in E.164 format and auth flow mode.',
      });
      return;
    }

    const normalizedPhone = e164Phone.trim();
    const now = Date.now();
    const existing = otpStore.get(normalizedPhone);

    if (existing && now - existing.lastSentAt < OTP_RESEND_COOLDOWN_MS) {
      const waitSeconds = Math.ceil(
        (OTP_RESEND_COOLDOWN_MS - (now - existing.lastSentAt)) / 1000
      );
      res.status(429).json({
        ok: false,
        message: `Please wait ${waitSeconds}s before requesting another WhatsApp OTP.`,
      });
      return;
    }

    const whatsappConfigured = Boolean(
      process.env.WHATSAPP_ACCESS_TOKEN?.trim() &&
        process.env.WHATSAPP_PHONE_NUMBER_ID?.trim()
    );

    if (!whatsappConfigured) {
      if (IS_PRODUCTION) {
        res.status(503).json({
          ok: false,
          errorCode: 'WHATSAPP_NOT_CONFIGURED',
          message:
            'WhatsApp OTP service is not configured. Configure WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID on the server.',
        });
        return;
      }

      // Non-production preview fallback so UI navigation can be tested before Meta credentials are added
      const salt = crypto.randomBytes(16).toString('hex');
      const placeholderOtp = String(crypto.randomInt(100000, 1000000));
      otpStore.set(normalizedPhone, {
        salt,
        hash: hashOtp(placeholderOtp, salt),
        expiresAt: now + OTP_TTL_MS,
        lastSentAt: now,
        attempts: 0,
        deliveryMode: 'dev_preview',
      });

      res.json({
        ok: true,
        deliveryMode: 'dev_preview',
        expiresInSeconds: OTP_TTL_MS / 1000,
        message:
          'Meta WhatsApp credentials are not set yet. Running in development preview mode.',
      });
      return;
    }

    const otpCode = String(crypto.randomInt(100000, 1000000));
    const sendResult = await sendMetaWhatsAppOtp(normalizedPhone, otpCode);
    if (!sendResult.ok) {
      res.status(502).json({
        ok: false,
        message: sendResult.message,
      });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    otpStore.set(normalizedPhone, {
      salt,
      hash: hashOtp(otpCode, salt),
      expiresAt: now + OTP_TTL_MS,
      lastSentAt: now,
      attempts: 0,
      deliveryMode: 'whatsapp_cloud_api',
    });

    res.json({
      ok: true,
      deliveryMode: 'whatsapp_cloud_api',
      expiresInSeconds: OTP_TTL_MS / 1000,
    });
  });

  app.post('/api/auth/whatsapp/verify-otp', (req: Request, res: Response) => {
    const { e164Phone, token } = req.body ?? {};

    if (!isValidE164Phone(e164Phone)) {
      res.status(400).json({
        ok: false,
        message: 'Invalid mobile number.',
      });
      return;
    }

    if (typeof token !== 'string' || !/^\d{6}$/.test(token.trim())) {
      res.status(400).json({
        ok: false,
        message: 'Enter a valid 6-digit WhatsApp verification code.',
      });
      return;
    }

    const normalizedPhone = e164Phone.trim();
    const record = otpStore.get(normalizedPhone);
    if (!record) {
      res.status(400).json({
        ok: false,
        message: 'Verification code not found or expired. Please resend via WhatsApp.',
      });
      return;
    }

    if (Date.now() > record.expiresAt) {
      otpStore.delete(normalizedPhone);
      res.status(400).json({
        ok: false,
        message: 'Verification code expired. Please request a new code on WhatsApp.',
      });
      return;
    }

    if (record.attempts >= MAX_OTP_ATTEMPTS) {
      otpStore.delete(normalizedPhone);
      res.status(429).json({
        ok: false,
        message: 'Too many invalid attempts. Please request a new WhatsApp OTP.',
      });
      return;
    }

    if (record.deliveryMode === 'dev_preview' && !IS_PRODUCTION) {
      otpStore.delete(normalizedPhone);
      res.json({
        ok: true,
        verified: true,
        deliveryMode: 'dev_preview',
      });
      return;
    }

    const isMatch = verifyOtpHash(token.trim(), record.salt, record.hash);
    if (!isMatch) {
      record.attempts += 1;
      res.status(401).json({
        ok: false,
        message: 'Incorrect verification code. Please check WhatsApp and try again.',
      });
      return;
    }

    otpStore.delete(normalizedPhone);
    res.json({
      ok: true,
      verified: true,
      deliveryMode: 'whatsapp_cloud_api',
    });
  });

  app.post('/api/auth/truecaller/init', (req: Request, res: Response) => {
    const { mode, companyName } = req.body ?? {};
    if (!isValidFlowMode(mode)) {
      res.status(400).json({
        ok: false,
        message: 'Invalid authentication flow mode.',
      });
      return;
    }

    const partnerKey = process.env.TRUECALLER_PARTNER_KEY?.trim();
    const partnerName =
      process.env.TRUECALLER_PARTNER_NAME?.trim() || 'KivoSell';

    if (!partnerKey) {
      res.status(503).json({
        ok: false,
        configured: false,
        errorCode: 'TRUECALLER_NOT_CONFIGURED',
        message:
          'Truecaller Partner Key is not configured yet. Configure TRUECALLER_PARTNER_KEY on the server or continue with WhatsApp OTP.',
      });
      return;
    }

    const requestNonce = crypto.randomBytes(18).toString('hex');
    const now = Date.now();

    truecallerStore.set(requestNonce, {
      requestNonce,
      mode,
      companyName: typeof companyName === 'string' ? companyName.trim() : '',
      status: 'pending',
      createdAt: now,
      expiresAt: now + TRUECALLER_TTL_MS,
    });

    const appUrl =
      process.env.APP_URL?.trim() || `${req.protocol}://${req.get('host')}`;
    const privacyUrl = `${appUrl}/privacy`;
    const termsUrl = `${appUrl}/terms`;

    const deepLinkUrl =
      `truecallersdk://truesdk/web_verify?type=btmsheet` +
      `&requestNonce=${encodeURIComponent(requestNonce)}` +
      `&partnerKey=${encodeURIComponent(partnerKey)}` +
      `&partnerName=${encodeURIComponent(partnerName)}` +
      `&lang=English` +
      `&privacyUrl=${encodeURIComponent(privacyUrl)}` +
      `&termsUrl=${encodeURIComponent(termsUrl)}`;

    res.json({
      ok: true,
      configured: true,
      requestNonce,
      partnerName,
      deepLinkUrl,
    });
  });

  // Official Truecaller Server-to-Server Callback Endpoint
  app.post('/api/auth/truecaller/callback', async (req: Request, res: Response) => {
    const { requestId, requestNonce, accessToken, endpoint, status } =
      req.body ?? {};
    const nonce =
      typeof requestNonce === 'string'
        ? requestNonce
        : typeof requestId === 'string'
          ? requestId
          : '';

    const session = truecallerStore.get(nonce);
    if (!session) {
      res.status(404).json({ ok: false, message: 'Unknown Truecaller request.' });
      return;
    }

    if (Date.now() > session.expiresAt) {
      session.status = 'failed';
      session.errorMessage = 'Truecaller verification session expired.';
      res.status(410).json({ ok: false, message: 'Session expired.' });
      return;
    }

    if (status === 'user_rejected' || !accessToken) {
      session.status = 'failed';
      session.errorMessage = 'Truecaller verification was cancelled or declined.';
      res.json({ ok: true });
      return;
    }

    if (!isAllowedTruecallerEndpoint(endpoint) || typeof accessToken !== 'string') {
      session.status = 'failed';
      session.errorMessage = 'Invalid Truecaller callback payload.';
      res.status(400).json({ ok: false, message: 'Invalid Truecaller callback.' });
      return;
    }

    try {
      const profileResponse = await fetch(endpoint, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (!profileResponse.ok) {
        session.status = 'failed';
        session.errorMessage = 'Failed to fetch verified Truecaller profile.';
        res.status(502).json({ ok: false, message: session.errorMessage });
        return;
      }

      const profileData = (await profileResponse.json()) as {
        phoneNumbers?: Array<string | number>;
        name?: { first?: string; last?: string };
      };

      const rawPhone = profileData.phoneNumbers?.[0];
      const normalizedPhone =
        rawPhone !== undefined ? `+${String(rawPhone).replace(/^\+/, '')}` : '';

      if (!isValidE164Phone(normalizedPhone)) {
        session.status = 'failed';
        session.errorMessage = 'Truecaller did not return a valid phone number.';
        res.status(422).json({ ok: false, message: session.errorMessage });
        return;
      }

      session.status = 'verified';
      session.profile = {
        phoneNumber: normalizedPhone,
        firstName: profileData.name?.first,
        lastName: profileData.name?.last,
      };
      res.json({ ok: true });
    } catch {
      session.status = 'failed';
      session.errorMessage = 'Network error verifying Truecaller profile.';
      res.status(502).json({ ok: false, message: session.errorMessage });
    }
  });

  app.get('/api/auth/truecaller/status', (req: Request, res: Response) => {
    const requestNonce =
      typeof req.query.requestNonce === 'string' ? req.query.requestNonce : '';
    const session = truecallerStore.get(requestNonce);

    if (!session) {
      res.status(404).json({
        ok: false,
        status: 'failed',
        message: 'Truecaller verification session not found.',
      });
      return;
    }

    if (Date.now() > session.expiresAt && session.status === 'pending') {
      session.status = 'failed';
      session.errorMessage = 'Truecaller verification timed out.';
    }

    res.json({
      ok: true,
      status: session.status,
      errorMessage: session.errorMessage,
      profile: session.profile,
    });
  });

  // =========================================================================
  // KivoSell Payment Management System API (SQLite Persistent + Tenant Isolated)
  // =========================================================================

  app.get('/api/payments/dashboard', (req: Request, res: Response) => {
    const businessId = getBusinessIdFromRequest(req, res);
    if (!businessId) return;

    const startDate =
      typeof req.query.startDate === 'string' ? req.query.startDate.trim() : undefined;
    const endDate =
      typeof req.query.endDate === 'string' ? req.query.endDate.trim() : undefined;
    const status =
      typeof req.query.status === 'string' ? req.query.status.trim() : undefined;
    const search =
      typeof req.query.search === 'string' ? req.query.search.trim() : undefined;

    try {
      const { transactions, summary } = listTransactionsForBusiness(businessId, {
        startDate,
        endDate,
        status,
        search,
      });
      const gateway = getGatewayStatus(businessId, getBaseUrl(req));
      res.json({ ok: true, transactions, summary, gateway });
    } catch (err) {
      res.status(500).json({
        ok: false,
        message: err instanceof Error ? err.message : 'Failed to load payments dashboard.',
      });
    }
  });

  app.get('/api/payments/transactions/:id', (req: Request, res: Response) => {
    const businessId = getBusinessIdFromRequest(req, res);
    if (!businessId) return;

    const tx = getTransactionById(businessId, String(req.params.id || ''));
    if (!tx) {
      res.status(404).json({ ok: false, message: 'Transaction not found.' });
      return;
    }
    res.json({ ok: true, transaction: tx });
  });

  app.get('/api/payments/links', (req: Request, res: Response) => {
    const businessId = getBusinessIdFromRequest(req, res);
    if (!businessId) return;

    const status =
      typeof req.query.status === 'string' ? req.query.status.trim() : undefined;
    const search =
      typeof req.query.search === 'string' ? req.query.search.trim() : undefined;

    try {
      const result = listPaymentLinksForBusiness(businessId, getBaseUrl(req), {
        status,
        search,
      });
      res.json({ ok: true, ...result });
    } catch (err) {
      res.status(500).json({
        ok: false,
        message: err instanceof Error ? err.message : 'Failed to load payment links.',
      });
    }
  });

  app.get('/api/payments/links/:id', (req: Request, res: Response) => {
    const businessId = getBusinessIdFromRequest(req, res);
    if (!businessId) return;

    const link = getPaymentLinkById(
      businessId,
      String(req.params.id || ''),
      getBaseUrl(req)
    );
    if (!link) {
      res.status(404).json({ ok: false, message: 'Payment link not found.' });
      return;
    }
    res.json({ ok: true, link });
  });

  app.post('/api/payments/links', (req: Request, res: Response) => {
    const businessId = getBusinessIdFromRequest(req, res);
    if (!businessId) return;

    const body = req.body ?? {};
    if (
      (body.creationMethod !== 'product' && body.creationMethod !== 'custom') ||
      typeof body.title !== 'string' ||
      typeof body.amount !== 'number'
    ) {
      res.status(400).json({
        ok: false,
        message: 'Provide creationMethod, title, and a valid positive amount.',
      });
      return;
    }

    try {
      const link = createPaymentLinkRecord(businessId, getBaseUrl(req), body);
      res.status(201).json({ ok: true, link });
    } catch (err) {
      res.status(400).json({
        ok: false,
        message: err instanceof Error ? err.message : 'Failed to create payment link.',
      });
    }
  });

  app.post('/api/payments/links/:id/cancel', (req: Request, res: Response) => {
    const businessId = getBusinessIdFromRequest(req, res);
    if (!businessId) return;

    try {
      const link = cancelPaymentLinkRecord(
        businessId,
        String(req.params.id || ''),
        getBaseUrl(req)
      );
      if (!link) {
        res.status(404).json({ ok: false, message: 'Payment link not found.' });
        return;
      }
      res.json({ ok: true, link });
    } catch (err) {
      res.status(400).json({
        ok: false,
        message: err instanceof Error ? err.message : 'Failed to cancel payment link.',
      });
    }
  });

  app.get('/api/payments/gateway', (req: Request, res: Response) => {
    const businessId = getBusinessIdFromRequest(req, res);
    if (!businessId) return;

    const gateway = getGatewayStatus(businessId, getBaseUrl(req));
    res.json({ ok: true, gateway });
  });

  app.put('/api/payments/gateway', (req: Request, res: Response) => {
    const businessId = getBusinessIdFromRequest(req, res);
    if (!businessId) return;

    try {
      const gateway = upsertGatewayConfig(businessId, getBaseUrl(req), req.body ?? {});
      res.json({ ok: true, gateway });
    } catch (err) {
      res.status(400).json({
        ok: false,
        message: err instanceof Error ? err.message : 'Invalid gateway configuration.',
      });
    }
  });

  // Public customer checkout view & verified payment completion endpoints
  app.get('/api/payments/public/:linkCode', (req: Request, res: Response) => {
    const linkCode = String(req.params.linkCode || '').trim();
    const data = getPublicPaymentLinkByCode(linkCode, getBaseUrl(req));
    if (!data) {
      res.status(404).json({ ok: false, message: 'Payment link not found.' });
      return;
    }
    res.json({ ok: true, link: data.link, gateway: data.gateway });
  });

  app.post(
    '/api/payments/public/:linkCode/checkout',
    async (req: Request, res: Response) => {
      const linkCode = String(req.params.linkCode || '').trim();
      const result = await initiateCheckoutAttemptForLink(
        linkCode,
        getBaseUrl(req),
        req.body ?? {}
      );
      if (!result.ok) {
        const statusCode =
          result.code === 'LINK_NOT_FOUND'
            ? 404
            : result.code === 'GATEWAY_NOT_CONFIGURED'
              ? 503
              : 400;
        res.status(statusCode).json(result);
        return;
      }
      res.json(result);
    }
  );

  app.post('/api/payments/public/:linkCode/fail', (req: Request, res: Response) => {
    const linkCode = String(req.params.linkCode || '').trim();
    const publicData = getPublicPaymentLinkByCode(linkCode, getBaseUrl(req));
    if (!publicData) {
      res.status(404).json({ ok: false, message: 'Payment link not found.' });
      return;
    }
    const { transactionId, reason } = req.body ?? {};
    if (typeof transactionId !== 'string' || !transactionId.trim()) {
      res.status(400).json({ ok: false, message: 'Missing transactionId.' });
      return;
    }
    const updated = recordGatewayCheckoutFailure(
      publicData.link.businessId,
      publicData.link.id,
      transactionId.trim(),
      typeof reason === 'string' ? reason : 'Gateway checkout did not complete.'
    );
    if (!updated) {
      res.status(404).json({ ok: false, message: 'Transaction not found.' });
      return;
    }
    res.json({ ok: true, transaction: updated });
  });

  app.post('/api/payments/verify', (req: Request, res: Response) => {
    const { gatewayOrderId, gatewayPaymentId, gatewaySignature, paymentMethod } =
      req.body ?? {};
    if (
      typeof gatewayOrderId !== 'string' ||
      typeof gatewayPaymentId !== 'string' ||
      typeof gatewaySignature !== 'string'
    ) {
      res.status(400).json({
        ok: false,
        message: 'gatewayOrderId, gatewayPaymentId, and gatewaySignature are required.',
      });
      return;
    }

    const result = verifyGatewayPaymentSignature({
      gatewayOrderId: gatewayOrderId.trim(),
      gatewayPaymentId: gatewayPaymentId.trim(),
      gatewaySignature: gatewaySignature.trim(),
      paymentMethod: typeof paymentMethod === 'string' ? paymentMethod : undefined,
    });

    if (!result.ok) {
      res.status(result.statusCode).json({ ok: false, message: result.message });
      return;
    }
    res.json({ ok: true, transaction: result.transaction });
  });

  app.post('/api/payments/webhook', (req: Request, res: Response) => {
    const rawBody = (req as Request & { rawBody?: string }).rawBody || '';
    const signatureHeader =
      req.get('x-razorpay-signature') || req.get('x-kivosell-signature') || '';
    const body = req.body ?? {};
    const payload = body.payload ?? {};
    const paymentEntity = payload.payment?.entity ?? {};
    const refundEntity = payload.refund?.entity ?? {};

    if (!signatureHeader || !rawBody) {
      res.status(400).json({ ok: false, message: 'Missing webhook signature or body.' });
      return;
    }

    const refundPaise =
      typeof refundEntity.amount === 'number'
        ? refundEntity.amount
        : paymentEntity.amount_refunded;
    const result = processVerifiedWebhookEvent({
      rawBody,
      signatureHeader,
      event: typeof body.event === 'string' ? body.event : '',
      transactionRef:
        typeof body.transactionRef === 'string' ? body.transactionRef : undefined,
      gatewayOrderId:
        typeof body.gatewayOrderId === 'string'
          ? body.gatewayOrderId
          : typeof paymentEntity.order_id === 'string'
            ? paymentEntity.order_id
            : undefined,
      gatewayPaymentId:
        typeof body.gatewayPaymentId === 'string'
          ? body.gatewayPaymentId
          : typeof paymentEntity.id === 'string'
            ? paymentEntity.id
            : typeof refundEntity.payment_id === 'string'
              ? refundEntity.payment_id
              : undefined,
      paymentMethod:
        typeof body.paymentMethod === 'string'
          ? body.paymentMethod
          : typeof paymentEntity.method === 'string'
            ? paymentEntity.method
            : undefined,
      failureReason:
        typeof body.failureReason === 'string'
          ? body.failureReason
          : typeof paymentEntity.error_description === 'string'
            ? paymentEntity.error_description
            : undefined,
      refundAmount:
        typeof body.refundAmount === 'number'
          ? body.refundAmount
          : typeof refundPaise === 'number'
            ? refundPaise / 100
            : undefined,
      gatewayRefundId:
        typeof body.gatewayRefundId === 'string'
          ? body.gatewayRefundId
          : typeof refundEntity.id === 'string'
            ? refundEntity.id
            : undefined,
    });

    if (!result.ok) {
      res.status(result.statusCode).json({ ok: false, message: result.message });
      return;
    }
    res.json({ ok: true, status: result.status });
  });

  // =========================================================================
  // KivoSell Catalogues, Labels & Bulk Sharing API (Tenant Isolated)
  // =========================================================================

  app.get('/api/catalogues', (req: Request, res: Response) => {
    const businessId = getBusinessIdFromRequest(req, res);
    if (!businessId) return;

    try {
      const data = listCataloguesAndLabelsForBusiness(businessId);
      res.json({ ok: true, ...data });
    } catch (err) {
      res.status(500).json({
        ok: false,
        message: err instanceof Error ? err.message : 'Failed to load catalogues.',
      });
    }
  });

  app.post('/api/catalogues/sync', (req: Request, res: Response) => {
    const businessId = getBusinessIdFromRequest(req, res);
    if (!businessId) return;

    const { businessName, catalogues, labels } = req.body ?? {};
    try {
      const data = bootstrapCataloguesAndLabels(
        businessId,
        typeof businessName === 'string' ? businessName : '',
        Array.isArray(catalogues) ? catalogues : [],
        Array.isArray(labels) ? labels : []
      );
      res.json({ ok: true, ...data });
    } catch (err) {
      res.status(400).json({
        ok: false,
        message: err instanceof Error ? err.message : 'Failed to sync catalogues.',
      });
    }
  });

  app.post('/api/catalogues', (req: Request, res: Response) => {
    const businessId = getBusinessIdFromRequest(req, res);
    if (!businessId) return;

    const { businessName, catalogue } = req.body ?? {};
    if (!catalogue || typeof catalogue !== 'object') {
      res.status(400).json({ ok: false, message: 'Catalogue payload is required.' });
      return;
    }

    try {
      const saved = createOrUpdateCatalogueForBusiness(
        businessId,
        typeof businessName === 'string' ? businessName : '',
        catalogue
      );
      res.status(201).json({ ok: true, catalogue: saved });
    } catch (err) {
      res.status(400).json({
        ok: false,
        message: err instanceof Error ? err.message : 'Failed to save catalogue.',
      });
    }
  });

  app.post('/api/catalogues/bulk/publish', (req: Request, res: Response) => {
    const businessId = getBusinessIdFromRequest(req, res);
    if (!businessId) return;

    const { catalogueIds, publish } = req.body ?? {};
    if (!Array.isArray(catalogueIds)) {
      res.status(400).json({ ok: false, message: 'catalogueIds array is required.' });
      return;
    }

    try {
      const result = bulkPublishCataloguesToHomepage(
        businessId,
        catalogueIds,
        publish !== false
      );
      res.json({ ok: true, ...result });
    } catch (err) {
      res.status(400).json({
        ok: false,
        message: err instanceof Error ? err.message : 'Bulk publish failed.',
      });
    }
  });

  app.post('/api/catalogues/bulk/labels/add', (req: Request, res: Response) => {
    const businessId = getBusinessIdFromRequest(req, res);
    if (!businessId) return;

    const { catalogueIds, labelIds } = req.body ?? {};
    if (!Array.isArray(catalogueIds) || !Array.isArray(labelIds)) {
      res.status(400).json({
        ok: false,
        message: 'catalogueIds and labelIds arrays are required.',
      });
      return;
    }

    try {
      const result = bulkAddLabelsToCatalogues(businessId, catalogueIds, labelIds);
      res.json({ ok: true, ...result });
    } catch (err) {
      res.status(400).json({
        ok: false,
        message: err instanceof Error ? err.message : 'Bulk add labels failed.',
      });
    }
  });

  app.post('/api/catalogues/bulk/labels/remove', (req: Request, res: Response) => {
    const businessId = getBusinessIdFromRequest(req, res);
    if (!businessId) return;

    const { catalogueIds, labelIds } = req.body ?? {};
    if (!Array.isArray(catalogueIds) || !Array.isArray(labelIds)) {
      res.status(400).json({
        ok: false,
        message: 'catalogueIds and labelIds arrays are required.',
      });
      return;
    }

    try {
      const result = bulkRemoveLabelsFromCatalogues(
        businessId,
        catalogueIds,
        labelIds
      );
      res.json({ ok: true, ...result });
    } catch (err) {
      res.status(400).json({
        ok: false,
        message: err instanceof Error ? err.message : 'Bulk remove labels failed.',
      });
    }
  });

  app.post('/api/catalogues/bulk/delete', (req: Request, res: Response) => {
    const businessId = getBusinessIdFromRequest(req, res);
    if (!businessId) return;

    const { catalogueIds } = req.body ?? {};
    if (!Array.isArray(catalogueIds)) {
      res.status(400).json({ ok: false, message: 'catalogueIds array is required.' });
      return;
    }

    try {
      const result = bulkDeleteCataloguesForBusiness(businessId, catalogueIds);
      res.json({ ok: true, ...result });
    } catch (err) {
      res.status(400).json({
        ok: false,
        message: err instanceof Error ? err.message : 'Bulk delete failed.',
      });
    }
  });

  app.put('/api/catalogues/:id/labels', (req: Request, res: Response) => {
    const businessId = getBusinessIdFromRequest(req, res);
    if (!businessId) return;

    const { labelIds } = req.body ?? {};
    if (!Array.isArray(labelIds)) {
      res.status(400).json({ ok: false, message: 'labelIds array is required.' });
      return;
    }

    const updated = setCatalogueLabelsForBusiness(
      businessId,
      String(req.params.id || ''),
      labelIds
    );
    if (!updated) {
      res.status(404).json({ ok: false, message: 'Catalogue not found.' });
      return;
    }
    res.json({ ok: true, catalogue: updated });
  });

  app.post('/api/catalogue-labels', (req: Request, res: Response) => {
    const businessId = getBusinessIdFromRequest(req, res);
    if (!businessId) return;

    const { id, name } = req.body ?? {};
    if (typeof name !== 'string') {
      res.status(400).json({ ok: false, message: 'Label name is required.' });
      return;
    }

    try {
      const label = createLabelForBusiness(
        businessId,
        name,
        typeof id === 'string' ? id : undefined
      );
      res.status(201).json({ ok: true, label });
    } catch (err) {
      res.status(400).json({
        ok: false,
        message: err instanceof Error ? err.message : 'Failed to create label.',
      });
    }
  });

  app.put('/api/catalogue-labels/:id', (req: Request, res: Response) => {
    const businessId = getBusinessIdFromRequest(req, res);
    if (!businessId) return;

    const { name } = req.body ?? {};
    if (typeof name !== 'string') {
      res.status(400).json({ ok: false, message: 'Label name is required.' });
      return;
    }

    try {
      const updated = renameLabelForBusiness(
        businessId,
        String(req.params.id || ''),
        name
      );
      if (!updated) {
        res.status(404).json({ ok: false, message: 'Label not found.' });
        return;
      }
      res.json({ ok: true, label: updated });
    } catch (err) {
      res.status(400).json({
        ok: false,
        message: err instanceof Error ? err.message : 'Failed to rename label.',
      });
    }
  });

  app.delete('/api/catalogue-labels/:id', (req: Request, res: Response) => {
    const businessId = getBusinessIdFromRequest(req, res);
    if (!businessId) return;

    const deleted = deleteLabelForBusiness(
      businessId,
      String(req.params.id || '')
    );
    if (!deleted) {
      res.status(404).json({ ok: false, message: 'Label not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.get('/api/public/catalogues/:slug', (req: Request, res: Response) => {
    const slug = String(req.params.slug || '').trim();
    const result = getPublicCatalogueBySlug(slug);
    if (!result) {
      res.status(404).json({ ok: false, message: 'Public catalogue not found.' });
      return;
    }
    res.json({ ok: true, ...result });
  });

  // =========================================================================
  // Supabase Project Connection Status & Verification (Server-Side Env Only)
  // =========================================================================

  app.get('/api/supabase/status', (_req: Request, res: Response) => {
    const status = getSupabaseStatusSummary();
    res.json({ ok: true, ...status });
  });

  app.get('/api/supabase/public-config', (req: Request, res: Response) => {
    const config = readSupabaseEnvConfig();
    const headerCandidates = [
      req.get('origin') || '',
      req.get('x-forwarded-host')
        ? `${(req.get('x-forwarded-proto') || 'https').split(',')[0].trim()}://${req.get('x-forwarded-host')!.split(',')[0].trim()}`
        : '',
    ];
    let requestOrigin: string | null = null;
    for (const candidate of headerCandidates) {
      if (!candidate) continue;
      try {
        const parsed = new URL(candidate);
        const host = parsed.hostname.toLowerCase();
        const isLocal =
          host === 'localhost' ||
          host === '127.0.0.1' ||
          host === '0.0.0.0' ||
          host.startsWith('10.') ||
          host.startsWith('192.168.') ||
          /^172\.(1[6-9]|2\d|3[0-1])\./.test(host);
        if (parsed.protocol === 'https:' && !isLocal) {
          requestOrigin = parsed.origin;
          break;
        }
      } catch {
        // ignore invalid header
      }
    }

    const appUrl = requestOrigin || readPublicAppUrl();
    if (!config || config.publishableKey.startsWith('sb_secret_')) {
      res.json({
        ok: false,
        configured: false,
        url: null,
        publishableKey: null,
        appUrl,
      });
      return;
    }

    res.json({
      ok: true,
      configured: true,
      url: config.url,
      publishableKey: config.publishableKey,
      appUrl,
    });
  });

  app.get('/api/supabase/verify', async (_req: Request, res: Response) => {
    const result = await verifySupabaseConnection();
    res.status(result.configured ? (result.connected ? 200 : 502) : 503).json({
      ok: result.connected,
      ...result,
    });
  });

  if (!IS_PRODUCTION) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KivoSell server running on http://0.0.0.0:${PORT}`);
  });
}

createApp();

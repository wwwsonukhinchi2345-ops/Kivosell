import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import type {
  CreatePaymentLinkPayload,
  PaymentGatewayProvider,
  PaymentGatewayStatus,
  PaymentLink,
  PaymentLinkItem,
  PaymentLinkStats,
  PaymentLinkStatus,
  PaymentStatusHistoryEntry,
  PaymentSummaryStats,
  PaymentTransaction,
  PaymentTransactionStatus,
} from '../src/types/payments.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '..', '.data');
const DB_PATH = path.join(DATA_DIR, 'kivosell_payments.db');

let dbInstance: DatabaseSync | null = null;

function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  const db = new DatabaseSync(DB_PATH);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS payment_gateway_configs (
      id TEXT PRIMARY KEY,
      business_id TEXT NOT NULL UNIQUE,
      provider TEXT NOT NULL DEFAULT 'none',
      publishable_key_id TEXT NOT NULL DEFAULT '',
      merchant_upi_id TEXT NOT NULL DEFAULT '',
      cod_enabled INTEGER NOT NULL DEFAULT 1,
      upi_enabled INTEGER NOT NULL DEFAULT 1,
      online_enabled INTEGER NOT NULL DEFAULT 0,
      is_live_mode INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS payment_links (
      id TEXT PRIMARY KEY,
      business_id TEXT NOT NULL,
      link_code TEXT NOT NULL UNIQUE,
      creation_method TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      amount REAL NOT NULL,
      currency TEXT NOT NULL DEFAULT 'INR',
      customer_name TEXT NOT NULL DEFAULT '',
      customer_phone TEXT NOT NULL DEFAULT '',
      customer_email TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Active',
      expires_at TEXT,
      paid_at TEXT,
      cancelled_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS payment_link_items (
      id TEXT PRIMARY KEY,
      business_id TEXT NOT NULL,
      payment_link_id TEXT NOT NULL,
      catalogue_id TEXT,
      product_id TEXT,
      product_name TEXT NOT NULL,
      product_image TEXT NOT NULL DEFAULT '',
      unit_price REAL NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      line_total REAL NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (payment_link_id) REFERENCES payment_links(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS payment_transactions (
      id TEXT PRIMARY KEY,
      business_id TEXT NOT NULL,
      payment_link_id TEXT,
      order_id TEXT NOT NULL DEFAULT '',
      transaction_ref TEXT NOT NULL UNIQUE,
      customer_name TEXT NOT NULL DEFAULT '',
      customer_phone TEXT NOT NULL DEFAULT '',
      customer_email TEXT NOT NULL DEFAULT '',
      product_name TEXT NOT NULL,
      amount REAL NOT NULL,
      refunded_amount REAL NOT NULL DEFAULT 0,
      currency TEXT NOT NULL DEFAULT 'INR',
      payment_method TEXT NOT NULL DEFAULT 'UPI',
      payment_gateway TEXT NOT NULL DEFAULT 'Not Configured',
      gateway_order_id TEXT NOT NULL DEFAULT '',
      gateway_reference_id TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Pending',
      failure_reason TEXT NOT NULL DEFAULT '',
      paid_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (payment_link_id) REFERENCES payment_links(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS payment_refund_events (
      id TEXT PRIMARY KEY,
      business_id TEXT NOT NULL,
      transaction_id TEXT NOT NULL,
      amount REAL NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (transaction_id) REFERENCES payment_transactions(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS payment_status_history (
      id TEXT PRIMARY KEY,
      business_id TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      previous_status TEXT,
      new_status TEXT NOT NULL,
      source TEXT NOT NULL DEFAULT 'system',
      note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_pl_business_status
      ON payment_links(business_id, status, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_pli_link
      ON payment_link_items(payment_link_id);
    CREATE INDEX IF NOT EXISTS idx_pt_business_status
      ON payment_transactions(business_id, status, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_psh_entity
      ON payment_status_history(business_id, entity_type, entity_id, created_at DESC);
  `);

  dbInstance = db;
  return db;
}

export function normalizeBusinessId(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9._:@-]/g, '').slice(0, 120);
  return cleaned;
}

function nowIso(): string {
  return new Date().toISOString();
}

function newId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID()}`;
}

function newShortCode(): string {
  return crypto.randomBytes(5).toString('hex');
}

function recordStatusHistory(
  db: DatabaseSync,
  params: {
    businessId: string;
    entityType: 'transaction' | 'link';
    entityId: string;
    previousStatus: string | null;
    newStatus: string;
    source: 'system' | 'merchant' | 'gateway_webhook' | 'gateway_verify';
    note: string;
  }
) {
  db.prepare(
    `INSERT INTO payment_status_history
     (id, business_id, entity_type, entity_id, previous_status, new_status, source, note, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    newId('hist'),
    params.businessId,
    params.entityType,
    params.entityId,
    params.previousStatus,
    params.newStatus,
    params.source,
    params.note,
    nowIso()
  );
}

export function expireOverdueLinksForBusiness(businessId: string): void {
  const db = getDb();
  const now = nowIso();
  const overdueRows = db
    .prepare(
      `SELECT id FROM payment_links
       WHERE business_id = ? AND status = 'Active' AND expires_at IS NOT NULL AND expires_at != '' AND expires_at < ?`
    )
    .all(businessId, now) as Array<{ id: string }>;

  for (const row of overdueRows) {
    db.prepare(
      `UPDATE payment_links SET status = 'Expired', updated_at = ? WHERE id = ? AND business_id = ?`
    ).run(now, row.id, businessId);
    recordStatusHistory(db, {
      businessId,
      entityType: 'link',
      entityId: row.id,
      previousStatus: 'Active',
      newStatus: 'Expired',
      source: 'system',
      note: 'Link expired automatically after passing expiry timestamp.',
    });
  }
}

export function expireOverdueLinkByCode(linkCode: string): void {
  const db = getDb();
  const now = nowIso();
  const row = db
    .prepare(
      `SELECT id, business_id FROM payment_links
       WHERE link_code = ? AND status = 'Active' AND expires_at IS NOT NULL AND expires_at != '' AND expires_at < ?`
    )
    .get(linkCode, now) as { id: string; business_id: string } | undefined;

  if (!row) return;
  db.prepare(
    `UPDATE payment_links SET status = 'Expired', updated_at = ? WHERE id = ? AND business_id = ?`
  ).run(now, row.id, row.business_id);
  recordStatusHistory(db, {
    businessId: row.business_id,
    entityType: 'link',
    entityId: row.id,
    previousStatus: 'Active',
    newStatus: 'Expired',
    source: 'system',
    note: 'Link expired automatically after passing expiry timestamp.',
  });
}

function mapHistoryRow(row: Record<string, unknown>): PaymentStatusHistoryEntry {
  return {
    id: String(row.id),
    businessId: String(row.business_id),
    entityType: row.entity_type === 'link' ? 'link' : 'transaction',
    entityId: String(row.entity_id),
    previousStatus: row.previous_status ? String(row.previous_status) : null,
    newStatus: String(row.new_status),
    source:
      row.source === 'merchant' ||
      row.source === 'gateway_webhook' ||
      row.source === 'gateway_verify'
        ? row.source
        : 'system',
    note: String(row.note ?? ''),
    createdAt: String(row.created_at),
  };
}

function mapTransactionRow(row: Record<string, unknown>): PaymentTransaction {
  return {
    id: String(row.id),
    businessId: String(row.business_id),
    paymentLinkId: row.payment_link_id ? String(row.payment_link_id) : null,
    orderId: String(row.order_id ?? ''),
    transactionRef: String(row.transaction_ref),
    customerName: String(row.customer_name ?? ''),
    customerPhone: String(row.customer_phone ?? ''),
    customerEmail: String(row.customer_email ?? ''),
    productName: String(row.product_name ?? ''),
    amount: Number(row.amount ?? 0),
    refundedAmount: Number(row.refunded_amount ?? 0),
    currency: String(row.currency ?? 'INR'),
    paymentMethod: String(row.payment_method ?? 'UPI'),
    paymentGateway: String(row.payment_gateway ?? 'Not Configured'),
    gatewayOrderId: String(row.gateway_order_id ?? ''),
    gatewayReferenceId: String(row.gateway_reference_id ?? ''),
    status: (row.status as PaymentTransactionStatus) || 'Pending',
    failureReason: String(row.failure_reason ?? ''),
    paidAt: row.paid_at ? String(row.paid_at) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapLinkItemRow(row: Record<string, unknown>): PaymentLinkItem {
  return {
    id: String(row.id),
    businessId: String(row.business_id),
    paymentLinkId: String(row.payment_link_id),
    catalogueId: row.catalogue_id ? String(row.catalogue_id) : null,
    productId: row.product_id ? String(row.product_id) : null,
    productName: String(row.product_name),
    productImage: String(row.product_image ?? ''),
    unitPrice: Number(row.unit_price ?? 0),
    quantity: Number(row.quantity ?? 1),
    lineTotal: Number(row.line_total ?? 0),
    createdAt: String(row.created_at),
  };
}

function mapPaymentLinkRow(
  db: DatabaseSync,
  row: Record<string, unknown>,
  baseUrl: string,
  includeHistory = false
): PaymentLink {
  const linkId = String(row.id);
  const businessId = String(row.business_id);
  const linkCode = String(row.link_code);

  const itemRows = db
    .prepare(
      `SELECT * FROM payment_link_items WHERE payment_link_id = ? AND business_id = ? ORDER BY created_at ASC`
    )
    .all(linkId, businessId) as Array<Record<string, unknown>>;

  const linkedTx = db
    .prepare(
      `SELECT id FROM payment_transactions WHERE payment_link_id = ? AND business_id = ? ORDER BY created_at DESC LIMIT 1`
    )
    .get(linkId, businessId) as { id: string } | undefined;

  let history: PaymentStatusHistoryEntry[] | undefined;
  if (includeHistory) {
    const historyRows = db
      .prepare(
        `SELECT * FROM payment_status_history WHERE entity_type = 'link' AND entity_id = ? AND business_id = ? ORDER BY created_at DESC`
      )
      .all(linkId, businessId) as Array<Record<string, unknown>>;
    history = historyRows.map(mapHistoryRow);
  }

  return {
    id: linkId,
    businessId,
    linkCode,
    creationMethod: row.creation_method === 'product' ? 'product' : 'custom',
    title: String(row.title),
    description: String(row.description ?? ''),
    amount: Number(row.amount ?? 0),
    currency: String(row.currency ?? 'INR'),
    customerName: String(row.customer_name ?? ''),
    customerPhone: String(row.customer_phone ?? ''),
    customerEmail: String(row.customer_email ?? ''),
    status: (row.status as PaymentLinkStatus) || 'Active',
    expiresAt: row.expires_at ? String(row.expires_at) : null,
    paidAt: row.paid_at ? String(row.paid_at) : null,
    cancelledAt: row.cancelled_at ? String(row.cancelled_at) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    paymentUrl: `${baseUrl}/?pay=${encodeURIComponent(linkCode)}`,
    items: itemRows.map(mapLinkItemRow),
    transactionId: linkedTx?.id ?? null,
    history,
  };
}

export function getGatewayStatus(
  businessId: string,
  baseUrl: string
): PaymentGatewayStatus {
  const db = getDb();
  const row = db
    .prepare(`SELECT * FROM payment_gateway_configs WHERE business_id = ?`)
    .get(businessId) as Record<string, unknown> | undefined;

  const hasServerRazorpaySecret = Boolean(
    process.env.RAZORPAY_KEY_SECRET?.trim() &&
      (process.env.RAZORPAY_KEY_ID?.trim() || row?.publishable_key_id)
  );
  const hasServerStripeSecret = Boolean(process.env.STRIPE_SECRET_KEY?.trim());
  const hasServerWebhookSecret = Boolean(
    process.env.PAYMENT_WEBHOOK_SECRET?.trim() ||
      process.env.RAZORPAY_KEY_SECRET?.trim()
  );

  const provider =
    (row?.provider as PaymentGatewayProvider | undefined) ?? 'none';
  const merchantUpiId = row?.merchant_upi_id ? String(row.merchant_upi_id) : '';
  const upiEnabled = row ? Boolean(row.upi_enabled) : true;
  const onlineEnabled = row ? Boolean(row.online_enabled) : false;

  const isOnlineReady =
    (provider === 'razorpay' && hasServerRazorpaySecret) ||
    (provider === 'stripe' && hasServerStripeSecret);
  const isUpiReady =
    provider === 'upi_direct' && upiEnabled && merchantUpiId.trim().length > 0;

  return {
    businessId,
    provider,
    publishableKeyId:
      (row?.publishable_key_id ? String(row.publishable_key_id) : '') ||
      (provider === 'razorpay' ? process.env.RAZORPAY_KEY_ID?.trim() || '' : ''),
    merchantUpiId,
    codEnabled: row ? Boolean(row.cod_enabled) : true,
    upiEnabled,
    onlineEnabled,
    isLiveMode: row ? Boolean(row.is_live_mode) : false,
    hasServerRazorpaySecret,
    hasServerStripeSecret,
    hasServerWebhookSecret,
    isGatewayConfigured: isOnlineReady || isUpiReady,
    webhookEndpoint: `${baseUrl}/api/payments/webhook`,
    updatedAt: row?.updated_at ? String(row.updated_at) : null,
  };
}

export function upsertGatewayConfig(
  businessId: string,
  baseUrl: string,
  input: {
    provider: PaymentGatewayProvider;
    publishableKeyId?: string;
    merchantUpiId?: string;
    codEnabled?: boolean;
    upiEnabled?: boolean;
    onlineEnabled?: boolean;
    isLiveMode?: boolean;
  }
): PaymentGatewayStatus {
  const db = getDb();
  const now = nowIso();
  const allowedProviders: PaymentGatewayProvider[] = [
    'none',
    'razorpay',
    'stripe',
    'cashfree',
    'upi_direct',
  ];
  const provider = allowedProviders.includes(input.provider)
    ? input.provider
    : 'none';
  const publishableKeyId = (input.publishableKeyId ?? '').trim().slice(0, 120);
  const merchantUpiId = (input.merchantUpiId ?? '').trim().slice(0, 120);

  // Never allow secret key prefixes to be stored inside publishableKeyId
  if (/^(sk_live_|sk_test_|rk_live_|rk_test_|whsec_)/i.test(publishableKeyId)) {
    throw new Error(
      'Secret keys must not be submitted in client settings. Set them in server environment variables.'
    );
  }

  db.prepare(
    `INSERT INTO payment_gateway_configs
     (id, business_id, provider, publishable_key_id, merchant_upi_id, cod_enabled, upi_enabled, online_enabled, is_live_mode, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(business_id) DO UPDATE SET
       provider = excluded.provider,
       publishable_key_id = excluded.publishable_key_id,
       merchant_upi_id = excluded.merchant_upi_id,
       cod_enabled = excluded.cod_enabled,
       upi_enabled = excluded.upi_enabled,
       online_enabled = excluded.online_enabled,
       is_live_mode = excluded.is_live_mode,
       updated_at = excluded.updated_at`
  ).run(
    newId('gw'),
    businessId,
    provider,
    publishableKeyId,
    merchantUpiId,
    input.codEnabled === false ? 0 : 1,
    input.upiEnabled === false ? 0 : 1,
    input.onlineEnabled ? 1 : 0,
    input.isLiveMode ? 1 : 0,
    now,
    now
  );

  return getGatewayStatus(businessId, baseUrl);
}

export function listTransactionsForBusiness(
  businessId: string,
  filters?: {
    startDate?: string;
    endDate?: string;
    status?: string;
    search?: string;
  }
): { transactions: PaymentTransaction[]; summary: PaymentSummaryStats } {
  const db = getDb();
  const whereClauses = ['business_id = ?'];
  const params: Array<string | number> = [businessId];

  if (filters?.startDate) {
    whereClauses.push('created_at >= ?');
    params.push(filters.startDate);
  }
  if (filters?.endDate) {
    whereClauses.push('created_at <= ?');
    params.push(filters.endDate);
  }

  // Date-scoped records compute the KPI summary cards cleanly
  const dateRows = db
    .prepare(
      `SELECT * FROM payment_transactions WHERE ${whereClauses.join(' AND ')} ORDER BY created_at DESC`
    )
    .all(...params) as Array<Record<string, unknown>>;

  const allDateTransactions = dateRows.map(mapTransactionRow);

  const summary: PaymentSummaryStats = {
    totalCollection: 0,
    successfulCount: 0,
    successfulAmount: 0,
    pendingCount: 0,
    pendingAmount: 0,
    failedCount: 0,
    failedAmount: 0,
    refundedCount: 0,
    refundedAmount: 0,
  };

  for (const tx of allDateTransactions) {
    if (tx.status === 'Successful') {
      summary.successfulCount += 1;
      summary.successfulAmount += tx.amount;
      summary.totalCollection += tx.amount;
    } else if (tx.status === 'Pending') {
      summary.pendingCount += 1;
      summary.pendingAmount += tx.amount;
    } else if (tx.status === 'Failed') {
      summary.failedCount += 1;
      summary.failedAmount += tx.amount;
    } else if (tx.status === 'Refunded') {
      summary.refundedCount += 1;
      summary.refundedAmount += tx.refundedAmount > 0 ? tx.refundedAmount : tx.amount;
    }
  }

  let filtered = allDateTransactions;

  if (filters?.status && filters.status !== 'All') {
    filtered = filtered.filter((tx) => tx.status === filters.status);
  }

  const q = filters?.search?.trim().toLowerCase();
  if (q) {
    filtered = filtered.filter((tx) => {
      return (
        tx.customerName.toLowerCase().includes(q) ||
        tx.customerPhone.toLowerCase().includes(q) ||
        tx.orderId.toLowerCase().includes(q) ||
        tx.productName.toLowerCase().includes(q) ||
        tx.transactionRef.toLowerCase().includes(q) ||
        tx.gatewayReferenceId.toLowerCase().includes(q)
      );
    });
  }

  return { transactions: filtered, summary };
}

export function getTransactionById(
  businessId: string,
  transactionId: string
): PaymentTransaction | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT * FROM payment_transactions WHERE id = ? AND business_id = ?`
    )
    .get(transactionId, businessId) as Record<string, unknown> | undefined;

  if (!row) return null;

  const historyRows = db
    .prepare(
      `SELECT * FROM payment_status_history WHERE entity_type = 'transaction' AND entity_id = ? AND business_id = ? ORDER BY created_at DESC`
    )
    .all(transactionId, businessId) as Array<Record<string, unknown>>;

  return {
    ...mapTransactionRow(row),
    history: historyRows.map(mapHistoryRow),
  };
}

export function listPaymentLinksForBusiness(
  businessId: string,
  baseUrl: string,
  filters?: {
    status?: string;
    search?: string;
  }
): { links: PaymentLink[]; stats: PaymentLinkStats } {
  expireOverdueLinksForBusiness(businessId);
  const db = getDb();

  const rows = db
    .prepare(
      `SELECT * FROM payment_links WHERE business_id = ? ORDER BY created_at DESC`
    )
    .all(businessId) as Array<Record<string, unknown>>;

  const allLinks = rows.map((row) => mapPaymentLinkRow(db, row, baseUrl, false));

  const stats: PaymentLinkStats = {
    totalLinks: allLinks.length,
    activeLinks: 0,
    paidLinks: 0,
    expiredLinks: 0,
  };

  for (const link of allLinks) {
    if (link.status === 'Active') stats.activeLinks += 1;
    else if (link.status === 'Paid') stats.paidLinks += 1;
    else if (link.status === 'Expired') stats.expiredLinks += 1;
  }

  let filtered = allLinks;
  if (filters?.status && filters.status !== 'All') {
    filtered = filtered.filter((link) => link.status === filters.status);
  }

  const q = filters?.search?.trim().toLowerCase();
  if (q) {
    filtered = filtered.filter((link) => {
      return (
        link.title.toLowerCase().includes(q) ||
        link.description.toLowerCase().includes(q) ||
        link.customerName.toLowerCase().includes(q) ||
        link.customerPhone.toLowerCase().includes(q) ||
        link.linkCode.toLowerCase().includes(q) ||
        link.items.some((item) => item.productName.toLowerCase().includes(q))
      );
    });
  }

  return { links: filtered, stats };
}

export function getPaymentLinkById(
  businessId: string,
  linkId: string,
  baseUrl: string
): PaymentLink | null {
  expireOverdueLinksForBusiness(businessId);
  const db = getDb();
  const row = db
    .prepare(`SELECT * FROM payment_links WHERE id = ? AND business_id = ?`)
    .get(linkId, businessId) as Record<string, unknown> | undefined;

  if (!row) return null;
  return mapPaymentLinkRow(db, row, baseUrl, true);
}

export function getPublicPaymentLinkByCode(
  linkCode: string,
  baseUrl: string
): { link: PaymentLink; gateway: PaymentGatewayStatus } | null {
  expireOverdueLinkByCode(linkCode);
  const db = getDb();
  const row = db
    .prepare(`SELECT * FROM payment_links WHERE link_code = ?`)
    .get(linkCode) as Record<string, unknown> | undefined;

  if (!row) return null;
  const link = mapPaymentLinkRow(db, row, baseUrl, false);
  const gateway = getGatewayStatus(link.businessId, baseUrl);
  return { link, gateway };
}

export function createPaymentLinkRecord(
  businessId: string,
  baseUrl: string,
  payload: CreatePaymentLinkPayload
): PaymentLink {
  const db = getDb();
  const now = nowIso();
  const linkId = newId('pl');
  const linkCode = newShortCode();

  const amount = Number(payload.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error('Payment amount must be greater than zero.');
  }

  const title = payload.title.trim();
  if (!title) {
    throw new Error('Title or payment description is required.');
  }

  let expiresAt: string | null = null;
  if (payload.expiresAt && payload.expiresAt.trim()) {
    const parsed = new Date(payload.expiresAt);
    if (Number.isNaN(parsed.getTime())) {
      throw new Error('Invalid expiry date.');
    }
    expiresAt = parsed.toISOString();
  }

  db.prepare(
    `INSERT INTO payment_links
     (id, business_id, link_code, creation_method, title, description, amount, currency, customer_name, customer_phone, customer_email, status, expires_at, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Active', ?, ?, ?)`
  ).run(
    linkId,
    businessId,
    linkCode,
    payload.creationMethod === 'product' ? 'product' : 'custom',
    title,
    (payload.description ?? '').trim(),
    Math.round(amount * 100) / 100,
    (payload.currency ?? 'INR').trim() || 'INR',
    (payload.customerName ?? '').trim(),
    (payload.customerPhone ?? '').trim(),
    (payload.customerEmail ?? '').trim(),
    expiresAt,
    now,
    now
  );

  if (payload.creationMethod === 'product' && payload.item) {
    const qty = Math.max(1, Math.floor(Number(payload.item.quantity) || 1));
    const unitPrice = Math.max(0, Number(payload.item.unitPrice) || 0);
    const lineTotal = Math.round(qty * unitPrice * 100) / 100;

    db.prepare(
      `INSERT INTO payment_link_items
       (id, business_id, payment_link_id, catalogue_id, product_id, product_name, product_image, unit_price, quantity, line_total, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      newId('pli'),
      businessId,
      linkId,
      payload.item.catalogueId ?? null,
      payload.item.productId ?? null,
      payload.item.productName.trim() || title,
      (payload.item.productImage ?? '').trim(),
      unitPrice,
      qty,
      lineTotal,
      now
    );
  } else {
    db.prepare(
      `INSERT INTO payment_link_items
       (id, business_id, payment_link_id, catalogue_id, product_id, product_name, product_image, unit_price, quantity, line_total, created_at)
       VALUES (?, ?, ?, NULL, NULL, ?, '', ?, 1, ?, ?)`
    ).run(
      newId('pli'),
      businessId,
      linkId,
      title,
      Math.round(amount * 100) / 100,
      Math.round(amount * 100) / 100,
      now
    );
  }

  recordStatusHistory(db, {
    businessId,
    entityType: 'link',
    entityId: linkId,
    previousStatus: null,
    newStatus: 'Active',
    source: 'merchant',
    note:
      payload.creationMethod === 'product'
        ? 'Payment link created from catalogue product.'
        : 'Custom payment link created.',
  });

  const created = getPaymentLinkById(businessId, linkId, baseUrl);
  if (!created) {
    throw new Error('Failed to load newly created payment link.');
  }
  return created;
}

export function cancelPaymentLinkRecord(
  businessId: string,
  linkId: string,
  baseUrl: string
): PaymentLink | null {
  expireOverdueLinksForBusiness(businessId);
  const db = getDb();
  const row = db
    .prepare(`SELECT * FROM payment_links WHERE id = ? AND business_id = ?`)
    .get(linkId, businessId) as Record<string, unknown> | undefined;

  if (!row) return null;

  const currentStatus = String(row.status);
  if (currentStatus !== 'Active') {
    throw new Error(`Only Active links can be cancelled (current status: ${currentStatus}).`);
  }

  const now = nowIso();
  db.prepare(
    `UPDATE payment_links SET status = 'Cancelled', cancelled_at = ?, updated_at = ? WHERE id = ? AND business_id = ?`
  ).run(now, now, linkId, businessId);

  recordStatusHistory(db, {
    businessId,
    entityType: 'link',
    entityId: linkId,
    previousStatus: currentStatus,
    newStatus: 'Cancelled',
    source: 'merchant',
    note: 'Payment link cancelled by merchant.',
  });

  return getPaymentLinkById(businessId, linkId, baseUrl);
}

export async function initiateCheckoutAttemptForLink(
  linkCode: string,
  baseUrl: string,
  customerInput?: {
    customerName?: string;
    customerPhone?: string;
    customerEmail?: string;
    paymentMethod?: string;
  }
): Promise<
  | {
      ok: true;
      mode: 'razorpay_order' | 'upi_pending';
      transaction: PaymentTransaction;
      gatewayOrderId?: string;
      publishableKeyId?: string;
      upiDeepLink?: string;
    }
  | {
      ok: false;
      code: string;
      message: string;
      transaction?: PaymentTransaction;
    }
> {
  const publicData = getPublicPaymentLinkByCode(linkCode, baseUrl);
  if (!publicData) {
    return { ok: false, code: 'LINK_NOT_FOUND', message: 'Payment link not found.' };
  }

  const { link, gateway } = publicData;
  if (link.status !== 'Active') {
    return {
      ok: false,
      code: 'LINK_INACTIVE',
      message: `This payment link is ${link.status.toLowerCase()} and can no longer accept payments.`,
    };
  }

  const db = getDb();
  const now = nowIso();
  const txId = newId('tx');
  const txRef = `TXN-${Date.now().toString().slice(-6)}-${crypto
    .randomBytes(2)
    .toString('hex')
    .toUpperCase()}`;
  const orderId = `ORD-${link.linkCode.toUpperCase()}`;
  const customerName =
    customerInput?.customerName?.trim() || link.customerName || 'Walk-in Customer';
  const customerPhone =
    customerInput?.customerPhone?.trim() || link.customerPhone || '';
  const customerEmail =
    customerInput?.customerEmail?.trim() || link.customerEmail || '';
  const requestedMethod = customerInput?.paymentMethod?.trim() || 'Online';

  // If Razorpay server credentials are present, create a genuine Razorpay Order
  if (
    gateway.provider === 'razorpay' &&
    gateway.hasServerRazorpaySecret &&
    requestedMethod !== 'UPI_INTENT'
  ) {
    const keyId =
      gateway.publishableKeyId || process.env.RAZORPAY_KEY_ID?.trim() || '';
    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() || '';

    const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: Math.round(link.amount * 100),
        currency: link.currency,
        receipt: txRef,
        notes: {
          businessId: link.businessId,
          paymentLinkId: link.id,
          linkCode: link.linkCode,
        },
      }),
    });

    if (!rzpRes.ok) {
      const errText = await rzpRes.text().catch(() => 'Gateway error');
      db.prepare(
        `INSERT INTO payment_transactions
         (id, business_id, payment_link_id, order_id, transaction_ref, customer_name, customer_phone, customer_email, product_name, amount, refunded_amount, currency, payment_method, payment_gateway, gateway_order_id, gateway_reference_id, status, failure_reason, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 'Razorpay', '', '', 'Failed', ?, ?, ?)`
      ).run(
        txId,
        link.businessId,
        link.id,
        orderId,
        txRef,
        customerName,
        customerPhone,
        customerEmail,
        link.title,
        link.amount,
        link.currency,
        requestedMethod,
        `Gateway order creation failed (${rzpRes.status}): ${errText.slice(0, 180)}`,
        now,
        now
      );

      recordStatusHistory(db, {
        businessId: link.businessId,
        entityType: 'transaction',
        entityId: txId,
        previousStatus: null,
        newStatus: 'Failed',
        source: 'system',
        note: 'Gateway rejected order initialization.',
      });

      const failedTx = getTransactionById(link.businessId, txId);
      return {
        ok: false,
        code: 'GATEWAY_ORDER_FAILED',
        message: 'Could not initialize gateway order. Attempt logged as Failed.',
        transaction: failedTx ?? undefined,
      };
    }

    const rzpOrder = (await rzpRes.json()) as { id: string };
    db.prepare(
      `INSERT INTO payment_transactions
       (id, business_id, payment_link_id, order_id, transaction_ref, customer_name, customer_phone, customer_email, product_name, amount, refunded_amount, currency, payment_method, payment_gateway, gateway_order_id, gateway_reference_id, status, failure_reason, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 'Razorpay', ?, '', 'Pending', '', ?, ?)`
    ).run(
      txId,
      link.businessId,
      link.id,
      orderId,
      txRef,
      customerName,
      customerPhone,
      customerEmail,
      link.title,
      link.amount,
      link.currency,
      requestedMethod,
      rzpOrder.id,
      now,
      now
    );

    recordStatusHistory(db, {
      businessId: link.businessId,
      entityType: 'transaction',
      entityId: txId,
      previousStatus: null,
      newStatus: 'Pending',
      source: 'system',
      note: `Razorpay order ${rzpOrder.id} created; awaiting verified capture.`,
    });

    const pendingTx = getTransactionById(link.businessId, txId);
    if (!pendingTx) {
      return { ok: false, code: 'TX_ERROR', message: 'Failed to load transaction.' };
    }

    return {
      ok: true,
      mode: 'razorpay_order',
      transaction: pendingTx,
      gatewayOrderId: rzpOrder.id,
      publishableKeyId: keyId,
    };
  }

  // Direct UPI VPA intent mode (creates Pending record only — never marks Successful without verified webhook)
  if (gateway.upiEnabled && gateway.merchantUpiId.trim()) {
    db.prepare(
      `INSERT INTO payment_transactions
       (id, business_id, payment_link_id, order_id, transaction_ref, customer_name, customer_phone, customer_email, product_name, amount, refunded_amount, currency, payment_method, payment_gateway, gateway_order_id, gateway_reference_id, status, failure_reason, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, 'UPI', 'Direct UPI', ?, '', 'Pending', '', ?, ?)`
    ).run(
      txId,
      link.businessId,
      link.id,
      orderId,
      txRef,
      customerName,
      customerPhone,
      customerEmail,
      link.title,
      link.amount,
      link.currency,
      orderId,
      now,
      now
    );

    recordStatusHistory(db, {
      businessId: link.businessId,
      entityType: 'transaction',
      entityId: txId,
      previousStatus: null,
      newStatus: 'Pending',
      source: 'system',
      note: 'UPI payment initiated; awaiting verified gateway/bank confirmation.',
    });

    const pendingTx = getTransactionById(link.businessId, txId);
    if (!pendingTx) {
      return { ok: false, code: 'TX_ERROR', message: 'Failed to load transaction.' };
    }

    const upiDeepLink = `upi://pay?pa=${encodeURIComponent(
      gateway.merchantUpiId.trim()
    )}&pn=${encodeURIComponent('KivoSell Merchant')}&am=${encodeURIComponent(
      link.amount.toFixed(2)
    )}&cu=${encodeURIComponent(link.currency)}&tn=${encodeURIComponent(txRef)}`;

    return {
      ok: true,
      mode: 'upi_pending',
      transaction: pendingTx,
      upiDeepLink,
    };
  }

  return {
    ok: false,
    code: 'GATEWAY_NOT_CONFIGURED',
    message:
      'No verified online payment gateway or UPI ID is configured for this business yet.',
  };
}

export function verifyGatewayPaymentSignature(params: {
  gatewayOrderId: string;
  gatewayPaymentId: string;
  gatewaySignature: string;
  paymentMethod?: string;
}):
  | { ok: true; transaction: PaymentTransaction }
  | { ok: false; statusCode: number; message: string } {
  const secret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!secret) {
    return {
      ok: false,
      statusCode: 503,
      message:
        'Gateway verification secret is not configured on the server. Payment cannot be verified.',
    };
  }

  const db = getDb();
  const row = db
    .prepare(`SELECT * FROM payment_transactions WHERE gateway_order_id = ?`)
    .get(params.gatewayOrderId) as Record<string, unknown> | undefined;

  if (!row) {
    return {
      ok: false,
      statusCode: 404,
      message: 'Pending gateway order transaction not found.',
    };
  }

  const expectedHex = crypto
    .createHmac('sha256', secret)
    .update(`${params.gatewayOrderId}|${params.gatewayPaymentId}`)
    .digest('hex');

  const actualBuf = Buffer.from(params.gatewaySignature.trim(), 'hex');
  const expectedBuf = Buffer.from(expectedHex, 'hex');

  if (
    actualBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(actualBuf, expectedBuf)
  ) {
    return {
      ok: false,
      statusCode: 403,
      message: 'Payment signature verification failed.',
    };
  }

  const businessId = String(row.business_id);
  const txId = String(row.id);
  const previousStatus = String(row.status);
  const now = nowIso();

  if (previousStatus !== 'Successful' && previousStatus !== 'Refunded') {
    db.prepare(
      `UPDATE payment_transactions
       SET status = 'Successful', gateway_reference_id = ?, payment_method = ?, paid_at = ?, updated_at = ?
       WHERE id = ? AND business_id = ? AND status NOT IN ('Successful', 'Refunded')`
    ).run(
      params.gatewayPaymentId,
      params.paymentMethod?.trim() || String(row.payment_method),
      now,
      now,
      txId,
      businessId
    );

    recordStatusHistory(db, {
      businessId,
      entityType: 'transaction',
      entityId: txId,
      previousStatus,
      newStatus: 'Successful',
      source: 'gateway_verify',
      note: `Verified payment signature (${params.gatewayPaymentId}).`,
    });

    if (row.payment_link_id) {
      const linkId = String(row.payment_link_id);
      const linkRow = db
        .prepare(`SELECT status FROM payment_links WHERE id = ? AND business_id = ?`)
        .get(linkId, businessId) as { status: string } | undefined;

      if (linkRow && linkRow.status !== 'Paid') {
        db.prepare(
          `UPDATE payment_links SET status = 'Paid', paid_at = ?, updated_at = ? WHERE id = ? AND business_id = ?`
        ).run(now, now, linkId, businessId);

        recordStatusHistory(db, {
          businessId,
          entityType: 'link',
          entityId: linkId,
          previousStatus: linkRow.status,
          newStatus: 'Paid',
          source: 'gateway_verify',
          note: `Marked Paid after verified payment ${params.gatewayPaymentId}.`,
        });
      }
    }
  }

  const updated = getTransactionById(businessId, txId);
  if (!updated) {
    return { ok: false, statusCode: 500, message: 'Failed to load verified transaction.' };
  }
  return { ok: true, transaction: updated };
}

export function processVerifiedWebhookEvent(params: {
  rawBody: string;
  signatureHeader: string;
  event: string;
  transactionRef?: string;
  gatewayOrderId?: string;
  gatewayPaymentId?: string;
  paymentMethod?: string;
  failureReason?: string;
  refundAmount?: number;
  gatewayRefundId?: string;
}): { ok: true; status: string } | { ok: false; statusCode: number; message: string } {
  const webhookSecret =
    process.env.PAYMENT_WEBHOOK_SECRET?.trim() ||
    process.env.RAZORPAY_KEY_SECRET?.trim();

  if (!webhookSecret) {
    return {
      ok: false,
      statusCode: 503,
      message:
        'PAYMENT_WEBHOOK_SECRET is not configured on the server. Webhook verification unavailable.',
    };
  }

  const expectedHex = crypto
    .createHmac('sha256', webhookSecret)
    .update(params.rawBody)
    .digest('hex');

  const actualBuf = Buffer.from(params.signatureHeader.trim(), 'hex');
  const expectedBuf = Buffer.from(expectedHex, 'hex');

  if (
    actualBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(actualBuf, expectedBuf)
  ) {
    return {
      ok: false,
      statusCode: 403,
      message: 'Invalid webhook HMAC signature.',
    };
  }

  const db = getDb();
  const row = (
    params.gatewayOrderId
      ? db
          .prepare(`SELECT * FROM payment_transactions WHERE gateway_order_id = ?`)
          .get(params.gatewayOrderId)
      : params.gatewayPaymentId
        ? db
            .prepare(`SELECT * FROM payment_transactions WHERE gateway_reference_id = ?`)
            .get(params.gatewayPaymentId)
        : params.transactionRef
          ? db
              .prepare(`SELECT * FROM payment_transactions WHERE transaction_ref = ?`)
              .get(params.transactionRef)
          : undefined
  ) as Record<string, unknown> | undefined;

  if (!row) {
    return { ok: false, statusCode: 404, message: 'Matching transaction not found.' };
  }

  const txId = String(row.id);
  const businessId = String(row.business_id);
  const prevStatus = String(row.status);
  const now = nowIso();

  if (params.event === 'payment.captured' || params.event === 'payment.succeeded') {
    if (prevStatus === 'Refunded') {
      return { ok: true, status: prevStatus };
    }

    if (prevStatus !== 'Successful') {
      db.prepare(
      `UPDATE payment_transactions
       SET status = 'Successful', gateway_reference_id = COALESCE(NULLIF(?, ''), gateway_reference_id),
           payment_method = COALESCE(NULLIF(?, ''), payment_method), paid_at = ?, updated_at = ?
       WHERE id = ? AND business_id = ? AND status NOT IN ('Successful', 'Refunded')`
    ).run(
      params.gatewayPaymentId ?? '',
      params.paymentMethod ?? '',
      now,
      now,
      txId,
      businessId
    );

      recordStatusHistory(db, {
      businessId,
      entityType: 'transaction',
      entityId: txId,
      previousStatus: prevStatus,
      newStatus: 'Successful',
      source: 'gateway_webhook',
      note: `Verified webhook event ${params.event}.`,
      });
    }

    if (row.payment_link_id) {
      const linkId = String(row.payment_link_id);
      const linkRow = db
        .prepare(`SELECT status FROM payment_links WHERE id = ? AND business_id = ?`)
        .get(linkId, businessId) as { status: string } | undefined;
      if (linkRow && linkRow.status !== 'Paid') {
        db.prepare(
          `UPDATE payment_links SET status = 'Paid', paid_at = ?, updated_at = ? WHERE id = ? AND business_id = ?`
        ).run(now, now, linkId, businessId);
        recordStatusHistory(db, {
          businessId,
          entityType: 'link',
          entityId: linkId,
          previousStatus: linkRow.status,
          newStatus: 'Paid',
          source: 'gateway_webhook',
          note: `Marked Paid via webhook ${params.event}.`,
        });
      }
    }

    return { ok: true, status: 'Successful' };
  }

  if (params.event === 'payment.failed') {
    if (prevStatus === 'Successful' || prevStatus === 'Refunded') {
      return { ok: true, status: prevStatus };
    }

    const failureReason =
      params.failureReason?.trim() || 'Gateway reported payment failure.';
    db.prepare(
      `UPDATE payment_transactions
       SET status = 'Failed', failure_reason = ?, updated_at = ?
       WHERE id = ? AND business_id = ? AND status NOT IN ('Successful', 'Refunded')`
    ).run(failureReason, now, txId, businessId);

    recordStatusHistory(db, {
      businessId,
      entityType: 'transaction',
      entityId: txId,
      previousStatus: prevStatus,
      newStatus: 'Failed',
      source: 'gateway_webhook',
      note: failureReason,
    });

    return { ok: true, status: 'Failed' };
  }

  if (
    params.event === 'refund.processed' ||
    params.event === 'payment.refunded' ||
    params.event === 'charge.refunded'
  ) {
    const totalAmount = Math.max(0, Number(row.amount ?? 0));
    const refundAmt =
      typeof params.refundAmount === 'number' && params.refundAmount > 0
        ? Math.min(params.refundAmount, totalAmount)
        : totalAmount;

    if (params.event === 'refund.processed' && params.gatewayRefundId?.trim()) {
      db.prepare(
        `INSERT OR IGNORE INTO payment_refund_events
         (id, business_id, transaction_id, amount, created_at)
         VALUES (?, ?, ?, ?, ?)`
      ).run(params.gatewayRefundId.trim(), businessId, txId, refundAmt, now);
    } else {
      // Older provider events may omit a refund ID. Hash the signed raw
      // webhook payload so retries deduplicate, while distinct same-amount
      // partial refunds remain separate accounting events.
      const legacyRefundEventId = `legacy-${crypto
        .createHash('sha256')
        .update(params.rawBody)
        .digest('hex')}`;
      db.prepare(
        `INSERT OR IGNORE INTO payment_refund_events
         (id, business_id, transaction_id, amount, created_at)
         VALUES (?, ?, ?, ?, ?)`
      ).run(legacyRefundEventId, businessId, txId, refundAmt, now);
    }

    const refundedAmountRow = db
      .prepare(`SELECT COALESCE(SUM(amount), 0) AS total FROM payment_refund_events WHERE transaction_id = ? AND business_id = ?`)
      .get(txId, businessId) as { total: number };
    const totalRefunded = Math.min(totalAmount, Number(refundedAmountRow.total ?? 0));
    const nextStatus = totalRefunded >= totalAmount ? 'Refunded' : prevStatus;

    db.prepare(
      `UPDATE payment_transactions
       SET status = ?, refunded_amount = ?, updated_at = ?
       WHERE id = ? AND business_id = ?`
    ).run(nextStatus, totalRefunded, now, txId, businessId);

    recordStatusHistory(db, {
      businessId,
      entityType: 'transaction',
      entityId: txId,
      previousStatus: prevStatus,
      newStatus: nextStatus,
      source: 'gateway_webhook',
      note: `Refund received: ${refundAmt}; total refunded: ${totalRefunded}.`,
    });

    return { ok: true, status: nextStatus };
  }

  return { ok: false, statusCode: 400, message: `Unsupported webhook event: ${params.event}` };
}

export function recordGatewayCheckoutFailure(
  businessId: string,
  paymentLinkId: string,
  transactionId: string,
  reason: string
): PaymentTransaction | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT * FROM payment_transactions WHERE id = ? AND business_id = ? AND payment_link_id = ?`
    )
    .get(transactionId, businessId, paymentLinkId) as Record<string, unknown> | undefined;

  if (!row) return null;
  const prevStatus = String(row.status);
  if (prevStatus === 'Successful' || prevStatus === 'Refunded') {
    return getTransactionById(businessId, transactionId);
  }

  const now = nowIso();
  const safeReason =
    reason.trim().slice(0, 240) || 'Customer cancelled or gateway payment failed.';

  db.prepare(
    `UPDATE payment_transactions
     SET status = 'Failed', failure_reason = ?, updated_at = ?
     WHERE id = ? AND business_id = ? AND payment_link_id = ?`
  ).run(safeReason, now, transactionId, businessId, paymentLinkId);

  recordStatusHistory(db, {
    businessId,
    entityType: 'transaction',
    entityId: transactionId,
    previousStatus: prevStatus,
    newStatus: 'Failed',
    source: 'system',
    note: safeReason,
  });

  return getTransactionById(businessId, transactionId);
}

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import type {
  CatalogueItem,
  CatalogueLabel,
  CatalogueProduct,
} from '../src/types/dashboard.ts';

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
    CREATE TABLE IF NOT EXISTS catalogues (
      id TEXT PRIMARY KEY,
      business_id TEXT NOT NULL,
      business_name TEXT NOT NULL DEFAULT '',
      name TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT '',
      cover_image TEXT NOT NULL DEFAULT '',
      public_slug TEXT NOT NULL UNIQUE,
      is_published_to_homepage INTEGER NOT NULL DEFAULT 0,
      product_count INTEGER NOT NULL DEFAULT 0,
      visitor_count INTEGER NOT NULL DEFAULT 0,
      enquiry_count INTEGER NOT NULL DEFAULT 0,
      last_opened_date TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS catalogue_products (
      id TEXT PRIMARY KEY,
      business_id TEXT NOT NULL,
      catalogue_id TEXT NOT NULL,
      name TEXT NOT NULL,
      price REAL NOT NULL DEFAULT 0,
      image TEXT NOT NULL DEFAULT '',
      sku TEXT NOT NULL DEFAULT '',
      in_stock INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      FOREIGN KEY (catalogue_id) REFERENCES catalogues(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS catalogue_labels (
      id TEXT PRIMARY KEY,
      business_id TEXT NOT NULL,
      name TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_cat_labels_biz_name
      ON catalogue_labels(business_id, LOWER(name));

    CREATE TABLE IF NOT EXISTS catalogue_label_assignments (
      id TEXT PRIMARY KEY,
      business_id TEXT NOT NULL,
      catalogue_id TEXT NOT NULL,
      label_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      UNIQUE (catalogue_id, label_id),
      FOREIGN KEY (catalogue_id) REFERENCES catalogues(id) ON DELETE CASCADE,
      FOREIGN KEY (label_id) REFERENCES catalogue_labels(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_catalogues_biz_updated
      ON catalogues(business_id, updated_at DESC);
    CREATE INDEX IF NOT EXISTS idx_cat_products_cat
      ON catalogue_products(catalogue_id);
    CREATE INDEX IF NOT EXISTS idx_cat_label_assign_biz
      ON catalogue_label_assignments(business_id, catalogue_id, label_id);
  `);

  dbInstance = db;
  return db;
}

function nowIso(): string {
  return new Date().toISOString();
}

function slugifyName(name: string): string {
  const base = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
  const suffix = crypto.randomBytes(3).toString('hex');
  return `${base || 'catalogue'}-${suffix}`;
}

function isSafeImageUrl(url: unknown): string {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('/')) {
    return trimmed;
  }
  if (/^data:image\/(png|jpeg|jpg|webp);base64,/i.test(trimmed)) {
    return trimmed;
  }
  return '';
}

function mapProductRow(row: Record<string, unknown>): CatalogueProduct {
  return {
    id: String(row.id),
    name: String(row.name),
    price: Number(row.price ?? 0),
    image: row.image ? String(row.image) : undefined,
    sku: row.sku ? String(row.sku) : undefined,
    inStock: Boolean(row.in_stock ?? 1),
  };
}

function mapCatalogueRow(
  db: DatabaseSync,
  row: Record<string, unknown>
): CatalogueItem {
  const catId = String(row.id);
  const businessId = String(row.business_id);

  const productRows = db
    .prepare(
      `SELECT * FROM catalogue_products WHERE catalogue_id = ? AND business_id = ? ORDER BY created_at ASC`
    )
    .all(catId, businessId) as Array<Record<string, unknown>>;

  const labelRows = db
    .prepare(
      `SELECT label_id FROM catalogue_label_assignments WHERE catalogue_id = ? AND business_id = ?`
    )
    .all(catId, businessId) as Array<{ label_id: string }>;

  const products = productRows.map(mapProductRow);

  return {
    id: catId,
    businessId,
    name: String(row.name),
    coverImage: row.cover_image ? String(row.cover_image) : undefined,
    lastOpenedDate: String(row.last_opened_date ?? ''),
    productCount: products.length > 0 ? products.length : Number(row.product_count ?? 0),
    visitorCount: Number(row.visitor_count ?? 0),
    enquiryCount: Number(row.enquiry_count ?? 0),
    category: row.category ? String(row.category) : '',
    categoryHint: row.category ? String(row.category) : '',
    publicSlug: String(row.public_slug),
    isPublishedToHomepage: Boolean(row.is_published_to_homepage),
    labelIds: labelRows.map((r) => String(r.label_id)),
    products,
  };
}

function mapLabelRow(row: Record<string, unknown>): CatalogueLabel {
  return {
    id: String(row.id),
    name: String(row.name),
    createdAt: String(row.created_at),
  };
}

export function listCataloguesAndLabelsForBusiness(businessId: string): {
  catalogues: CatalogueItem[];
  labels: CatalogueLabel[];
} {
  const db = getDb();
  const catRows = db
    .prepare(
      `SELECT * FROM catalogues WHERE business_id = ? ORDER BY updated_at DESC, created_at DESC`
    )
    .all(businessId) as Array<Record<string, unknown>>;

  const labelRows = db
    .prepare(
      `SELECT * FROM catalogue_labels WHERE business_id = ? ORDER BY created_at ASC`
    )
    .all(businessId) as Array<Record<string, unknown>>;

  return {
    catalogues: catRows.map((row) => mapCatalogueRow(db, row)),
    labels: labelRows.map(mapLabelRow),
  };
}

export function createOrUpdateCatalogueForBusiness(
  businessId: string,
  businessName: string,
  payload: CatalogueItem
): CatalogueItem {
  const db = getDb();
  const now = nowIso();
  const catId = (payload.id || `cat-${crypto.randomUUID()}`).trim().slice(0, 100);
  const name = (payload.name || '').trim().slice(0, 120);
  if (!name) {
    throw new Error('Catalogue title is required.');
  }

  const category = (payload.category ?? payload.categoryHint ?? '').trim().slice(0, 80);
  const coverImage = isSafeImageUrl(payload.coverImage);
  const products = Array.isArray(payload.products) ? payload.products : [];
  const productCount = products.length > 0 ? products.length : Math.max(0, Number(payload.productCount) || 0);

  const existing = db
    .prepare(`SELECT id, business_id, public_slug, created_at FROM catalogues WHERE id = ?`)
    .get(catId) as { id: string; business_id: string; public_slug: string; created_at: string } | undefined;

  if (existing && existing.business_id !== businessId) {
    throw new Error('You do not have permission to modify this catalogue.');
  }

  const publicSlug = existing?.public_slug || (payload.publicSlug?.trim() || slugifyName(name));

  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare(
      `INSERT INTO catalogues
       (id, business_id, business_name, name, category, cover_image, public_slug, is_published_to_homepage, product_count, visitor_count, enquiry_count, last_opened_date, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         business_name = excluded.business_name,
         name = excluded.name,
         category = excluded.category,
         cover_image = excluded.cover_image,
         is_published_to_homepage = excluded.is_published_to_homepage,
         product_count = excluded.product_count,
         visitor_count = excluded.visitor_count,
         enquiry_count = excluded.enquiry_count,
         last_opened_date = excluded.last_opened_date,
         updated_at = excluded.updated_at`
    ).run(
      catId,
      businessId,
      businessName.trim().slice(0, 120),
      name,
      category,
      coverImage,
      publicSlug,
      payload.isPublishedToHomepage ? 1 : 0,
      productCount,
      Math.max(0, Number(payload.visitorCount) || 0),
      Math.max(0, Number(payload.enquiryCount) || 0),
      (payload.lastOpenedDate || '').trim().slice(0, 40),
      existing?.created_at || now,
      now
    );

    // Sync products cleanly
    db.prepare(`DELETE FROM catalogue_products WHERE catalogue_id = ? AND business_id = ?`).run(
      catId,
      businessId
    );

    const insertProd = db.prepare(
      `INSERT INTO catalogue_products
       (id, business_id, catalogue_id, name, price, image, sku, in_stock, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    for (const prod of products) {
      const prodId = (prod.id || `prod-${crypto.randomUUID()}`).trim().slice(0, 100);
      const prodName = (prod.name || '').trim().slice(0, 120);
      if (!prodName) continue;
      insertProd.run(
        prodId,
        businessId,
        catId,
        prodName,
        Math.max(0, Number(prod.price) || 0),
        isSafeImageUrl(prod.image),
        (prod.sku ?? '').trim().slice(0, 60),
        prod.inStock === false ? 0 : 1,
        now
      );
    }

    // Sync label assignments safely (verify labels belong to the same business; avoid duplicates)
    if (Array.isArray(payload.labelIds)) {
      db.prepare(
        `DELETE FROM catalogue_label_assignments WHERE catalogue_id = ? AND business_id = ?`
      ).run(catId, businessId);

      const uniqueLabelIds = Array.from(
        new Set(payload.labelIds.filter((id) => typeof id === 'string' && id.trim()))
      );
      for (const labelId of uniqueLabelIds) {
        const labelExists = db
          .prepare(`SELECT id FROM catalogue_labels WHERE id = ? AND business_id = ?`)
          .get(labelId, businessId);
        if (labelExists) {
          db.prepare(
            `INSERT OR IGNORE INTO catalogue_label_assignments
             (id, business_id, catalogue_id, label_id, created_at)
             VALUES (?, ?, ?, ?, ?)`
          ).run(`cla_${crypto.randomUUID()}`, businessId, catId, labelId, now);
        }
      }
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  const savedRow = db
    .prepare(`SELECT * FROM catalogues WHERE id = ? AND business_id = ?`)
    .get(catId, businessId) as Record<string, unknown>;
  return mapCatalogueRow(db, savedRow);
}

export function bootstrapCataloguesAndLabels(
  businessId: string,
  businessName: string,
  incomingCatalogues: CatalogueItem[],
  incomingLabels: CatalogueLabel[]
): { catalogues: CatalogueItem[]; labels: CatalogueLabel[] } {
  const db = getDb();
  const existingState = listCataloguesAndLabelsForBusiness(businessId);
  const now = nowIso();

  // Only seed incoming localStorage items when the business DB has zero records yet
  if (existingState.labels.length === 0 && incomingLabels.length > 0) {
    for (const lbl of incomingLabels) {
      const cleanName = (lbl.name || '').trim().slice(0, 40);
      if (!cleanName) continue;
      const lblId = (lbl.id || `lbl-${crypto.randomUUID()}`).trim().slice(0, 80);
      try {
        db.prepare(
          `INSERT OR IGNORE INTO catalogue_labels (id, business_id, name, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?)`
        ).run(lblId, businessId, cleanName, lbl.createdAt || now, now);
      } catch {
        // Ignore duplicate name constraint safely
      }
    }
  }

  if (existingState.catalogues.length === 0 && incomingCatalogues.length > 0) {
    for (const cat of incomingCatalogues) {
      if (cat.name?.trim()) {
        try {
          createOrUpdateCatalogueForBusiness(businessId, businessName, cat);
        } catch {
          // Skip invalid entries cleanly
        }
      }
    }
  }

  return listCataloguesAndLabelsForBusiness(businessId);
}

export function createLabelForBusiness(
  businessId: string,
  rawName: string,
  requestedId?: string
): CatalogueLabel {
  const db = getDb();
  const name = rawName.trim().slice(0, 40);
  if (!name) {
    throw new Error('Please enter a label name.');
  }

  const duplicate = db
    .prepare(
      `SELECT id FROM catalogue_labels WHERE business_id = ? AND LOWER(name) = LOWER(?)`
    )
    .get(businessId, name);
  if (duplicate) {
    throw new Error('A label with this name already exists.');
  }

  const cleanRequestedId =
    typeof requestedId === 'string'
      ? requestedId.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80)
      : '';
  const idConflict = cleanRequestedId
    ? db.prepare(`SELECT id FROM catalogue_labels WHERE id = ?`).get(cleanRequestedId)
    : undefined;
  const id = cleanRequestedId && !idConflict ? cleanRequestedId : `lbl-${crypto.randomUUID()}`;
  const now = nowIso();
  db.prepare(
    `INSERT INTO catalogue_labels (id, business_id, name, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?)`
  ).run(id, businessId, name, now, now);

  return { id, name, createdAt: now };
}

export function renameLabelForBusiness(
  businessId: string,
  labelId: string,
  rawName: string
): CatalogueLabel | null {
  const db = getDb();
  const existing = db
    .prepare(`SELECT * FROM catalogue_labels WHERE id = ? AND business_id = ?`)
    .get(labelId, businessId) as Record<string, unknown> | undefined;
  if (!existing) return null;

  const name = rawName.trim().slice(0, 40);
  if (!name) {
    throw new Error('Please enter a label name.');
  }

  const duplicate = db
    .prepare(
      `SELECT id FROM catalogue_labels WHERE business_id = ? AND id != ? AND LOWER(name) = LOWER(?)`
    )
    .get(businessId, labelId, name);
  if (duplicate) {
    throw new Error('A label with this name already exists.');
  }

  const now = nowIso();
  db.prepare(
    `UPDATE catalogue_labels SET name = ?, updated_at = ? WHERE id = ? AND business_id = ?`
  ).run(name, now, labelId, businessId);

  return {
    id: labelId,
    name,
    createdAt: String(existing.created_at),
  };
}

export function deleteLabelForBusiness(
  businessId: string,
  labelId: string
): boolean {
  const db = getDb();
  const result = db
    .prepare(`DELETE FROM catalogue_labels WHERE id = ? AND business_id = ?`)
    .run(labelId, businessId);
  return result.changes > 0;
}

export function setCatalogueLabelsForBusiness(
  businessId: string,
  catalogueId: string,
  labelIds: string[]
): CatalogueItem | null {
  const db = getDb();
  const catRow = db
    .prepare(`SELECT * FROM catalogues WHERE id = ? AND business_id = ?`)
    .get(catalogueId, businessId) as Record<string, unknown> | undefined;
  if (!catRow) return null;

  const now = nowIso();
  db.prepare(
    `DELETE FROM catalogue_label_assignments WHERE catalogue_id = ? AND business_id = ?`
  ).run(catalogueId, businessId);

  const uniqueIds = Array.from(new Set(labelIds.filter((id) => typeof id === 'string' && id.trim())));
  for (const labelId of uniqueIds) {
    const labelExists = db
      .prepare(`SELECT id FROM catalogue_labels WHERE id = ? AND business_id = ?`)
      .get(labelId, businessId);
    if (labelExists) {
      db.prepare(
        `INSERT OR IGNORE INTO catalogue_label_assignments
         (id, business_id, catalogue_id, label_id, created_at)
         VALUES (?, ?, ?, ?, ?)`
      ).run(`cla_${crypto.randomUUID()}`, businessId, catalogueId, labelId, now);
    }
  }

  db.prepare(`UPDATE catalogues SET updated_at = ? WHERE id = ? AND business_id = ?`).run(
    now,
    catalogueId,
    businessId
  );

  const updated = db
    .prepare(`SELECT * FROM catalogues WHERE id = ? AND business_id = ?`)
    .get(catalogueId, businessId) as Record<string, unknown>;
  return mapCatalogueRow(db, updated);
}

function validateOwnedCatalogueIds(
  db: DatabaseSync,
  businessId: string,
  catalogueIds: string[]
): string[] {
  const uniqueIds = Array.from(
    new Set(
      catalogueIds
        .filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
        .map((id) => id.trim())
    )
  );
  if (uniqueIds.length === 0) {
    throw new Error('Select at least one catalogue.');
  }

  const placeholders = uniqueIds.map(() => '?').join(', ');
  const ownedRows = db
    .prepare(
      `SELECT id FROM catalogues WHERE business_id = ? AND id IN (${placeholders})`
    )
    .all(businessId, ...uniqueIds) as Array<{ id: string }>;

  if (ownedRows.length !== uniqueIds.length) {
    throw new Error('One or more selected catalogues were not found for this business.');
  }

  return uniqueIds;
}

export function bulkPublishCataloguesToHomepage(
  businessId: string,
  catalogueIds: string[],
  publish: boolean = true
): { updatedCount: number; catalogues: CatalogueItem[] } {
  const db = getDb();
  const validIds = validateOwnedCatalogueIds(db, businessId, catalogueIds);
  const now = nowIso();
  const placeholders = validIds.map(() => '?').join(', ');

  const result = db
    .prepare(
      `UPDATE catalogues
       SET is_published_to_homepage = ?, updated_at = ?
       WHERE business_id = ? AND id IN (${placeholders})`
    )
    .run(publish ? 1 : 0, now, businessId, ...validIds);

  const { catalogues } = listCataloguesAndLabelsForBusiness(businessId);
  return { updatedCount: Number(result.changes ?? 0), catalogues };
}

export function bulkAddLabelsToCatalogues(
  businessId: string,
  catalogueIds: string[],
  labelIds: string[]
): { addedAssignments: number; catalogues: CatalogueItem[] } {
  const db = getDb();
  const validCatIds = validateOwnedCatalogueIds(db, businessId, catalogueIds);
  const uniqueLabelIds = Array.from(
    new Set(labelIds.filter((id) => typeof id === 'string' && id.trim().length > 0))
  );
  if (uniqueLabelIds.length === 0) {
    throw new Error('Select at least one label to apply.');
  }

  const labelPlaceholders = uniqueLabelIds.map(() => '?').join(', ');
  const ownedLabels = db
    .prepare(
      `SELECT id FROM catalogue_labels WHERE business_id = ? AND id IN (${labelPlaceholders})`
    )
    .all(businessId, ...uniqueLabelIds) as Array<{ id: string }>;
  if (ownedLabels.length !== uniqueLabelIds.length) {
    throw new Error('One or more selected labels do not belong to this business.');
  }

  const now = nowIso();
  const insertStmt = db.prepare(
    `INSERT OR IGNORE INTO catalogue_label_assignments
     (id, business_id, catalogue_id, label_id, created_at)
     VALUES (?, ?, ?, ?, ?)`
  );
  const touchCat = db.prepare(
    `UPDATE catalogues SET updated_at = ? WHERE id = ? AND business_id = ?`
  );

  let addedAssignments = 0;
  for (const catId of validCatIds) {
    for (const labelId of uniqueLabelIds) {
      const res = insertStmt.run(
        `cla_${crypto.randomUUID()}`,
        businessId,
        catId,
        labelId,
        now
      );
      addedAssignments += Number(res.changes ?? 0);
    }
    touchCat.run(now, catId, businessId);
  }

  const { catalogues } = listCataloguesAndLabelsForBusiness(businessId);
  return { addedAssignments, catalogues };
}

export function bulkRemoveLabelsFromCatalogues(
  businessId: string,
  catalogueIds: string[],
  labelIds: string[]
): { removedAssignments: number; catalogues: CatalogueItem[] } {
  const db = getDb();
  const validCatIds = validateOwnedCatalogueIds(db, businessId, catalogueIds);
  const uniqueLabelIds = Array.from(
    new Set(labelIds.filter((id) => typeof id === 'string' && id.trim().length > 0))
  );
  if (uniqueLabelIds.length === 0) {
    throw new Error('Select at least one label to remove.');
  }

  const catPlaceholders = validCatIds.map(() => '?').join(', ');
  const labelPlaceholders = uniqueLabelIds.map(() => '?').join(', ');

  const result = db
    .prepare(
      `DELETE FROM catalogue_label_assignments
       WHERE business_id = ?
         AND catalogue_id IN (${catPlaceholders})
         AND label_id IN (${labelPlaceholders})`
    )
    .run(businessId, ...validCatIds, ...uniqueLabelIds);

  const now = nowIso();
  const touchCat = db.prepare(
    `UPDATE catalogues SET updated_at = ? WHERE id = ? AND business_id = ?`
  );
  for (const catId of validCatIds) {
    touchCat.run(now, catId, businessId);
  }

  const { catalogues } = listCataloguesAndLabelsForBusiness(businessId);
  return { removedAssignments: Number(result.changes ?? 0), catalogues };
}

export function bulkDeleteCataloguesForBusiness(
  businessId: string,
  catalogueIds: string[]
): { deletedCount: number; catalogues: CatalogueItem[] } {
  const db = getDb();
  const validCatIds = validateOwnedCatalogueIds(db, businessId, catalogueIds);
  const placeholders = validCatIds.map(() => '?').join(', ');

  const result = db
    .prepare(
      `DELETE FROM catalogues WHERE business_id = ? AND id IN (${placeholders})`
    )
    .run(businessId, ...validCatIds);

  const { catalogues } = listCataloguesAndLabelsForBusiness(businessId);
  return { deletedCount: Number(result.changes ?? 0), catalogues };
}

export function getPublicCatalogueBySlug(slug: string): {
  businessName: string;
  catalogue: CatalogueItem;
} | null {
  const db = getDb();
  const cleanSlug = slug.trim();
  if (!cleanSlug) return null;

  const row = db
    .prepare(`SELECT * FROM catalogues WHERE public_slug = ?`)
    .get(cleanSlug) as Record<string, unknown> | undefined;

  if (!row) return null;

  // Increment real public view counter cleanly
  db.prepare(`UPDATE catalogues SET visitor_count = visitor_count + 1 WHERE id = ?`).run(
    String(row.id)
  );

  const refreshed = db
    .prepare(`SELECT * FROM catalogues WHERE id = ?`)
    .get(String(row.id)) as Record<string, unknown>;

  const mappedCatalogue = mapCatalogueRow(db, refreshed);
  // Public catalogue pages only need storefront content. Do not expose internal
  // tenant identifiers or merchant-only label assignment IDs to anonymous visitors.
  const { businessId: _businessId, labelIds: _labelIds, ...publicCatalogue } = mappedCatalogue;

  return {
    businessName: String(refreshed.business_name || 'KivoSell Merchant'),
    catalogue: publicCatalogue,
  };
}

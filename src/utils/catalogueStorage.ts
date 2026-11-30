import type {
  CatalogueItem,
  CatalogueLabel,
  CatalogueProduct,
} from '../types/dashboard';

const CATALOGUES_STORAGE_KEY = 'kivosell_catalogues_v1';
const CATALOGUE_LABELS_STORAGE_KEY = 'kivosell_catalogue_labels_v1';

const DEFAULT_STARTER_LABELS: CatalogueLabel[] = [
  { id: 'lbl-amit', name: 'Amit', createdAt: '2026-01-01T00:00:00.000Z' },
  { id: 'lbl-sunil', name: 'Sunil', createdAt: '2026-01-01T00:00:01.000Z' },
  { id: 'lbl-sonu', name: 'Sonu', createdAt: '2026-01-01T00:00:02.000Z' },
];

export function formatCatalogueDate(date: Date = new Date()): string {
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function createDraftCatalogueId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `cat-${crypto.randomUUID()}`;
  }
  return `cat-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createCatalogueLabelId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `lbl-${crypto.randomUUID()}`;
  }
  return `lbl-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function isValidCatalogueProduct(value: unknown): value is CatalogueProduct {
  if (!value || typeof value !== 'object') return false;
  const p = value as Partial<CatalogueProduct>;
  return (
    typeof p.id === 'string' &&
    p.id.length > 0 &&
    typeof p.name === 'string' &&
    typeof p.price === 'number' &&
    Number.isFinite(p.price)
  );
}

function isValidCatalogueItem(value: unknown): value is CatalogueItem {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<CatalogueItem>;
  return (
    typeof item.id === 'string' &&
    item.id.length > 0 &&
    typeof item.name === 'string' &&
    typeof item.lastOpenedDate === 'string' &&
    typeof item.productCount === 'number' &&
    typeof item.visitorCount === 'number' &&
    typeof item.enquiryCount === 'number'
  );
}

function isValidCatalogueLabel(value: unknown): value is CatalogueLabel {
  if (!value || typeof value !== 'object') return false;
  const label = value as Partial<CatalogueLabel>;
  return (
    typeof label.id === 'string' &&
    label.id.trim().length > 0 &&
    typeof label.name === 'string' &&
    label.name.trim().length > 0
  );
}

export function loadCatalogues(): CatalogueItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CATALOGUES_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidCatalogueItem).map((item) => {
      const visibility =
        item.visibility === 'published' || item.visibility === 'draft'
          ? item.visibility
          : item.isPublishedToHomepage
            ? 'published'
            : 'draft';
      return {
        ...item,
        description:
          typeof item.description === 'string' ? item.description : '',
        createdAt:
          typeof item.createdAt === 'string'
            ? item.createdAt
            : item.lastOpenedDate,
        category:
          typeof item.category === 'string'
            ? item.category
            : typeof item.categoryHint === 'string'
              ? item.categoryHint
              : '',
        publicSlug:
          typeof item.publicSlug === 'string' ? item.publicSlug : undefined,
        visibility,
        isPublishedToHomepage: visibility === 'published',
        labelIds: Array.isArray(item.labelIds)
          ? item.labelIds.filter((id): id is string => typeof id === 'string')
          : [],
        products: Array.isArray(item.products)
          ? item.products.filter(isValidCatalogueProduct)
          : [],
      };
    });
  } catch {
    return [];
  }
}

export function saveCatalogues(catalogues: CatalogueItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      CATALOGUES_STORAGE_KEY,
      JSON.stringify(catalogues)
    );
  } catch {
    // Ignore storage quota or restricted context failures cleanly
  }
}

export function upsertCatalogueList(
  existing: CatalogueItem[],
  item: CatalogueItem
): CatalogueItem[] {
  const visibility =
    item.visibility === 'published' || item.visibility === 'draft'
      ? item.visibility
      : item.isPublishedToHomepage
        ? 'published'
        : 'draft';
  const normalized: CatalogueItem = {
    ...item,
    description: item.description ?? '',
    createdAt: item.createdAt ?? item.lastOpenedDate,
    category: item.category ?? item.categoryHint ?? '',
    visibility,
    isPublishedToHomepage: visibility === 'published',
    labelIds: Array.isArray(item.labelIds) ? item.labelIds : [],
    products: Array.isArray(item.products) ? item.products : [],
  };
  const index = existing.findIndex((entry) => entry.id === normalized.id);
  if (index === -1) {
    return [normalized, ...existing];
  }
  return existing.map((entry) =>
    entry.id === normalized.id ? normalized : entry
  );
}

export function loadCatalogueLabels(): CatalogueLabel[] {
  if (typeof window === 'undefined') return DEFAULT_STARTER_LABELS;
  try {
    const raw = window.localStorage.getItem(CATALOGUE_LABELS_STORAGE_KEY);
    if (raw === null) {
      window.localStorage.setItem(
        CATALOGUE_LABELS_STORAGE_KEY,
        JSON.stringify(DEFAULT_STARTER_LABELS)
      );
      return DEFAULT_STARTER_LABELS;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidCatalogueLabel).map((label) => ({
      id: label.id,
      name: label.name.trim(),
      createdAt:
        typeof label.createdAt === 'string'
          ? label.createdAt
          : new Date().toISOString(),
    }));
  } catch {
    return [];
  }
}

export function saveCatalogueLabels(labels: CatalogueLabel[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      CATALOGUE_LABELS_STORAGE_KEY,
      JSON.stringify(labels)
    );
  } catch {
    // Ignore storage quota or restricted context failures cleanly
  }
}

import {
  ArrowRight,
  BookOpen,
  Check,
  Edit3,
  Grid,
  Layers,
  List,
  Plus,
  Sliders,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type {
  CustomFieldDefinition,
  CustomFieldInputType,
  ProductOptionPreset,
  ProductTypeDefinition,
} from '../../../types/accountSettings';
import type { Product } from '../../../types/portal';
import type {
  StoreBuilderConfig,
  StoreCatalogueDisplayConfig,
  StoreProductCardStyle,
  StoreProductDisplayConfig,
} from '../../../types/storeBuilder';

interface ProductTileSettingsPanelProps {
  mode: 'grid' | 'list';
  productDisplay: StoreProductDisplayConfig;
  onChangeProductDisplay: (next: StoreProductDisplayConfig) => void;
  onNotify: (msg: string) => void;
}

const CARD_STYLES: Array<{ id: StoreProductCardStyle; label: string }> = [
  { id: 'minimal', label: 'Minimal' },
  { id: 'detailed', label: 'Detailed' },
  { id: 'bordered', label: 'Bordered' },
  { id: 'elevated', label: 'Elevated' },
];

export function ProductTileSettingsPanel({
  mode,
  productDisplay,
  onChangeProductDisplay,
  onNotify,
}: ProductTileSettingsPanelProps) {
  const [draft, setDraft] = useState<StoreProductDisplayConfig>({
    ...productDisplay,
    layout: mode,
  });

  const handleSave = () => {
    onChangeProductDisplay({ ...draft, layout: mode });
    onNotify(
      `Saved Product ${mode === 'grid' ? 'Grid' : 'List'} Tile preferences to Store Management.`
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1261FF]/20 text-[#00C6E8]">
            {mode === 'grid' ? (
              <Grid className="h-5 w-5" />
            ) : (
              <List className="h-5 w-5" />
            )}
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              {mode === 'grid' ? 'Product Grid Tile' : 'Product List Tile'}
            </h2>
            <p className="mt-0.5 text-xs text-[#94A3B8]">
              Controls product card structure in Store Management and Public Storefront Preview.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleSave}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#1261FF] px-4 text-xs font-semibold text-white hover:bg-[#1D6BFF]"
        >
          <Check className="h-4 w-4" />
          <span>Apply to Storefront</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 space-y-4 lg:col-span-7">
          {mode === 'grid' && (
            <div>
              <label className="mb-2 block text-xs font-semibold text-[#94A3B8]">
                Products Per Row (Desktop Grid)
              </label>
              <div className="grid grid-cols-3 gap-2">
                {([2, 3, 4] as const).map((cols) => (
                  <button
                    key={cols}
                    type="button"
                    onClick={() => setDraft({ ...draft, productsPerRow: cols })}
                    className={`rounded-xl border py-2.5 text-xs font-semibold transition ${
                      draft.productsPerRow === cols
                        ? 'border-[#00C6E8] bg-[#1261FF]/20 text-white'
                        : 'border-[#1E2D47] bg-[#0D1729] text-[#94A3B8]'
                    }`}
                  >
                    {cols} Columns
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="mb-2 block text-xs font-semibold text-[#94A3B8]">
              Product Image Aspect Ratio
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['square', 'portrait', 'landscape'] as const).map((ratio) => (
                <button
                  key={ratio}
                  type="button"
                  onClick={() => setDraft({ ...draft, imageRatio: ratio })}
                  className={`rounded-xl border py-2.5 text-xs font-semibold capitalize transition ${
                    draft.imageRatio === ratio
                      ? 'border-[#00C6E8] bg-[#1261FF]/20 text-white'
                      : 'border-[#1E2D47] bg-[#0D1729] text-[#94A3B8]'
                  }`}
                >
                  {ratio}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-[#94A3B8]">
              Card Surface Style
            </label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {CARD_STYLES.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setDraft({ ...draft, cardStyle: st.id })}
                  className={`rounded-xl border py-2.5 text-xs font-semibold transition ${
                    draft.cardStyle === st.id
                      ? 'border-[#00C6E8] bg-[#1261FF]/20 text-white'
                      : 'border-[#1E2D47] bg-[#0D1729] text-[#94A3B8]'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 pt-1">
            {[
              { key: 'showPrice' as const, label: 'Show Product Price' },
              {
                key: 'showDescription' as const,
                label: 'Show Short Description',
              },
              { key: 'showSku' as const, label: 'Show Public SKU Code' },
            ].map((toggle) => (
              <label
                key={toggle.key}
                className="flex cursor-pointer items-center justify-between rounded-xl border border-[#1E2D47] bg-[#0D1729] px-4 py-3 text-xs font-semibold text-white"
              >
                <span>{toggle.label}</span>
                <input
                  type="checkbox"
                  checked={draft[toggle.key]}
                  onChange={(e) =>
                    setDraft({ ...draft, [toggle.key]: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#1261FF]"
                />
              </label>
            ))}
          </div>
        </section>

        {/* Live Tile Preview */}
        <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 space-y-4 lg:col-span-5">
          <p className="text-xs font-bold uppercase tracking-wider text-[#00C6E8]">
            Live Sample {mode === 'grid' ? 'Grid' : 'List'} Tile Preview
          </p>
          <div
            className={`rounded-2xl border bg-[#0D1729] p-4 ${
              draft.cardStyle === 'bordered'
                ? 'border-[#00C6E8]/60'
                : draft.cardStyle === 'elevated'
                  ? 'border-[#1E2D47] shadow-xl'
                  : 'border-[#1E2D47]'
            } ${mode === 'list' ? 'flex items-center gap-4' : 'space-y-3'}`}
          >
            <div
              className={`flex items-center justify-center rounded-xl bg-gradient-to-br from-[#1261FF]/25 to-[#00C6E8]/15 text-xs font-bold text-[#00C6E8] ${
                mode === 'list'
                  ? 'h-20 w-24 shrink-0'
                  : draft.imageRatio === 'portrait'
                    ? 'h-44 w-full'
                    : draft.imageRatio === 'landscape'
                      ? 'h-28 w-full'
                      : 'h-36 w-full'
              }`}
            >
              Product Photo ({draft.imageRatio})
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <p className="truncate text-sm font-bold text-white">
                Heavy-Duty Virgin Plastic Bucket (20L)
              </p>
              {draft.showSku && (
                <p className="text-[11px] font-mono text-[#64748B]">
                  SKU: KIVO-BKT-20L
                </p>
              )}
              {draft.showDescription && (
                <p className="line-clamp-2 text-xs text-[#94A3B8]">
                  Food-grade virgin polymer wholesale lot with reinforced metal handle.
                </p>
              )}
              {draft.showPrice && (
                <p className="pt-1 text-sm font-bold text-[#00C6E8]">
                  ₹145 <span className="text-[11px] text-[#94A3B8]">/ pc</span>
                </p>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

interface CatalogueTileSettingsPanelProps {
  catalogueDisplay: StoreCatalogueDisplayConfig;
  onChangeCatalogueDisplay: (next: StoreCatalogueDisplayConfig) => void;
  onNotify: (msg: string) => void;
}

export function CatalogueTileSettingsPanel({
  catalogueDisplay,
  onChangeCatalogueDisplay,
  onNotify,
}: CatalogueTileSettingsPanelProps) {
  const [draft, setDraft] =
    useState<StoreCatalogueDisplayConfig>(catalogueDisplay);

  const handleSave = () => {
    onChangeCatalogueDisplay(draft);
    onNotify('Saved Catalogue Grid Tile settings to Store Management.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1261FF]/20 text-[#00C6E8]">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              Catalogue Grid Tile
            </h2>
            <p className="mt-0.5 text-xs text-[#94A3B8]">
              Customize how published catalogues appear on your storefront homepage and catalogues directory.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleSave}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#1261FF] px-4 text-xs font-semibold text-white hover:bg-[#1D6BFF]"
        >
          <Check className="h-4 w-4" />
          <span>Apply to Storefront</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 space-y-4 lg:col-span-7">
          <div>
            <label className="mb-2 block text-xs font-semibold text-[#94A3B8]">
              Layout Mode
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(['grid', 'list'] as const).map((layout) => (
                <button
                  key={layout}
                  type="button"
                  onClick={() => setDraft({ ...draft, layout })}
                  className={`rounded-xl border py-2.5 text-xs font-semibold capitalize ${
                    draft.layout === layout
                      ? 'border-[#00C6E8] bg-[#1261FF]/20 text-white'
                      : 'border-[#1E2D47] bg-[#0D1729] text-[#94A3B8]'
                  }`}
                >
                  {layout} View
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-[#94A3B8]">
              Grid Columns
            </label>
            <div className="grid grid-cols-3 gap-2">
              {([2, 3, 4] as const).map((cols) => (
                <button
                  key={cols}
                  type="button"
                  onClick={() => setDraft({ ...draft, columns: cols })}
                  className={`rounded-xl border py-2.5 text-xs font-semibold ${
                    draft.columns === cols
                      ? 'border-[#00C6E8] bg-[#1261FF]/20 text-white'
                      : 'border-[#1E2D47] bg-[#0D1729] text-[#94A3B8]'
                  }`}
                >
                  {cols} Columns
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-[#94A3B8]">
              Catalogue Tile Card Style
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'overlay', label: 'Overlay' },
                  { id: 'clean-card', label: 'Clean Card' },
                  { id: 'compact-row', label: 'Compact Row' },
                ] as const
              ).map((cs) => (
                <button
                  key={cs.id}
                  type="button"
                  onClick={() => setDraft({ ...draft, cardStyle: cs.id })}
                  className={`rounded-xl border py-2.5 text-xs font-semibold ${
                    draft.cardStyle === cs.id
                      ? 'border-[#00C6E8] bg-[#1261FF]/20 text-white'
                      : 'border-[#1E2D47] bg-[#0D1729] text-[#94A3B8]'
                  }`}
                >
                  {cs.label}
                </button>
              ))}
            </div>
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#1E2D47] bg-[#0D1729] px-4 py-3 text-xs font-semibold text-white">
            <span>Show Product Count Badge on Catalogue Tile</span>
            <input
              type="checkbox"
              checked={draft.showProductCount}
              onChange={(e) =>
                setDraft({ ...draft, showProductCount: e.target.checked })
              }
              className="h-4 w-4 accent-[#1261FF]"
            />
          </label>
        </section>

        <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 space-y-3 lg:col-span-5">
          <p className="text-xs font-bold uppercase tracking-wider text-[#00C6E8]">
            Live Catalogue Tile Preview
          </p>
          <div className="rounded-2xl border border-[#1E2D47] bg-[#0D1729] p-4 space-y-2.5">
            <div className="flex h-32 items-center justify-center rounded-xl bg-gradient-to-br from-[#1261FF]/25 to-[#00C6E8]/15 text-xs font-bold text-[#00C6E8]">
              Catalogue Cover ({draft.cardStyle})
            </div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-bold text-white">
                Kitchen & Household Plastics
              </p>
              {draft.showProductCount && (
                <span className="rounded-lg bg-[#1261FF]/20 px-2.5 py-0.5 text-[11px] font-semibold text-[#00C6E8]">
                  24 items
                </span>
              )}
            </div>
            <p className="text-xs text-[#94A3B8]">
              Layout: {draft.layout} · {draft.columns} columns on desktop
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}

interface CustomFieldsSettingsPanelProps {
  customFields: CustomFieldDefinition[];
  onChangeCustomFields: (next: CustomFieldDefinition[]) => void;
  onNotify: (msg: string) => void;
}

const FIELD_TYPES: CustomFieldInputType[] = [
  'Text',
  'Number',
  'Dropdown',
  'Date',
  'Checkbox',
];

export function CustomFieldsSettingsPanel({
  customFields,
  onChangeCustomFields,
  onNotify,
}: CustomFieldsSettingsPanelProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [type, setType] = useState<CustomFieldInputType>('Text');
  const [required, setRequired] = useState(false);
  const [placeholder, setPlaceholder] = useState('');

  const startEdit = (field: CustomFieldDefinition) => {
    setEditingId(field.id);
    setName(field.name);
    setType(field.type);
    setRequired(field.required);
    setPlaceholder(field.placeholder || '');
  };

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setType('Text');
    setRequired(false);
    setPlaceholder('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    if (editingId) {
      onChangeCustomFields(
        customFields.map((f) =>
          f.id === editingId
            ? {
                ...f,
                name: trimmed,
                type,
                required,
                placeholder: placeholder.trim(),
              }
            : f
        )
      );
      onNotify(`Updated custom field "${trimmed}".`);
    } else {
      onChangeCustomFields([
        ...customFields,
        {
          id: `cf-${Date.now()}`,
          name: trimmed,
          type,
          required,
          placeholder: placeholder.trim(),
        },
      ]);
      onNotify(`Created custom field "${trimmed}".`);
    }
    resetForm();
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6">
        <h2 className="font-display text-lg font-bold text-white">
          Custom Fields
        </h2>
        <p className="mt-0.5 text-xs text-[#94A3B8]">
          Define custom buyer, order, and product metadata attributes for your merchant workflow.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 space-y-4 lg:col-span-5"
        >
          <h3 className="font-display text-sm font-bold text-white">
            {editingId ? 'Edit Custom Field' : 'Create Custom Field'}
          </h3>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
              Field Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Delivery Window"
              className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
              Field Type
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as CustomFieldInputType)}
              className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
            >
              {FIELD_TYPES.map((ft) => (
                <option key={ft} value={ft}>
                  {ft}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
              Placeholder / Options Hint
            </label>
            <input
              type="text"
              value={placeholder}
              onChange={(e) => setPlaceholder(e.target.value)}
              placeholder="Optional guidance text"
              className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
            />
          </div>
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-xs font-semibold text-white">
            <span>Required Field</span>
            <input
              type="checkbox"
              checked={required}
              onChange={(e) => setRequired(e.target.checked)}
              className="h-4 w-4 accent-[#1261FF]"
            />
          </label>
          <div className="flex gap-2">
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex min-h-[38px] items-center rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 text-xs font-semibold text-[#94A3B8]"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#1261FF] px-4 text-xs font-semibold text-white hover:bg-[#1D6BFF]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{editingId ? 'Save Changes' : 'Add Custom Field'}</span>
            </button>
          </div>
        </form>

        <section className="space-y-3 lg:col-span-7">
          {customFields.map((field) => (
            <div
              key={field.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-[#1E2D47] bg-[#101C32] p-4"
            >
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-bold text-white">{field.name}</p>
                  <span className="rounded-md border border-[#1E2D47] bg-[#0D1729] px-2 py-0.5 text-[11px] font-semibold text-[#00C6E8]">
                    {field.type}
                  </span>
                  {field.required && (
                    <span className="rounded-md bg-rose-500/15 px-2 py-0.5 text-[11px] font-semibold text-rose-300">
                      Required
                    </span>
                  )}
                </div>
                {field.placeholder && (
                  <p className="mt-1 text-xs text-[#94A3B8]">
                    {field.placeholder}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => startEdit(field)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#1E2D47] bg-[#0D1729] text-[#00C6E8]"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onChangeCustomFields(
                      customFields.filter((f) => f.id !== field.id)
                    );
                    onNotify(`Deleted custom field "${field.name}".`);
                  }}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#1E2D47] bg-[#0D1729] text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}

interface ProductOptionsSettingsPanelProps {
  presets: ProductOptionPreset[];
  products: Product[];
  onChangePresets: (next: ProductOptionPreset[]) => void;
  onOpenProductsWorkspace: () => void;
  onNotify: (msg: string) => void;
}

export function ProductOptionsSettingsPanel({
  presets,
  products,
  onChangePresets,
  onOpenProductsWorkspace,
  onNotify,
}: ProductOptionsSettingsPanelProps) {
  const [name, setName] = useState('');
  const [category, setCategory] =
    useState<ProductOptionPreset['category']>('Custom');
  const [valuesCsv, setValuesCsv] = useState('');

  const productsWithVariantsCount = products.filter(
    (p) => p.variants && p.variants.length > 0
  ).length;

  const handleAddPreset = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const values = valuesCsv
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean);
    if (!trimmedName || values.length === 0) return;
    onChangePresets([
      ...presets,
      {
        id: `opt-${Date.now()}`,
        name: trimmedName,
        category,
        values,
      },
    ]);
    setName('');
    setValuesCsv('');
    onNotify(`Added option preset "${trimmedName}".`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1261FF]/20 text-[#00C6E8]">
            <Sliders className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              Product Options
            </h2>
            <p className="mt-0.5 text-xs text-[#94A3B8]">
              Reusable Size, Colour, Material, Capacity & Weight option presets integrated with Phase 3 Product Variants ({productsWithVariantsCount} products using variants).
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenProductsWorkspace}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#00C6E8]/45 bg-[#0D1729] px-3.5 text-xs font-semibold text-[#00C6E8] hover:bg-[#1261FF]/15"
        >
          <span>Manage Variants in Products</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      <form
        onSubmit={handleAddPreset}
        className="grid grid-cols-1 gap-3 rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:grid-cols-12"
      >
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Preset Name (e.g. Box Pack Sizes)"
          className="rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2 text-xs text-white sm:col-span-4 focus:border-[#00C6E8] focus:outline-none"
        />
        <select
          value={category}
          onChange={(e) =>
            setCategory(e.target.value as ProductOptionPreset['category'])
          }
          className="rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 py-2 text-xs text-white sm:col-span-3 focus:border-[#00C6E8] focus:outline-none"
        >
          {(['Size', 'Colour', 'Material', 'Capacity', 'Weight', 'Custom'] as const).map(
            (cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            )
          )}
        </select>
        <input
          type="text"
          required
          value={valuesCsv}
          onChange={(e) => setValuesCsv(e.target.value)}
          placeholder="Comma values: 10 pcs, 25 pcs, 50 pcs"
          className="rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2 text-xs text-white sm:col-span-3 focus:border-[#00C6E8] focus:outline-none"
        />
        <button
          type="submit"
          className="inline-flex min-h-[36px] items-center justify-center gap-1 rounded-xl bg-[#1261FF] px-3 text-xs font-semibold text-white sm:col-span-2 hover:bg-[#1D6BFF]"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add</span>
        </button>
      </form>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {presets.map((preset) => (
          <div
            key={preset.id}
            className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Tag className="h-4 w-4 text-[#00C6E8]" />
                <h3 className="text-sm font-bold text-white">{preset.name}</h3>
                <span className="rounded-md bg-[#0D1729] px-2 py-0.5 text-[11px] text-[#94A3B8]">
                  {preset.category}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  onChangePresets(presets.filter((p) => p.id !== preset.id));
                  onNotify(`Removed preset "${preset.name}".`);
                }}
                className="text-[#94A3B8] hover:text-rose-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {preset.values.map((val) => (
                <span
                  key={val}
                  className="rounded-lg border border-[#1E2D47] bg-[#0D1729] px-2.5 py-1 text-xs text-white"
                >
                  {val}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

interface ProductTypeSettingsPanelProps {
  productTypes: ProductTypeDefinition[];
  onChangeProductTypes: (next: ProductTypeDefinition[]) => void;
  onNotify: (msg: string) => void;
}

export function ProductTypeSettingsPanel({
  productTypes,
  onChangeProductTypes,
  onNotify,
}: ProductTypeSettingsPanelProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onChangeProductTypes([
      ...productTypes,
      {
        id: `pt-${Date.now()}`,
        name: name.trim(),
        description: description.trim() || 'Custom wholesale classification',
        isActive: true,
      },
    ]);
    onNotify(`Added product type "${name.trim()}".`);
    setName('');
    setDescription('');
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6 flex items-start gap-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1261FF]/20 text-[#00C6E8]">
          <Layers className="h-5 w-5" />
        </div>
        <div>
          <h2 className="font-display text-lg font-bold text-white">
            Product Type Settings
          </h2>
          <p className="mt-0.5 text-xs text-[#94A3B8]">
            Manage active wholesale product classifications used across your cataloguing workflow.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleAdd}
        className="grid grid-cols-1 gap-3 rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:grid-cols-12"
      >
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Product Type Name"
          className="rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2 text-xs text-white sm:col-span-4 focus:border-[#00C6E8] focus:outline-none"
        />
        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Short description..."
          className="rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2 text-xs text-white sm:col-span-6 focus:border-[#00C6E8] focus:outline-none"
        />
        <button
          type="submit"
          className="inline-flex min-h-[36px] items-center justify-center gap-1 rounded-xl bg-[#1261FF] px-3 text-xs font-semibold text-white sm:col-span-2 hover:bg-[#1D6BFF]"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add Type</span>
        </button>
      </form>

      <div className="space-y-3">
        {productTypes.map((pt) => (
          <div
            key={pt.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#1E2D47] bg-[#101C32] p-4"
          >
            <div>
              <p className="text-sm font-bold text-white">{pt.name}</p>
              <p className="text-xs text-[#94A3B8]">{pt.description}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onChangeProductTypes(
                    productTypes.map((item) =>
                      item.id === pt.id
                        ? { ...item, isActive: !item.isActive }
                        : item
                    )
                  );
                }}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                  pt.isActive
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : 'bg-[#0D1729] text-[#94A3B8]'
                }`}
              >
                {pt.isActive ? 'Active' : 'Inactive'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onChangeProductTypes(
                    productTypes.filter((item) => item.id !== pt.id)
                  );
                  onNotify(`Deleted product type "${pt.name}".`);
                }}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#1E2D47] bg-[#0D1729] text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

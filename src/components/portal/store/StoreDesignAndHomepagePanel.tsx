import {
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Palette,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import type { Catalogue, Product } from '../../../types/portal';
import type {
  StoreBorderRadius,
  StoreBuilderConfig,
  StoreButtonStyle,
  StoreFontFamily,
  StoreHeaderStyle,
  StoreHomepageSection,
  StoreProductCardStyle,
  StoreTheme,
} from '../../../types/storeBuilder';
import {
  readStoreImageFileAsDataUrl,
  STORE_THEME_PRESETS,
} from '../../../utils/storeBuilderStorage';
import { PublicStorefrontView } from './PublicStorefrontView';

interface StoreDesignPanelProps {
  config: StoreBuilderConfig;
  catalogues: Catalogue[];
  products: Product[];
  isPublished: boolean;
  onUpdateTheme: (nextTheme: StoreTheme) => void;
  onOpenFullscreenPreview: () => void;
}

const FONT_OPTIONS: StoreFontFamily[] = [
  'Plus Jakarta Sans',
  'Inter',
  'Space Grotesk',
  'Georgia Serif',
  'Playfair Display',
];

const BUTTON_STYLES: Array<{ id: StoreButtonStyle; label: string }> = [
  { id: 'solid', label: 'Solid Fill' },
  { id: 'gradient', label: 'Gradient' },
  { id: 'outline', label: 'Outline' },
  { id: 'soft', label: 'Soft Tint' },
];

const RADIUS_OPTIONS: Array<{ id: StoreBorderRadius; label: string }> = [
  { id: 'sharp', label: 'Sharp' },
  { id: 'rounded', label: 'Rounded' },
  { id: 'soft', label: 'Soft Card' },
  { id: 'pill', label: 'Pill' },
];

const HEADER_OPTIONS: Array<{ id: StoreHeaderStyle; label: string }> = [
  { id: 'classic', label: 'Classic Left Brand' },
  { id: 'centered', label: 'Centered Logo' },
  { id: 'search-focused', label: 'Search Focused' },
];

const CARD_STYLE_OPTIONS: Array<{ id: StoreProductCardStyle; label: string }> = [
  { id: 'minimal', label: 'Minimal' },
  { id: 'detailed', label: 'Detailed' },
  { id: 'bordered', label: 'Bordered' },
  { id: 'elevated', label: 'Elevated' },
];

export function StoreDesignPanel({
  config,
  catalogues,
  products,
  isPublished,
  onUpdateTheme,
  onOpenFullscreenPreview,
}: StoreDesignPanelProps) {
  const { theme } = config;

  const updateThemeField = <K extends keyof StoreTheme>(
    key: K,
    val: StoreTheme[K]
  ) => {
    onUpdateTheme({ ...theme, [key]: val });
  };

  return (
    <div className="space-y-6">
      {/* 5 Demo Theme Presets */}
      <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold text-white">
              Choose Storefront Theme
            </h2>
            <p className="mt-0.5 text-xs text-[#94A3B8]">
              Select from 5 distinct storefront layouts, then customize colors, fonts, and cards below.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenFullscreenPreview}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 text-xs font-semibold text-white hover:border-[#00C6E8]/55 hover:text-[#00C6E8]"
          >
            <Eye className="h-3.5 w-3.5 text-[#00C6E8]" />
            <span>Open Fullscreen Preview</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-5">
          {STORE_THEME_PRESETS.map((preset) => {
            const isSelected = theme.themeId === preset.id;
            const [bgHex, primaryHex, secHex] = preset.previewSwatches;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onUpdateTheme({ ...preset.theme })}
                className={`group flex flex-col justify-between rounded-2xl border p-3.5 text-left transition-all ${
                  isSelected
                    ? 'border-[#00C6E8] bg-[#0D1729] ring-1 ring-[#00C6E8]/50'
                    : 'border-[#1E2D47] bg-[#0D1729]/75 hover:border-[#00C6E8]/45'
                }`}
              >
                <div>
                  {/* Miniature Theme Layout Thumbnail */}
                  <div
                    style={{ backgroundColor: bgHex }}
                    className="mb-3 h-24 w-full overflow-hidden rounded-xl border border-slate-700/40 p-2 flex flex-col justify-between"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        style={{ backgroundColor: primaryHex }}
                        className="h-2.5 w-10 rounded-sm"
                      />
                      <span
                        style={{ backgroundColor: secHex }}
                        className="h-2 w-6 rounded-full"
                      />
                    </div>
                    <div
                      style={{
                        backgroundImage: `linear-gradient(135deg, ${primaryHex}, ${secHex})`,
                      }}
                      className="h-8 w-full rounded-md opacity-90"
                    />
                    <div className="grid grid-cols-3 gap-1">
                      <span className="h-4 rounded-sm bg-slate-400/25" />
                      <span className="h-4 rounded-sm bg-slate-400/25" />
                      <span className="h-4 rounded-sm bg-slate-400/25" />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-xs font-bold text-white">
                      {preset.name}
                    </span>
                    {isSelected && (
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#00C6E8] text-[#050B18]">
                        <Check className="h-3 w-3" />
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#94A3B8]">
                    {preset.tagline}
                  </p>
                </div>

                <span className="mt-2.5 inline-block text-[10px] font-bold uppercase tracking-wider text-[#00C6E8]">
                  {preset.badge}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Customization Panel + Live Preview Split */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 space-y-5 xl:col-span-5">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-display text-sm sm:text-base font-bold text-white">
              <Palette className="h-4 w-4 text-[#00C6E8]" />
              <span>Visual Token Customizer</span>
            </h3>
            <button
              type="button"
              onClick={() => {
                const preset =
                  STORE_THEME_PRESETS.find((p) => p.id === theme.themeId) ??
                  STORE_THEME_PRESETS[0];
                onUpdateTheme({ ...preset.theme });
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#94A3B8] hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Theme</span>
            </button>
          </div>

          {/* 4 Colour Controls */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {(
              [
                ['primaryColor', 'Primary Colour'],
                ['secondaryColor', 'Secondary Colour'],
                ['backgroundColor', 'Background Colour'],
                ['textColor', 'Text Colour'],
              ] as const
            ).map(([key, label]) => (
              <div
                key={key}
                className="rounded-xl border border-[#1E2D47] bg-[#0D1729] p-3"
              >
                <label className="block text-[11px] font-semibold text-[#CBD5E1]">
                  {label}
                </label>
                <div className="mt-2 flex items-center gap-2">
                  <input
                    type="color"
                    aria-label={label}
                    value={theme[key]}
                    onChange={(e) => updateThemeField(key, e.target.value)}
                    className="h-8 w-10 cursor-pointer rounded border border-[#1E2D47] bg-transparent p-0"
                  />
                  <input
                    type="text"
                    value={theme[key]}
                    onChange={(e) => updateThemeField(key, e.target.value)}
                    className="h-8 min-w-0 flex-1 rounded-lg border border-[#1E2D47] bg-[#050B18] px-2 font-mono text-xs text-white focus:border-[#00C6E8] focus:outline-none"
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Font Family */}
          <div>
            <label className="block text-xs font-semibold text-[#CBD5E1]">
              Font Family
            </label>
            <select
              value={theme.fontFamily}
              onChange={(e) =>
                updateThemeField(
                  'fontFamily',
                  e.target.value as StoreFontFamily
                )
              }
              className="mt-1.5 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs sm:text-sm text-white focus:border-[#00C6E8] focus:outline-none"
            >
              {FONT_OPTIONS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>

          {/* Button Style */}
          <div>
            <p className="text-xs font-semibold text-[#CBD5E1]">Button Style</p>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              {BUTTON_STYLES.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateThemeField('buttonStyle', opt.id)}
                  className={`min-h-[36px] rounded-xl border px-3 text-xs font-semibold ${
                    theme.buttonStyle === opt.id
                      ? 'border-[#00C6E8] bg-[#1261FF]/20 text-[#00C6E8]'
                      : 'border-[#1E2D47] bg-[#0D1729] text-[#CBD5E1]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Border Radius */}
          <div>
            <p className="text-xs font-semibold text-[#CBD5E1]">
              Border Radius
            </p>
            <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {RADIUS_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateThemeField('borderRadius', opt.id)}
                  className={`min-h-[34px] rounded-xl border px-2 text-xs font-semibold ${
                    theme.borderRadius === opt.id
                      ? 'border-[#00C6E8] bg-[#1261FF]/20 text-[#00C6E8]'
                      : 'border-[#1E2D47] bg-[#0D1729] text-[#CBD5E1]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Header Style */}
          <div>
            <p className="text-xs font-semibold text-[#CBD5E1]">Header Style</p>
            <div className="mt-1.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
              {HEADER_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateThemeField('headerStyle', opt.id)}
                  className={`min-h-[36px] rounded-xl border px-2.5 text-xs font-semibold ${
                    theme.headerStyle === opt.id
                      ? 'border-[#00C6E8] bg-[#1261FF]/20 text-[#00C6E8]'
                      : 'border-[#1E2D47] bg-[#0D1729] text-[#CBD5E1]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Product Card Style */}
          <div>
            <p className="text-xs font-semibold text-[#CBD5E1]">
              Product Card Style
            </p>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              {CARD_STYLE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateThemeField('productCardStyle', opt.id)}
                  className={`min-h-[36px] rounded-xl border px-3 text-xs font-semibold ${
                    theme.productCardStyle === opt.id
                      ? 'border-[#00C6E8] bg-[#1261FF]/20 text-[#00C6E8]'
                      : 'border-[#1E2D47] bg-[#0D1729] text-[#CBD5E1]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Live Storefront Preview Pane */}
        <section className="rounded-2xl border border-[#1E2D47] bg-[#0D1729] p-4 xl:col-span-7 flex flex-col">
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#00C6E8]">
              Live Theme Preview
            </span>
            <span className="text-xs text-[#94A3B8]">
              Updates immediately as you customize
            </span>
          </div>
          <div className="h-[620px] overflow-y-auto rounded-xl border border-[#1E2D47]">
            <PublicStorefrontView
              config={config}
              catalogues={catalogues}
              products={products}
              isPublished={isPublished}
            />
          </div>
        </section>
      </div>
    </div>
  );
}

interface StoreHomepageBuilderPanelProps {
  config: StoreBuilderConfig;
  catalogues: Catalogue[];
  products: Product[];
  isPublished: boolean;
  onChangeSections: (nextSections: StoreHomepageSection[]) => void;
}

export function StoreHomepageBuilderPanel({
  config,
  catalogues,
  products,
  isPublished,
  onChangeSections,
}: StoreHomepageBuilderPanelProps) {
  const { homepageSections } = config;
  const [selectedId, setSelectedId] = useState<string>(
    homepageSections[2]?.id || homepageSections[0]?.id || ''
  );
  const [uploadError, setUploadError] = useState<string | null>(null);
  const sectionFileRef = useRef<HTMLInputElement | null>(null);

  const selectedSection =
    homepageSections.find((s) => s.id === selectedId) ?? homepageSections[0];

  const updateSection = (
    sectionId: string,
    patch: Partial<StoreHomepageSection>
  ) => {
    onChangeSections(
      homepageSections.map((sec) =>
        sec.id === sectionId ? { ...sec, ...patch } : sec
      )
    );
  };

  const moveSection = (index: number, direction: -1 | 1) => {
    const nextIdx = index + direction;
    if (nextIdx < 0 || nextIdx >= homepageSections.length) return;
    const copy = [...homepageSections];
    const [removed] = copy.splice(index, 1);
    copy.splice(nextIdx, 0, removed);
    onChangeSections(copy);
  };

  const handleAddOptionalSection = () => {
    const created: StoreHomepageSection = {
      id: `sec-custom-${Date.now()}`,
      type: 'custom-highlight',
      label: 'Custom Highlight Banner',
      enabled: true,
      isRequired: false,
      heading: 'Seasonal Wholesale Offer',
      subheading: 'Special rates for multi-carton orders',
      description:
        'Highlight limited-stock assortments or festival dispatch deadlines here.',
      badgeText: 'CUSTOM SECTION',
      ctaLabel: 'Explore Products',
      ctaTarget: 'catalogues',
    };
    const footerIndex = homepageSections.findIndex((s) => s.type === 'footer');
    const copy = [...homepageSections];
    if (footerIndex >= 0) {
      copy.splice(footerIndex, 0, created);
    } else {
      copy.push(created);
    }
    onChangeSections(copy);
    setSelectedId(created.id);
  };

  const handleRemoveSection = (sectionId: string) => {
    const filtered = homepageSections.filter((s) => s.id !== sectionId);
    onChangeSections(filtered);
    if (selectedId === sectionId) {
      setSelectedId(filtered[0]?.id || '');
    }
  };

  const handleImageFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !selectedSection) return;
    setUploadError(null);
    try {
      const dataUrl = await readStoreImageFileAsDataUrl(file);
      updateSection(selectedSection.id, { imageUrl: dataUrl });
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Unable to load image.'
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: Sections Stack + Editor */}
        <div className="space-y-5 xl:col-span-5">
          <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-white">
                  Homepage Sections
                </h2>
                <p className="text-xs text-[#94A3B8]">
                  Toggle visibility, reorder sections, or click any row to edit content.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddOptionalSection}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-[#00C6E8]/45 bg-[#1261FF]/15 px-3 text-xs font-semibold text-[#00C6E8] hover:bg-[#1261FF]/25"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Section</span>
              </button>
            </div>

            <div className="max-h-[340px] space-y-2 overflow-y-auto pr-1">
              {homepageSections.map((sec, idx) => {
                const isSelected = selectedSection?.id === sec.id;
                return (
                  <div
                    key={sec.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 transition-colors ${
                      isSelected
                        ? 'border-[#00C6E8] bg-[#0D1729]'
                        : 'border-[#1E2D47] bg-[#0D1729]/65 hover:border-[#00C6E8]/40'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedId(sec.id)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="text-xs font-bold text-white truncate">
                        {sec.label}
                      </p>
                      <p className="text-[11px] text-[#94A3B8] truncate">
                        {sec.heading}
                      </p>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveSection(idx, -1)}
                        disabled={idx === 0}
                        aria-label={`Move ${sec.label} up`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#1E2D47] bg-[#050B18] text-[#94A3B8] hover:text-white disabled:opacity-35"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveSection(idx, 1)}
                        disabled={idx === homepageSections.length - 1}
                        aria-label={`Move ${sec.label} down`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#1E2D47] bg-[#050B18] text-[#94A3B8] hover:text-white disabled:opacity-35"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateSection(sec.id, { enabled: !sec.enabled })
                        }
                        aria-label={`${sec.enabled ? 'Disable' : 'Enable'} ${sec.label}`}
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border ${
                          sec.enabled
                            ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-300'
                            : 'border-[#1E2D47] bg-[#050B18] text-[#64748B]'
                        }`}
                      >
                        {sec.enabled ? (
                          <Eye className="h-3.5 w-3.5" />
                        ) : (
                          <EyeOff className="h-3.5 w-3.5" />
                        )}
                      </button>
                      {!sec.isRequired && sec.type === 'custom-highlight' && (
                        <button
                          type="button"
                          onClick={() => handleRemoveSection(sec.id)}
                          aria-label={`Remove ${sec.label}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-rose-500/35 bg-rose-950/35 text-rose-300 hover:bg-rose-950/60"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Section Content Editor */}
          {selectedSection && (
            <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm sm:text-base font-bold text-white">
                  Edit: {selectedSection.label}
                </h3>
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#CBD5E1]">
                  <input
                    type="checkbox"
                    checked={selectedSection.enabled}
                    onChange={(e) =>
                      updateSection(selectedSection.id, {
                        enabled: e.target.checked,
                      })
                    }
                    className="h-4 w-4 accent-[#00C6E8]"
                  />
                  <span>Visible</span>
                </label>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1]">
                  Section Heading
                </label>
                <input
                  type="text"
                  value={selectedSection.heading}
                  onChange={(e) =>
                    updateSection(selectedSection.id, {
                      heading: e.target.value,
                    })
                  }
                  className="mt-1.5 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs sm:text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1]">
                  Subheading
                </label>
                <input
                  type="text"
                  value={selectedSection.subheading}
                  onChange={(e) =>
                    updateSection(selectedSection.id, {
                      subheading: e.target.value,
                    })
                  }
                  className="mt-1.5 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs sm:text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1]">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={selectedSection.description}
                  onChange={(e) =>
                    updateSection(selectedSection.id, {
                      description: e.target.value,
                    })
                  }
                  className="mt-1.5 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] p-3 text-xs sm:text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#CBD5E1]">
                    Badge Text
                  </label>
                  <input
                    type="text"
                    value={selectedSection.badgeText ?? ''}
                    onChange={(e) =>
                      updateSection(selectedSection.id, {
                        badgeText: e.target.value,
                      })
                    }
                    placeholder="Optional badge"
                    className="mt-1.5 h-9 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs text-white focus:border-[#00C6E8] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#CBD5E1]">
                    Button / CTA Label
                  </label>
                  <input
                    type="text"
                    value={selectedSection.ctaLabel ?? ''}
                    onChange={(e) =>
                      updateSection(selectedSection.id, {
                        ctaLabel: e.target.value,
                      })
                    }
                    placeholder="e.g., Browse Catalogues"
                    className="mt-1.5 h-9 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs text-white focus:border-[#00C6E8] focus:outline-none"
                  />
                </div>
              </div>

              {(selectedSection.type === 'hero-banner' ||
                selectedSection.type === 'promo-banner' ||
                selectedSection.type === 'custom-highlight') && (
                <div className="rounded-xl border border-[#1E2D47] bg-[#0D1729] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-white">
                      <ImageIcon className="h-3.5 w-3.5 text-[#00C6E8]" />
                      <span>Section Banner Image</span>
                    </span>
                    {selectedSection.imageUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          updateSection(selectedSection.id, { imageUrl: '' })
                        }
                        className="text-xs text-rose-300 hover:text-rose-200"
                      >
                        Clear Image
                      </button>
                    )}
                  </div>
                  <input
                    ref={sectionFileRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleImageFile}
                    className="hidden"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => sectionFileRef.current?.click()}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#00C6E8]/45 bg-[#1261FF]/15 px-3 text-xs font-semibold text-[#00C6E8]"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <span>Upload Image</span>
                    </button>
                    <input
                      type="url"
                      value={
                        selectedSection.imageUrl?.startsWith('data:')
                          ? ''
                          : selectedSection.imageUrl ?? ''
                      }
                      onChange={(e) =>
                        updateSection(selectedSection.id, {
                          imageUrl: e.target.value,
                        })
                      }
                      placeholder="Or paste image URL..."
                      className="h-8 min-w-0 flex-1 rounded-lg border border-[#1E2D47] bg-[#050B18] px-2.5 text-xs text-white"
                    />
                  </div>
                  {uploadError && (
                    <p className="text-xs text-rose-400">{uploadError}</p>
                  )}
                </div>
              )}

              {selectedSection.type === 'why-choose-us' && (
                <div>
                  <label className="block text-xs font-semibold text-[#CBD5E1]">
                    Trust Highlights (one per line)
                  </label>
                  <textarea
                    rows={4}
                    value={(selectedSection.highlights ?? []).join('\n')}
                    onChange={(e) =>
                      updateSection(selectedSection.id, {
                        highlights: e.target.value
                          .split('\n')
                          .map((line) => line.trim())
                          .filter(Boolean),
                      })
                    }
                    className="mt-1.5 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] p-3 text-xs text-white focus:border-[#00C6E8] focus:outline-none"
                  />
                </div>
              )}
            </section>
          )}
        </div>

        {/* Right: Live Homepage Preview */}
        <section className="rounded-2xl border border-[#1E2D47] bg-[#0D1729] p-4 xl:col-span-7 flex flex-col">
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#00C6E8]">
              Live Homepage Builder Preview
            </span>
            <span className="text-xs text-[#94A3B8]">
              Reflects enabled sections and custom section order
            </span>
          </div>
          <div className="h-[680px] overflow-y-auto rounded-xl border border-[#1E2D47]">
            <PublicStorefrontView
              config={config}
              catalogues={catalogues}
              products={products}
              isPublished={isPublished}
            />
          </div>
        </section>
      </div>
    </div>
  );
}

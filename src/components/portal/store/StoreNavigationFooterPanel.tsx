import {
  ArrowDown,
  ArrowUp,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Mail,
  MapPin,
  Phone,
  Plus,
  RotateCcw,
  Store,
  Trash2,
  Upload,
} from 'lucide-react';
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import type { Catalogue } from '../../../types/portal';
import type {
  StoreFooter,
  StoreMenuLinkType,
  StoreNavigationItem,
  StorePage,
} from '../../../types/storeBuilder';
import {
  createDefaultNavigationMenu,
  isValidExternalMenuUrl,
  readStoreImageFileAsDataUrl,
} from '../../../utils/storeBuilderStorage';

interface StoreMenuBuilderPanelProps {
  menu: StoreNavigationItem[];
  catalogues: Catalogue[];
  pages: StorePage[];
  onChangeMenu: (next: StoreNavigationItem[]) => void;
}

export function StoreMenuBuilderPanel({
  menu,
  catalogues,
  pages,
  onChangeMenu,
}: StoreMenuBuilderPanelProps) {
  const publishedCatalogues = catalogues.filter(
    (c) => c.visibility === 'published'
  );
  const publishedPages = pages.filter((p) => p.isPublished);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [label, setLabel] = useState('');
  const [linkType, setLinkType] = useState<StoreMenuLinkType>('internal');
  const [target, setTarget] = useState('home');
  const [openInNewTab, setOpenInNewTab] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setLabel('');
    setLinkType('internal');
    setTarget('home');
    setOpenInNewTab(true);
    setError(null);
  };

  const startEdit = (item: StoreNavigationItem) => {
    setEditingId(item.id);
    setLabel(item.label);
    setLinkType(item.linkType);
    setTarget(item.target);
    setOpenInNewTab(item.openInNewTab !== false);
    setError(null);
  };

  const handleLinkTypeChange = (nextType: StoreMenuLinkType) => {
    setLinkType(nextType);
    setError(null);
    if (nextType === 'internal') {
      setTarget('home');
    } else if (nextType === 'page') {
      setTarget(publishedPages[0]?.slug || pages[0]?.slug || 'about-us');
    } else if (nextType === 'catalogue') {
      setTarget(publishedCatalogues[0]?.id || '');
    } else {
      setTarget('https://');
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmedLabel = label.trim();
    const trimmedTarget = target.trim();

    if (!trimmedLabel) {
      setError('Menu label is required.');
      return;
    }
    if (linkType === 'external' && !isValidExternalMenuUrl(trimmedTarget)) {
      setError('Enter a valid external URL starting with https:// or http://.');
      return;
    }
    if (linkType === 'catalogue' && !trimmedTarget) {
      setError('Select a published catalogue target.');
      return;
    }
    if (linkType === 'page' && !trimmedTarget) {
      setError('Select a store page target.');
      return;
    }

    if (editingId) {
      onChangeMenu(
        menu.map((item) =>
          item.id === editingId
            ? {
                ...item,
                label: trimmedLabel,
                linkType,
                target: trimmedTarget,
                openInNewTab: linkType === 'external' ? openInNewTab : false,
              }
            : item
        )
      );
    } else {
      const created: StoreNavigationItem = {
        id: `nav-${Date.now()}`,
        label: trimmedLabel,
        linkType,
        target: trimmedTarget,
        enabled: true,
        openInNewTab: linkType === 'external' ? openInNewTab : false,
      };
      onChangeMenu([...menu, created]);
    }
    resetForm();
  };

  const moveItem = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= menu.length) return;
    const copy = [...menu];
    const [removed] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, removed);
    onChangeMenu(copy);
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Add / Edit Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 space-y-4 lg:col-span-5"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-white">
            {editingId ? 'Edit Menu Link' : 'Add Menu Item'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-semibold text-[#94A3B8] hover:text-white"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#CBD5E1]">
            Menu Label <span className="text-rose-400">*</span>
          </label>
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="e.g., Festive Buckets"
            className="mt-1.5 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs sm:text-sm text-white focus:border-[#00C6E8] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#CBD5E1]">
            Link Destination Type
          </label>
          <select
            value={linkType}
            onChange={(e) =>
              handleLinkTypeChange(e.target.value as StoreMenuLinkType)
            }
            className="mt-1.5 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs sm:text-sm text-white focus:border-[#00C6E8] focus:outline-none"
          >
            <option value="internal">Storefront Section (Home / Catalogues)</option>
            <option value="catalogue">Specific Published Catalogue</option>
            <option value="page">Store Page (About, Contact, Policies)</option>
            <option value="external">External URL (https://...)</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#CBD5E1]">
            Target Destination
          </label>
          {linkType === 'internal' ? (
            <select
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs sm:text-sm text-white"
            >
              <option value="home">Store Home</option>
              <option value="catalogues">All Catalogues</option>
            </select>
          ) : linkType === 'catalogue' ? (
            <select
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs sm:text-sm text-white"
            >
              {publishedCatalogues.length === 0 ? (
                <option value="">No published catalogues available</option>
              ) : (
                publishedCatalogues.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))
              )}
            </select>
          ) : linkType === 'page' ? (
            <select
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs sm:text-sm text-white"
            >
              {pages.map((pg) => (
                <option key={pg.id} value={pg.slug}>
                  {pg.title} {pg.isPublished ? '' : '(Unpublished)'}
                </option>
              ))}
            </select>
          ) : (
            <div className="space-y-2">
              <input
                type="url"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                placeholder="https://example.com"
                className="mt-1.5 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs sm:text-sm text-white focus:border-[#00C6E8] focus:outline-none"
              />
              <label className="inline-flex items-center gap-2 text-xs text-[#CBD5E1]">
                <input
                  type="checkbox"
                  checked={openInNewTab}
                  onChange={(e) => setOpenInNewTab(e.target.checked)}
                  className="h-4 w-4 accent-[#00C6E8]"
                />
                <span>Open external link in new tab</span>
              </label>
            </div>
          )}
        </div>

        {error && <p className="text-xs text-rose-400">{error}</p>}

        <button
          type="submit"
          className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-4 text-xs sm:text-sm font-semibold text-white hover:brightness-110"
        >
          <Plus className="h-4 w-4" />
          <span>{editingId ? 'Update Menu Item' : 'Add Menu Item'}</span>
        </button>
      </form>

      {/* Current Menu List */}
      <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 space-y-4 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-white">
              Storefront Header Navigation ({menu.length} Items)
            </h2>
            <p className="text-xs text-[#94A3B8]">
              Reorder, toggle visibility, or edit navigation menu links.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onChangeMenu(createDefaultNavigationMenu())}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 py-1.5 text-xs font-semibold text-[#CBD5E1] hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Default Menu</span>
          </button>
        </div>

        <div className="space-y-2.5">
          {menu.map((item, idx) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-4 py-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-bold text-white truncate">
                    {item.label}
                  </p>
                  {item.linkType === 'external' && (
                    <ExternalLink className="h-3.5 w-3.5 text-[#00C6E8]" />
                  )}
                  {!item.enabled && (
                    <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400">
                      Hidden
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-[#94A3B8] truncate">
                  {item.linkType.toUpperCase()} → {item.target}
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => moveItem(idx, -1)}
                  disabled={idx === 0}
                  aria-label={`Move ${item.label} up`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#1E2D47] bg-[#050B18] text-[#CBD5E1] disabled:opacity-35"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveItem(idx, 1)}
                  disabled={idx === menu.length - 1}
                  aria-label={`Move ${item.label} down`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#1E2D47] bg-[#050B18] text-[#CBD5E1] disabled:opacity-35"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChangeMenu(
                      menu.map((m) =>
                        m.id === item.id ? { ...m, enabled: !m.enabled } : m
                      )
                    )
                  }
                  aria-label={`${item.enabled ? 'Disable' : 'Enable'} ${item.label}`}
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border ${
                    item.enabled
                      ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-300'
                      : 'border-[#1E2D47] bg-[#050B18] text-[#64748B]'
                  }`}
                >
                  {item.enabled ? (
                    <Eye className="h-3.5 w-3.5" />
                  ) : (
                    <EyeOff className="h-3.5 w-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => startEdit(item)}
                  aria-label={`Edit ${item.label}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#1E2D47] bg-[#050B18] text-[#00C6E8] hover:border-[#00C6E8]/60"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChangeMenu(menu.filter((m) => m.id !== item.id))
                  }
                  aria-label={`Delete ${item.label}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-500/35 bg-rose-950/35 text-rose-300 hover:bg-rose-950/60"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

interface StoreFooterPanelProps {
  storeName: string;
  footer: StoreFooter;
  pages: StorePage[];
  onChangeFooter: (next: StoreFooter) => void;
}

export function StoreFooterPanel({
  storeName,
  footer,
  pages,
  onChangeFooter,
}: StoreFooterPanelProps) {
  const logoRef = useRef<HTMLInputElement | null>(null);
  const [qlLabel, setQlLabel] = useState('');
  const [qlTarget, setQlTarget] = useState('about-us');
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleLogoFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError(null);
    try {
      const dataUrl = await readStoreImageFileAsDataUrl(file);
      onChangeFooter({ ...footer, logoUrl: dataUrl });
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Unable to upload footer logo.'
      );
    }
  };

  const handleAddQuickLink = () => {
    if (!qlLabel.trim()) return;
    onChangeFooter({
      ...footer,
      quickLinks: [
        ...footer.quickLinks,
        { id: `ql-${Date.now()}`, label: qlLabel.trim(), target: qlTarget },
      ],
    });
    setQlLabel('');
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Footer Fields */}
        <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 space-y-4 lg:col-span-6">
          <h2 className="font-display text-base sm:text-lg font-bold text-white">
            Footer Details & Styling
          </h2>

          {/* Footer Logo */}
          <div className="flex items-center gap-3 rounded-xl border border-[#1E2D47] bg-[#0D1729] p-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#1E2D47] bg-[#050B18]">
              {footer.logoUrl ? (
                <img
                  src={footer.logoUrl}
                  alt="Footer logo"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <ImageIcon className="h-5 w-5 text-[#64748B]" />
              )}
            </div>
            <input
              ref={logoRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={handleLogoFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => logoRef.current?.click()}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#00C6E8]/45 bg-[#1261FF]/15 px-3 text-xs font-semibold text-[#00C6E8]"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Upload Footer Logo</span>
            </button>
            {footer.logoUrl && (
              <button
                type="button"
                onClick={() => onChangeFooter({ ...footer, logoUrl: '' })}
                className="text-xs text-rose-300 hover:text-rose-200"
              >
                Clear
              </button>
            )}
          </div>
          {uploadError && <p className="text-xs text-rose-400">{uploadError}</p>}

          <div>
            <label className="block text-xs font-semibold text-[#CBD5E1]">
              Business Description
            </label>
            <textarea
              rows={2}
              value={footer.businessDescription}
              onChange={(e) =>
                onChangeFooter({
                  ...footer,
                  businessDescription: e.target.value,
                })
              }
              className="mt-1.5 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] p-3 text-xs text-white"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#CBD5E1]">
                Contact Phone
              </label>
              <input
                type="tel"
                value={footer.contactPhone}
                onChange={(e) =>
                  onChangeFooter({ ...footer, contactPhone: e.target.value })
                }
                className="mt-1.5 h-9 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#CBD5E1]">
                Contact Email
              </label>
              <input
                type="email"
                value={footer.email}
                onChange={(e) =>
                  onChangeFooter({ ...footer, email: e.target.value })
                }
                className="mt-1.5 h-9 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#CBD5E1]">
              Full Address
            </label>
            <input
              type="text"
              value={footer.address}
              onChange={(e) =>
                onChangeFooter({ ...footer, address: e.target.value })
              }
              className="mt-1.5 h-9 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#CBD5E1]">
              Copyright Text
            </label>
            <input
              type="text"
              value={footer.copyrightText}
              onChange={(e) =>
                onChangeFooter({ ...footer, copyrightText: e.target.value })
              }
              className="mt-1.5 h-9 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-[#1E2D47] bg-[#0D1729] p-3">
              <label className="block text-[11px] font-semibold text-[#CBD5E1]">
                Footer Background
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <input
                  type="color"
                  value={footer.backgroundColor}
                  onChange={(e) =>
                    onChangeFooter({
                      ...footer,
                      backgroundColor: e.target.value,
                    })
                  }
                  className="h-8 w-10 rounded border border-[#1E2D47] bg-transparent"
                />
                <span className="font-mono text-xs text-white">
                  {footer.backgroundColor}
                </span>
              </div>
            </div>
            <div className="rounded-xl border border-[#1E2D47] bg-[#0D1729] p-3">
              <label className="block text-[11px] font-semibold text-[#CBD5E1]">
                Footer Text Colour
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <input
                  type="color"
                  value={footer.textColor}
                  onChange={(e) =>
                    onChangeFooter({ ...footer, textColor: e.target.value })
                  }
                  className="h-8 w-10 rounded border border-[#1E2D47] bg-transparent"
                />
                <span className="font-mono text-xs text-white">
                  {footer.textColor}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Right: Quick Links Editor */}
        <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 space-y-4 lg:col-span-6">
          <h2 className="font-display text-base sm:text-lg font-bold text-white">
            Footer Quick Links
          </h2>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={qlLabel}
              onChange={(e) => setQlLabel(e.target.value)}
              placeholder="Link label (e.g., Shipping Policy)"
              className="h-9 flex-1 rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs text-white"
            />
            <select
              value={qlTarget}
              onChange={(e) => setQlTarget(e.target.value)}
              className="h-9 rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs text-white"
            >
              <option value="home">Store Home</option>
              <option value="catalogues">All Catalogues</option>
              {pages.map((p) => (
                <option key={p.id} value={p.slug}>
                  {p.title}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleAddQuickLink}
              className="inline-flex min-h-[36px] items-center justify-center gap-1 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-3.5 text-xs font-semibold text-white"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add</span>
            </button>
          </div>

          <div className="space-y-2">
            {footer.quickLinks.map((ql) => (
              <div
                key={ql.id}
                className="flex items-center justify-between rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-xs"
              >
                <div>
                  <span className="font-semibold text-white">{ql.label}</span>
                  <span className="ml-2 text-[#94A3B8]">→ /{ql.target}</span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onChangeFooter({
                      ...footer,
                      quickLinks: footer.quickLinks.filter(
                        (item) => item.id !== ql.id
                      ),
                    })
                  }
                  aria-label={`Remove ${ql.label}`}
                  className="text-rose-300 hover:text-rose-200"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Live Footer Preview */}
      <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 space-y-3">
        <p className="text-xs font-bold uppercase tracking-wider text-[#00C6E8]">
          Live Footer Preview
        </p>
        <div
          style={{
            backgroundColor: footer.backgroundColor,
            color: footer.textColor,
          }}
          className="rounded-2xl border border-[#1E2D47] p-6 sm:p-8"
        >
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="space-y-2.5">
              <div className="flex items-center gap-2">
                {footer.logoUrl ? (
                  <img
                    src={footer.logoUrl}
                    alt={storeName}
                    referrerPolicy="no-referrer"
                    className="h-8 w-8 rounded-lg object-cover"
                  />
                ) : (
                  <Store className="h-5 w-5" />
                )}
                <span className="font-bold text-sm">{storeName}</span>
              </div>
              <p className="text-xs opacity-80 leading-relaxed">
                {footer.businessDescription}
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold uppercase opacity-70">
                Quick Links
              </p>
              <ul className="space-y-1 text-xs opacity-90">
                {footer.quickLinks.map((ql) => (
                  <li key={ql.id}>{ql.label}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-1.5 text-xs opacity-90">
              <p className="font-bold uppercase opacity-70">Contact</p>
              {footer.contactPhone && (
                <p className="flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5" />
                  {footer.contactPhone}
                </p>
              )}
              {footer.email && (
                <p className="flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5" />
                  {footer.email}
                </p>
              )}
              {footer.address && (
                <p className="flex items-start gap-1.5">
                  <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                  {footer.address}
                </p>
              )}
            </div>
          </div>

          <div className="mt-6 border-t border-white/15 pt-3 text-center text-xs opacity-70">
            {footer.copyrightText}
          </div>
        </div>
      </section>
    </div>
  );
}

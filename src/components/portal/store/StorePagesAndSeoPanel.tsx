import {
  AlertTriangle,
  Eye,
  FileText,
  Globe,
  Image as ImageIcon,
  Info,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import type { StorePage, StoreSEO } from '../../../types/storeBuilder';
import {
  readStoreImageFileAsDataUrl,
  sanitizeStoreSlug,
} from '../../../utils/storeBuilderStorage';

interface StorePagesPanelProps {
  pages: StorePage[];
  onChangePages: (nextPages: StorePage[]) => void;
}

export function StorePagesPanel({
  pages,
  onChangePages,
}: StorePagesPanelProps) {
  const [selectedId, setSelectedId] = useState<string>(pages[0]?.id || '');
  const [isCreatingCustom, setIsCreatingCustom] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);
  const [previewPage, setPreviewPage] = useState<StorePage | null>(null);

  const selectedPage =
    pages.find((p) => p.id === selectedId) ?? pages[0] ?? null;

  const updateSelectedPage = (patch: Partial<StorePage>) => {
    if (!selectedPage) return;
    const nowIso = new Date().toISOString();
    onChangePages(
      pages.map((p) =>
        p.id === selectedPage.id ? { ...p, ...patch, updatedAt: nowIso } : p
      )
    );
  };

  const handleCreateCustomPage = (e: FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    const trimmed = newTitle.trim();
    if (!trimmed) {
      setCreateError('Page title is required.');
      return;
    }
    const baseSlug = sanitizeStoreSlug(trimmed);
    const uniqueSlug = pages.some((p) => p.slug === baseSlug)
      ? `${baseSlug}-${Date.now().toString().slice(-4)}`
      : baseSlug;

    const created: StorePage = {
      id: `page-custom-${Date.now()}`,
      title: trimmed,
      slug: uniqueSlug,
      content:
        newContent.trim() ||
        `Custom storefront page content for ${trimmed}. Edit this copy inside Store Pages.`,
      isPublished: true,
      isDefault: false,
      isDraftPlaceholder: false,
      updatedAt: new Date().toISOString(),
    };

    onChangePages([...pages, created]);
    setSelectedId(created.id);
    setNewTitle('');
    setNewContent('');
    setIsCreatingCustom(false);
  };

  const handleDeleteCustomPage = (pageId: string) => {
    const remaining = pages.filter((p) => p.id !== pageId);
    onChangePages(remaining);
    if (selectedId === pageId) {
      setSelectedId(remaining[0]?.id || '');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3 rounded-2xl border border-amber-500/35 bg-amber-950/25 p-4 text-xs text-amber-200">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
        <p>
          Default policy pages (Privacy, Terms, Shipping, Return & Refund) are provided strictly as{' '}
          <span className="font-bold">editable sample draft placeholders</span> and stay unpublished until you replace them with your official business policies and toggle Publish.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Pages Directory */}
        <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 space-y-4 lg:col-span-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-white">
              Store Pages ({pages.length})
            </h2>
            <button
              type="button"
              onClick={() => setIsCreatingCustom((prev) => !prev)}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-[#00C6E8]/45 bg-[#1261FF]/15 px-3 text-xs font-semibold text-[#00C6E8] hover:bg-[#1261FF]/25"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Custom Page</span>
            </button>
          </div>

          {isCreatingCustom && (
            <form
              onSubmit={handleCreateCustomPage}
              className="rounded-xl border border-[#00C6E8]/35 bg-[#0D1729] p-3.5 space-y-3"
            >
              <p className="text-xs font-bold text-white">Create Custom Page</p>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Page Title (e.g., Wholesale FAQ)"
                className="h-9 w-full rounded-lg border border-[#1E2D47] bg-[#050B18] px-3 text-xs text-white focus:border-[#00C6E8] focus:outline-none"
              />
              <textarea
                rows={3}
                value={newContent}
                onChange={(e) => setNewContent(e.target.value)}
                placeholder="Initial page content..."
                className="w-full rounded-lg border border-[#1E2D47] bg-[#050B18] p-2.5 text-xs text-white focus:border-[#00C6E8] focus:outline-none"
              />
              {createError && (
                <p className="text-xs text-rose-400">{createError}</p>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreatingCustom(false)}
                  className="rounded-lg border border-[#1E2D47] px-3 py-1.5 text-xs text-[#CBD5E1]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Create Page
                </button>
              </div>
            </form>
          )}

          <div className="space-y-2">
            {pages.map((pg) => {
              const active = selectedPage?.id === pg.id;
              return (
                <button
                  key={pg.id}
                  type="button"
                  onClick={() => setSelectedId(pg.id)}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                    active
                      ? 'border-[#00C6E8] bg-[#0D1729]'
                      : 'border-[#1E2D47] bg-[#0D1729]/65 hover:border-[#00C6E8]/40'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <FileText className="h-3.5 w-3.5 shrink-0 text-[#00C6E8]" />
                      <p className="text-xs sm:text-sm font-bold text-white truncate">
                        {pg.title}
                      </p>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#94A3B8] truncate">
                      /{pg.slug}
                      {pg.isDraftPlaceholder ? ' · Sample Draft' : ''}
                    </p>
                  </div>

                  <span
                    className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold ${
                      pg.isPublished
                        ? 'bg-emerald-950/50 text-emerald-300 border border-emerald-500/40'
                        : 'bg-slate-800/80 text-slate-300 border border-slate-600/40'
                    }`}
                  >
                    {pg.isPublished ? 'Published' : 'Draft'}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Right: Active Page Editor */}
        <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6 space-y-4 lg:col-span-8">
          {selectedPage ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E2D47] pb-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-lg font-bold text-white truncate">
                      {selectedPage.title}
                    </h3>
                    {selectedPage.isDraftPlaceholder && (
                      <span className="rounded-md border border-amber-500/40 bg-amber-950/40 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                        Sample Draft Placeholder
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-[#94A3B8]">
                    Slug: /{selectedPage.slug}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewPage(selectedPage)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-xs font-semibold text-white hover:border-[#00C6E8]/55"
                  >
                    <Eye className="h-3.5 w-3.5 text-[#00C6E8]" />
                    <span>Preview Page</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      updateSelectedPage({
                        isPublished: !selectedPage.isPublished,
                      })
                    }
                    className={`inline-flex min-h-[36px] items-center rounded-xl border px-3 text-xs font-semibold ${
                      selectedPage.isPublished
                        ? 'border-amber-500/40 bg-amber-950/40 text-amber-200'
                        : 'border-emerald-500/40 bg-emerald-950/40 text-emerald-200'
                    }`}
                  >
                    {selectedPage.isPublished ? 'Unpublish' : 'Publish Page'}
                  </button>

                  {!selectedPage.isDefault && (
                    <button
                      type="button"
                      onClick={() => handleDeleteCustomPage(selectedPage.id)}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-rose-500/35 bg-rose-950/35 px-3 text-xs font-semibold text-rose-200 hover:bg-rose-950/55"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1]">
                  Page Title
                </label>
                <input
                  type="text"
                  value={selectedPage.title}
                  onChange={(e) =>
                    updateSelectedPage({ title: e.target.value })
                  }
                  className="mt-1.5 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs sm:text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-[#CBD5E1]">
                    Page Content
                  </label>
                  {selectedPage.isDraftPlaceholder && (
                    <button
                      type="button"
                      onClick={() =>
                        updateSelectedPage({ isDraftPlaceholder: false })
                      }
                      className="text-[11px] font-semibold text-[#00C6E8] hover:underline"
                    >
                      Mark as customized
                    </button>
                  )}
                </div>
                <textarea
                  rows={12}
                  value={selectedPage.content}
                  onChange={(e) =>
                    updateSelectedPage({ content: e.target.value })
                  }
                  className="mt-1.5 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] p-3.5 text-xs sm:text-sm leading-relaxed text-white focus:border-[#00C6E8] focus:outline-none"
                />
              </div>
            </>
          ) : null}
        </section>
      </div>

      {/* Page Preview Modal */}
      {previewPage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Preview ${previewPage.title}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setPreviewPage(null)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl border border-[#1E2D47] bg-[#0D1729] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#1E2D47] pb-3">
              <div>
                <h3 className="font-display text-lg font-bold text-white">
                  {previewPage.title}
                </h3>
                <p className="text-xs text-[#94A3B8]">/{previewPage.slug}</p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewPage(null)}
                aria-label="Close page preview"
                className="rounded-lg p-1.5 text-[#94A3B8] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 max-h-[60vh] overflow-y-auto whitespace-pre-line text-sm leading-relaxed text-[#CBD5E1]">
              {previewPage.content}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface StoreSeoPanelProps {
  seo: StoreSEO;
  onChangeSeo: (nextSeo: StoreSEO) => void;
}

export function StoreSeoPanel({ seo, onChangeSeo }: StoreSeoPanelProps) {
  const ogInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const previewUrl = `https://${sanitizeStoreSlug(seo.storeSlug)}.kivosell.store`;

  const handleImageFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError(null);
    try {
      const dataUrl = await readStoreImageFileAsDataUrl(file);
      onChangeSeo({ ...seo, socialSharingImageUrl: dataUrl });
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Could not upload social image.'
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3 rounded-2xl border border-sky-500/30 bg-sky-950/25 p-4 text-xs text-sky-200">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#00C6E8]" />
        <p>
          These SEO fields store your preferred metadata for your storefront. Frontend preview settings alone do not submit your site to search engines or guarantee Google indexing or ranking.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: SEO Inputs */}
        <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6 space-y-4 lg:col-span-7">
          <h2 className="font-display text-base sm:text-lg font-bold text-white">
            Storefront SEO Metadata
          </h2>

          <div>
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-[#CBD5E1]">
                Store SEO Title
              </label>
              <span className="text-[11px] text-[#94A3B8]">
                {seo.seoTitle.length} / 60 chars
              </span>
            </div>
            <input
              type="text"
              value={seo.seoTitle}
              onChange={(e) =>
                onChangeSeo({ ...seo, seoTitle: e.target.value })
              }
              placeholder="Your Business Name | Wholesale Digital Storefront"
              className="mt-1.5 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs sm:text-sm text-white focus:border-[#00C6E8] focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-[#CBD5E1]">
                Meta Description
              </label>
              <span className="text-[11px] text-[#94A3B8]">
                {seo.metaDescription.length} / 160 chars
              </span>
            </div>
            <textarea
              rows={3}
              value={seo.metaDescription}
              onChange={(e) =>
                onChangeSeo({ ...seo, metaDescription: e.target.value })
              }
              placeholder="Concise summary of your wholesale catalogues and dispatch specialties..."
              className="mt-1.5 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] p-3 text-xs sm:text-sm text-white focus:border-[#00C6E8] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#CBD5E1]">
              Store Keywords (comma separated)
            </label>
            <input
              type="text"
              value={seo.keywords}
              onChange={(e) =>
                onChangeSeo({ ...seo, keywords: e.target.value })
              }
              placeholder="wholesale buckets, plasticware distributor, retail catalogue"
              className="mt-1.5 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs sm:text-sm text-white focus:border-[#00C6E8] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#CBD5E1]">
              Store URL Slug
            </label>
            <div className="mt-1.5 flex items-center overflow-hidden rounded-xl border border-[#1E2D47] bg-[#050B18] focus-within:border-[#00C6E8]">
              <input
                type="text"
                value={seo.storeSlug}
                onChange={(e) =>
                  onChangeSeo({
                    ...seo,
                    storeSlug: sanitizeStoreSlug(e.target.value),
                  })
                }
                className="h-10 min-w-0 flex-1 bg-transparent px-3 text-xs sm:text-sm text-white focus:outline-none"
              />
              <span className="border-l border-[#1E2D47] bg-[#0D1729] px-3 py-2.5 text-xs font-mono text-[#94A3B8]">
                .kivosell.store
              </span>
            </div>
          </div>

          {/* Social Sharing Image */}
          <div className="rounded-xl border border-[#1E2D47] bg-[#0D1729] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-white">
                <ImageIcon className="h-3.5 w-3.5 text-[#00C6E8]" />
                <span>Social Sharing Image (OG Preview)</span>
              </span>
              {seo.socialSharingImageUrl && (
                <button
                  type="button"
                  onClick={() =>
                    onChangeSeo({ ...seo, socialSharingImageUrl: '' })
                  }
                  className="text-xs text-rose-300 hover:text-rose-200"
                >
                  Clear
                </button>
              )}
            </div>
            <input
              ref={ogInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={handleImageFile}
              className="hidden"
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => ogInputRef.current?.click()}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#00C6E8]/45 bg-[#1261FF]/15 px-3 text-xs font-semibold text-[#00C6E8]"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Upload Image</span>
              </button>
              <input
                type="url"
                value={
                  seo.socialSharingImageUrl.startsWith('data:')
                    ? ''
                    : seo.socialSharingImageUrl
                }
                onChange={(e) =>
                  onChangeSeo({ ...seo, socialSharingImageUrl: e.target.value })
                }
                placeholder="Or paste image URL..."
                className="h-8 min-w-0 flex-1 rounded-lg border border-[#1E2D47] bg-[#050B18] px-2.5 text-xs text-white"
              />
            </div>
            {uploadError && <p className="text-xs text-rose-400">{uploadError}</p>}
          </div>

          {/* Search Engine Indexing Toggle */}
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#1E2D47] bg-[#0D1729] p-4">
            <div>
              <p className="text-xs sm:text-sm font-semibold text-white">
                Allow Search Engine Indexing
              </p>
              <p className="mt-0.5 text-xs text-[#94A3B8]">
                Sets storefront preference for search crawlers when hosted on a public domain.
              </p>
            </div>
            <input
              type="checkbox"
              checked={seo.allowIndexing}
              onChange={(e) =>
                onChangeSeo({ ...seo, allowIndexing: e.target.checked })
              }
              className="h-4 w-4 accent-[#00C6E8]"
            />
          </label>
        </section>

        {/* Right: Search Engine Snippet & Social Card Preview */}
        <section className="space-y-5 lg:col-span-5">
          <div className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 space-y-3">
            <h3 className="flex items-center gap-2 font-display text-sm font-bold text-white">
              <Search className="h-4 w-4 text-[#00C6E8]" />
              <span>Search Result Preview</span>
            </h3>
            <div className="rounded-xl border border-slate-200 bg-white p-4 text-slate-900">
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <Globe className="h-3.5 w-3.5 text-slate-500" />
                <span className="truncate">{previewUrl}</span>
              </div>
              <p className="mt-1 text-base font-semibold text-[#1A0DAB] line-clamp-1">
                {seo.seoTitle.trim() || 'Storefront SEO Title Preview'}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 line-clamp-3">
                {seo.metaDescription.trim() ||
                  'Your storefront meta description appears here in search snippets.'}
              </p>
            </div>
            {!seo.allowIndexing && (
              <p className="text-xs text-amber-300">
                Indexing is currently toggled OFF (`noindex` preference saved).
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 space-y-3">
            <h3 className="font-display text-sm font-bold text-white">
              Social Link Card Preview
            </h3>
            <div className="overflow-hidden rounded-xl border border-[#1E2D47] bg-[#0D1729]">
              <div className="flex h-36 items-center justify-center bg-[#050B18]">
                {seo.socialSharingImageUrl ? (
                  <img
                    src={seo.socialSharingImageUrl}
                    alt="Social share preview"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <ImageIcon className="h-8 w-8 text-[#64748B]" />
                )}
              </div>
              <div className="p-3.5">
                <p className="text-[11px] uppercase text-[#00C6E8] truncate">
                  {previewUrl}
                </p>
                <p className="mt-0.5 text-xs font-bold text-white truncate">
                  {seo.seoTitle || 'Storefront Share Card'}
                </p>
                <p className="mt-1 text-[11px] text-[#94A3B8] line-clamp-2">
                  {seo.metaDescription}
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

import {
  BookOpen,
  Check,
  Copy,
  ExternalLink,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  buildBulkShareMessage,
  buildPublicCatalogueUrl,
  buildWhatsAppShareHref,
} from '../../services/cataloguesClient';
import type { CatalogueItem } from '../../types/dashboard';
import { WhatsAppLogo } from '../brand/AuthProviderLogos';

interface BulkShareSheetProps {
  isOpen: boolean;
  selectedCatalogues: CatalogueItem[];
  businessName: string;
  onRemoveCatalogue: (catalogueId: string) => void;
  onClose: () => void;
}

export function BulkShareSheet({
  isOpen,
  selectedCatalogues,
  businessName,
  onRemoveCatalogue,
  onClose,
}: BulkShareSheetProps) {
  const [customIntro, setCustomIntro] = useState('');
  const [copiedType, setCopiedType] = useState<'links' | 'message' | null>(null);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setCopiedType(null);
    setShareFeedback(null);
    if (selectedCatalogues.length === 1) {
      setCustomIntro(
        `Hello! Here is the ${selectedCatalogues[0].name} catalogue you requested.`
      );
    } else if (selectedCatalogues.length > 1) {
      setCustomIntro('Hello! Here are the catalogues you requested.');
    }
  }, [isOpen, selectedCatalogues.length]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const shareMessage = useMemo(
    () => buildBulkShareMessage(selectedCatalogues, customIntro),
    [selectedCatalogues, customIntro]
  );

  const plainLinksList = useMemo(
    () =>
      selectedCatalogues
        .map((cat) => `${cat.name}: ${buildPublicCatalogueUrl(cat)}`)
        .join('\n'),
    [selectedCatalogues]
  );

  if (!isOpen) return null;

  const handleCopy = async (text: string, type: 'links' | 'message') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      setShareFeedback(
        type === 'links'
          ? 'Public catalogue links copied to clipboard.'
          : 'Complete sharing message copied to clipboard.'
      );
      window.setTimeout(() => setCopiedType(null), 2200);
    } catch {
      setShareFeedback('Clipboard permission unavailable in this browser.');
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `${businessName} — Catalogues`,
          text: shareMessage,
          url:
            selectedCatalogues.length === 1
              ? buildPublicCatalogueUrl(selectedCatalogues[0])
              : undefined,
        });
        setShareFeedback('Opened device share sheet.');
        return;
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return;
      }
    }
    await handleCopy(shareMessage, 'message');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bulk-share-heading"
      className="fixed inset-0 z-[70] flex items-end justify-center bg-[#020612]/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-[#1B2E52] bg-[#0D1729] shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#152544] px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2
              id="bulk-share-heading"
              className="font-display text-lg font-bold text-white"
            >
              Share Selected Catalogues
            </h2>
            <p className="mt-0.5 text-xs tabular-nums text-[#94A3B8]">
              {selectedCatalogues.length}{' '}
              {selectedCatalogues.length === 1 ? 'catalogue' : 'catalogues'}{' '}
              ready to share via public links
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close share sheet"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#94A3B8] hover:bg-[#142340] hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4 sm:px-6">
          {selectedCatalogues.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#1E355E] bg-[#081020] px-5 py-10 text-center">
              <p className="font-display text-base font-semibold text-white">
                No catalogues selected
              </p>
              <p className="mt-1 text-xs text-[#94A3B8]">
                Select at least one catalogue to generate public sharing links.
              </p>
            </div>
          ) : (
            <>
              {/* Selected Catalogues List with Remove Option */}
              <section aria-label="Selected catalogues">
                <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                  Selected Catalogues ({selectedCatalogues.length})
                </p>

                <ul className="divide-y divide-[#152544] rounded-2xl border border-[#1B2E52] bg-[#081020]/85">
                  {selectedCatalogues.map((cat) => {
                    const publicUrl = buildPublicCatalogueUrl(cat);
                    return (
                      <li
                        key={cat.id}
                        className="flex items-center justify-between gap-3 px-3.5 py-3"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#1E355E] bg-[#0D1729]">
                            {cat.coverImage ? (
                              <img
                                src={cat.coverImage}
                                alt={cat.name}
                                referrerPolicy="no-referrer"
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <BookOpen
                                className="h-5 w-5 text-[#00C6E8]"
                                aria-hidden="true"
                              />
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-white">
                              {cat.name}
                            </p>
                            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs tabular-nums text-[#94A3B8]">
                              <span>
                                {cat.productCount}{' '}
                                {cat.productCount === 1 ? 'product' : 'products'}
                              </span>
                              {(cat.category || cat.categoryHint) && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>{cat.category || cat.categoryHint}</span>
                                </>
                              )}
                            </p>
                            <a
                              href={publicUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-1 inline-flex max-w-full items-center gap-1 text-[11px] font-medium text-[#00C6E8] hover:underline truncate"
                            >
                              <span className="truncate">{publicUrl}</span>
                              <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                            </a>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => onRemoveCatalogue(cat.id)}
                          aria-label={`Remove ${cat.name} from sharing list`}
                          title="Remove from selection"
                          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#1B2E52] bg-[#0D1729] text-[#94A3B8] transition-colors hover:border-rose-500/40 hover:text-rose-400"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>

              {/* Greeting Customization + Message Preview */}
              <section aria-label="Share message preview" className="space-y-3">
                <div>
                  <label
                    htmlFor="share-intro-input"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#94A3B8]"
                  >
                    Customer Greeting
                  </label>
                  <input
                    id="share-intro-input"
                    type="text"
                    value={customIntro}
                    onChange={(e) => setCustomIntro(e.target.value)}
                    placeholder="Hello! Here are the Bucket and Mug catalogues you requested."
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#1B2E52] bg-[#081020] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                      Message Preview
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(shareMessage, 'message')}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#00C6E8] hover:underline"
                    >
                      {copiedType === 'message' ? (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>
                        {copiedType === 'message' ? 'Copied' : 'Copy Message'}
                      </span>
                    </button>
                  </div>

                  <pre className="mt-1.5 max-h-44 overflow-y-auto whitespace-pre-wrap break-words rounded-2xl border border-[#1B2E52] bg-[#081020] p-3.5 font-sans text-xs leading-relaxed text-[#E2E8F0]">
                    {shareMessage}
                  </pre>
                </div>
              </section>

              {shareFeedback && (
                <p
                  role="status"
                  className="rounded-xl border border-[#00C6E8]/35 bg-[#1261FF]/15 px-3.5 py-2.5 text-xs font-medium text-cyan-100"
                >
                  {shareFeedback}
                </p>
              )}
            </>
          )}
        </div>

        {/* Footer Sharing Actions */}
        {selectedCatalogues.length > 0 && (
          <div className="border-t border-[#152544] bg-[#081020]/95 px-5 py-4 sm:px-6">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <a
                href={buildWhatsAppShareHref(shareMessage)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#16A34A] to-[#22C55E] px-4 text-sm font-semibold text-white shadow-lg transition-all hover:brightness-110"
              >
                <WhatsAppLogo className="h-4 w-4" innerFill="#16A34A" />
                <span>WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={() => handleCopy(plainLinksList, 'links')}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-[#1E355E] bg-[#0D1729] px-4 text-sm font-semibold text-white transition-colors hover:border-[#00C6E8]/60 hover:text-[#00C6E8]"
              >
                {copiedType === 'links' ? (
                  <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                ) : (
                  <Copy className="h-4 w-4 text-[#00C6E8]" aria-hidden="true" />
                )}
                <span>{copiedType === 'links' ? 'Copied Links' : 'Copy Links'}</span>
              </button>

              <button
                type="button"
                onClick={handleNativeShare}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-4 text-sm font-semibold text-white shadow-[0_8px_22px_-6px_rgba(0,198,232,0.5)] hover:brightness-110"
              >
                <Share2 className="h-4 w-4" aria-hidden="true" />
                <span>Share Sheet</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

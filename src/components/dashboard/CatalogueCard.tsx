import { BookOpen, Share2, Tag } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { CatalogueItem, CatalogueLabel } from '../../types/dashboard';
import { WhatsAppLogo } from '../brand/AuthProviderLogos';

interface CatalogueCardProps {
  catalogue: CatalogueItem;
  labels: CatalogueLabel[];
  onOpenCatalogue: (catalogue: CatalogueItem) => void;
  onAssignLabels: (catalogue: CatalogueItem) => void;
  onShare: (catalogue: CatalogueItem) => void;
  onWhatsAppShare: (catalogue: CatalogueItem) => void;
}

export function CatalogueCard({
  catalogue,
  labels,
  onOpenCatalogue,
  onAssignLabels,
  onShare,
  onWhatsAppShare,
}: CatalogueCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const hasCoverImage = Boolean(catalogue.coverImage) && !imageFailed;

  const assignedLabels = useMemo(() => {
    if (!catalogue.labelIds || catalogue.labelIds.length === 0) return [];
    const labelMap = new Map(labels.map((label) => [label.id, label]));
    return catalogue.labelIds
      .map((id) => labelMap.get(id))
      .filter((item): item is CatalogueLabel => Boolean(item));
  }, [catalogue.labelIds, labels]);

  return (
    <article className="group flex items-stretch gap-3.5 rounded-2xl border border-[#1B2E52] bg-[#0D1729]/95 p-3.5 shadow-[0_12px_32px_-16px_rgba(2,8,23,0.9)] transition-[border-color,transform] duration-150 hover:border-[#00C6E8]/45 sm:p-4">
      {/* Catalogue Cover Image */}
      <button
        type="button"
        onClick={() => onOpenCatalogue(catalogue)}
        aria-label={`Open ${catalogue.name}`}
        className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-[#1E335A] bg-[#081020] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] sm:h-28 sm:w-28"
      >
        {hasCoverImage ? (
          <img
            src={catalogue.coverImage}
            alt={catalogue.name}
            referrerPolicy="no-referrer"
            onError={() => setImageFailed(true)}
            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#1261FF]/25 to-[#00C6E8]/15 p-2 text-[#00C6E8]">
            <BookOpen className="h-6 w-6" aria-hidden="true" />
          </div>
        )}
      </button>

      {/* Catalogue Info & Quick Actions */}
      <div className="flex min-w-0 flex-1 flex-col justify-between">
        <div>
          <div className="flex items-start justify-between gap-2">
            <button
              type="button"
              onClick={() => onOpenCatalogue(catalogue)}
              className="min-w-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] rounded-md"
            >
              <h3 className="font-display text-[15px] sm:text-base font-bold leading-snug text-white truncate transition-colors group-hover:text-[#00C6E8]">
                {catalogue.name}
              </h3>
            </button>
          </div>

          <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-[#94A3B8]">
            <span className="truncate">Last opened {catalogue.lastOpenedDate}</span>
            {(catalogue.category || catalogue.categoryHint) && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#CBD5E1]">
                  {catalogue.category || catalogue.categoryHint}
                </span>
              </>
            )}
            {catalogue.isPublishedToHomepage && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-emerald-400">
                  Published
                </span>
              </>
            )}
          </p>

          {assignedLabels.length > 0 && (
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {assignedLabels.map((label) => (
                <span
                  key={label.id}
                  className="inline-flex items-center gap-1 rounded-md border border-[#00C6E8]/35 bg-[#1261FF]/15 px-2 py-0.5 text-[11px] font-semibold text-[#7DD3FC]"
                >
                  <Tag className="h-3 w-3 text-[#00C6E8]" aria-hidden="true" />
                  <span className="max-w-[110px] truncate">{label.name}</span>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Bottom Metadata Row + Actions */}
        <div className="mt-2.5 flex items-end justify-between gap-2">
          <div className="min-w-0 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs tabular-nums text-[#CBD5E1]">
            <span className="font-medium text-white">
              {catalogue.productCount}{' '}
              {catalogue.productCount === 1 ? 'Product' : 'Products'}
            </span>
            <span aria-hidden="true" className="text-[#475569]">
              ·
            </span>
            <span className="text-[#94A3B8]">
              {catalogue.visitorCount}{' '}
              {catalogue.visitorCount === 1 ? 'Visitor' : 'Visitors'}
            </span>
            <span aria-hidden="true" className="text-[#475569]">
              ·
            </span>
            <span className="text-[#94A3B8]">
              {catalogue.enquiryCount}{' '}
              {catalogue.enquiryCount === 1 ? 'Enquiry' : 'Enquiries'}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onAssignLabels(catalogue)}
              aria-label={`Assign labels to ${catalogue.name}`}
              title="Assign Labels"
              className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] ${
                assignedLabels.length > 0
                  ? 'border-[#00C6E8]/45 bg-[#1261FF]/15 text-[#00C6E8] hover:bg-[#1261FF]/25'
                  : 'border-[#1B2E52] bg-[#081020] text-[#94A3B8] hover:border-[#00C6E8]/50 hover:text-[#00C6E8]'
              }`}
            >
              <Tag className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => onShare(catalogue)}
              aria-label={`Share ${catalogue.name}`}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#1B2E52] bg-[#081020] text-[#94A3B8] transition-colors hover:border-[#00C6E8]/50 hover:text-[#00C6E8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8]"
            >
              <Share2 className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => onWhatsAppShare(catalogue)}
              aria-label={`Share ${catalogue.name} on WhatsApp`}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#16A34A]/35 bg-[#16A34A]/15 text-[#22C55E] transition-colors hover:bg-[#16A34A]/25 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              <WhatsAppLogo className="h-4 w-4" innerFill="#0D1729" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

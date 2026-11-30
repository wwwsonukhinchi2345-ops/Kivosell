import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Headset,
  HelpCircle,
  LayoutDashboard,
  Package,
  RefreshCw,
  Settings,
  ShoppingBag,
  Store,
} from 'lucide-react';
import type { CatalogueItem } from '../../types/dashboard';
import type {
  PortalMainNavConfig,
  PortalSubNavItem,
} from '../../types/portal';

interface PortalPhaseModuleViewProps {
  businessName: string;
  section: PortalMainNavConfig;
  activeSubItem: PortalSubNavItem;
  catalogues: CatalogueItem[];
  onBackToOverview: () => void;
  onSelectSubNav: (subId: string) => void;
  onNotify: (message: string) => void;
}

const SECTION_ICONS = {
  overview: LayoutDashboard,
  'view-store': Store,
  catalogues: BookOpen,
  products: Package,
  orders: ShoppingBag,
  'account-settings': Settings,
  'sync-global-data': RefreshCw,
  'help-center': HelpCircle,
  'help-support': Headset,
};

export function PortalPhaseModuleView({
  businessName,
  section,
  activeSubItem,
  catalogues,
  onBackToOverview,
  onSelectSubNav,
  onNotify,
}: PortalPhaseModuleViewProps) {
  const Icon = SECTION_ICONS[section.id];

  const siblingItems = section.subItems.filter(
    (item) => item.id !== activeSubItem.id
  );

  const storeSlug = businessName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  const storePreviewUrl = `https://kivosell.store/${storeSlug || 'merchant'}`;

  return (
    <div className="space-y-6">
      {/* Breadcrumb & Section Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[#94A3B8]">
            <span>Merchant Web Portal</span>
            <span className="mx-1.5" aria-hidden="true">
              /
            </span>
            <span>{section.label}</span>
            <span className="mx-1.5" aria-hidden="true">
              /
            </span>
            <span className="text-[#00C6E8]">{activeSubItem.label}</span>
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-white [text-wrap:balance]">
            {activeSubItem.label}
          </h1>
          <p className="mt-1 text-sm text-[#94A3B8]">
            {activeSubItem.description}
          </p>
        </div>

        <button
          type="button"
          onClick={onBackToOverview}
          className="inline-flex min-h-[42px] shrink-0 items-center gap-2 self-start rounded-xl border border-[#1E2D47] bg-[#101C32] px-4 text-xs sm:text-sm font-semibold text-white transition-colors hover:border-[#00C6E8]/55 hover:text-[#00C6E8] whitespace-nowrap sm:self-auto"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Overview</span>
        </button>
      </div>

      {/* Main Module Workspace Card */}
      <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4 min-w-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#00C6E8]/35 bg-gradient-to-br from-[#1261FF]/25 to-[#00C6E8]/15 text-[#00C6E8]">
              <Icon className="h-6 w-6" aria-hidden="true" />
            </div>

            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#00C6E8]">
                {activeSubItem.phaseLabel || 'Merchant Workspace'} ·{' '}
                {section.sectionTitle}
              </p>
              <h2 className="mt-1 font-display text-lg font-bold text-white">
                {activeSubItem.label} Workspace Ready
              </h2>
              <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#94A3B8]">
                Navigation, contextual sub-menu state, and layout shell are live
                in Phase 1. The full interactive controls for{' '}
                <span className="font-medium text-white">
                  {activeSubItem.label}
                </span>{' '}
                will be wired in {activeSubItem.phaseLabel || 'the next phase'}.
              </p>
            </div>
          </div>

          {section.id === 'view-store' && (
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard?.writeText(storePreviewUrl);
                  onNotify(`Store URL copied: ${storePreviewUrl}`);
                } catch {
                  onNotify(`Storefront URL: ${storePreviewUrl}`);
                }
              }}
              className="inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-4 text-xs sm:text-sm font-semibold text-white whitespace-nowrap"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              <span>Copy Store URL</span>
            </button>
          )}
        </div>

        {/* Context-Specific Summary Strip */}
        <div className="mt-6 grid grid-cols-1 gap-4 border-t border-[#1E2D47] pt-5 md:grid-cols-3">
          <div className="rounded-xl border border-[#1E2D47] bg-[#0D1729] p-4">
            <p className="text-xs text-[#94A3B8]">Merchant Business</p>
            <p className="mt-1 font-display text-base font-bold text-white truncate">
              {businessName}
            </p>
            <p className="mt-1 text-xs text-[#94A3B8]">
              Isolated merchant workspace
            </p>
          </div>

          <div className="rounded-xl border border-[#1E2D47] bg-[#0D1729] p-4">
            <p className="text-xs text-[#94A3B8]">
              {section.id === 'view-store'
                ? 'Separate Storefront Link'
                : 'Workspace Catalogues'}
            </p>
            <p className="mt-1 font-display text-base font-bold tabular-nums text-white truncate">
              {section.id === 'view-store'
                ? storePreviewUrl
                : `${catalogues.length} Saved Catalogues`}
            </p>
            <p className="mt-1 text-xs text-[#94A3B8]">
              {section.id === 'view-store'
                ? 'Public store stays separate from merchant portal'
                : 'Available for bulk actions & storefront publishing'}
            </p>
          </div>

          <div className="rounded-xl border border-[#1E2D47] bg-[#0D1729] p-4">
            <p className="text-xs text-[#94A3B8]">Active Route State</p>
            <p className="mt-1 flex items-center gap-1.5 font-display text-base font-bold text-[#00C6E8]">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{activeSubItem.label}</span>
            </p>
            <p className="mt-1 text-xs text-[#94A3B8]">
              Persisted automatically in browser state
            </p>
          </div>
        </div>
      </section>

      {/* Related Sub-Sections Quick Jump */}
      {siblingItems.length > 0 && (
        <section
          aria-label={`More options in ${section.label}`}
          className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6"
        >
          <h2 className="font-display text-sm sm:text-base font-bold text-white">
            Explore {section.label} Sections
          </h2>
          <p className="mt-0.5 text-xs text-[#94A3B8]">
            Switch seamlessly using the contextual sidebar or choose a section below.
          </p>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {siblingItems.slice(0, 9).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSubNav(item.id)}
                className="flex flex-col justify-between rounded-xl border border-[#1E2D47] bg-[#0D1729] p-4 text-left transition-colors hover:border-[#00C6E8]/50 hover:bg-[#0D1729]/80"
              >
                <div>
                  <p className="text-sm font-semibold text-white">
                    {item.label}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#94A3B8] line-clamp-2">
                    {item.description}
                  </p>
                </div>
                <p className="mt-3 text-[11px] font-semibold text-[#00C6E8]">
                  {item.group ? `${item.group} · ` : ''}
                  {item.phaseLabel || 'Open'}
                </p>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

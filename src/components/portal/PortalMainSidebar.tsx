import {
  BookOpen,
  ChevronRight,
  Globe,
  Headset,
  HelpCircle,
  LayoutDashboard,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Settings,
  ShoppingBag,
  Store,
  X,
} from 'lucide-react';
import { useEffect } from 'react';
import type {
  PortalMainNavConfig,
  PortalMainNavId,
} from '../../types/portal';

interface PortalMainSidebarProps {
  items: PortalMainNavConfig[];
  activeMainNav: PortalMainNavId;
  activeSubNavId: string;
  isCollapsed: boolean;
  isMobileDrawerOpen: boolean;
  businessName: string;
  onSelectMainNav: (id: PortalMainNavId) => void;
  onSelectSubNav: (mainId: PortalMainNavId, subId: string) => void;
  onToggleCollapse: () => void;
  onCloseMobileDrawer: () => void;
}

const NAV_ICONS: Record<PortalMainNavId, typeof LayoutDashboard> = {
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

export function PortalMainSidebar({
  items,
  activeMainNav,
  activeSubNavId,
  isCollapsed,
  isMobileDrawerOpen,
  businessName,
  onSelectMainNav,
  onSelectSubNav,
  onToggleCollapse,
  onCloseMobileDrawer,
}: PortalMainSidebarProps) {
  const primaryItems = items.filter((item) => item.placement === 'primary');
  const bottomItems = items.filter((item) => item.placement === 'bottom');

  useEffect(() => {
    if (!isMobileDrawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseMobileDrawer();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isMobileDrawerOpen, onCloseMobileDrawer]);

  const renderDesktopButton = (item: PortalMainNavConfig) => {
    const Icon = NAV_ICONS[item.id];
    const isActive = activeMainNav === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => onSelectMainNav(item.id)}
        title={isCollapsed ? item.label : undefined}
        aria-current={isActive ? 'page' : undefined}
        className={`group flex min-h-[42px] w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] ${
          isActive
            ? 'bg-gradient-to-r from-[#1261FF] to-[#00C6E8] text-white shadow-[0_8px_22px_-10px_rgba(0,198,232,0.7)]'
            : 'text-[#94A3B8] hover:bg-[#101C32] hover:text-white'
        } ${isCollapsed ? 'justify-center px-0' : ''}`}
      >
        <Icon
          className={`h-[18px] w-[18px] shrink-0 transition-colors ${
            isActive ? 'text-white' : 'text-[#00C6E8] group-hover:text-cyan-300'
          }`}
          aria-hidden="true"
        />
        {!isCollapsed && (
          <span className="truncate whitespace-nowrap">{item.label}</span>
        )}
      </button>
    );
  };

  return (
    <>
      {/* Desktop Left Main Sidebar */}
      <aside
        aria-label="Primary merchant portal navigation"
        className={`hidden lg:flex shrink-0 flex-col justify-between border-r border-[#1E2D47] bg-[#0D1729] transition-[width] duration-200 ${
          isCollapsed ? 'w-[74px]' : 'w-[232px]'
        }`}
      >
        <div className="flex flex-col gap-1 p-3">
          <div
            className={`mb-2 flex items-center ${
              isCollapsed ? 'justify-center' : 'justify-between px-1'
            }`}
          >
            {!isCollapsed && (
              <span className="flex items-center gap-1.5 text-xs font-semibold text-[#94A3B8]">
                <Globe className="h-3.5 w-3.5 text-[#00C6E8]" aria-hidden="true" />
                <span>Workspace</span>
              </span>
            )}
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={
                isCollapsed ? 'Expand main sidebar' : 'Collapse main sidebar'
              }
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#1E2D47] bg-[#101C32] text-[#94A3B8] transition-colors hover:border-[#00C6E8]/50 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8]"
            >
              {isCollapsed ? (
                <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>

          <nav className="space-y-1">{primaryItems.map(renderDesktopButton)}</nav>
        </div>

        <div className="border-t border-[#1E2D47] p-3">
          <nav className="space-y-1">{bottomItems.map(renderDesktopButton)}</nav>
        </div>
      </aside>

      {/* Mobile & Tablet Navigation Drawer */}
      {isMobileDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Merchant portal navigation"
          className="fixed inset-0 z-50 flex lg:hidden bg-[#020612]/80 backdrop-blur-sm animate-sheet-backdrop"
          onClick={onCloseMobileDrawer}
        >
          <div
            className="flex h-full w-[86vw] max-w-sm flex-col border-r border-[#1E2D47] bg-[#0D1729] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#1E2D47] px-4 py-3.5">
              <div className="min-w-0">
                <p className="font-display text-sm font-bold text-white truncate">
                  {businessName}
                </p>
                <p className="text-xs text-[#94A3B8]">KivoSell Merchant Web</p>
              </div>
              <button
                type="button"
                onClick={onCloseMobileDrawer}
                aria-label="Close navigation menu"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#1E2D47] bg-[#101C32] text-[#CBD5E1] hover:text-white"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-3 py-3 space-y-5">
              <nav aria-label="Main workspace sections" className="space-y-1">
                {primaryItems.map((item) => {
                  const Icon = NAV_ICONS[item.id];
                  const isActive = activeMainNav === item.id;
                  return (
                    <div key={item.id} className="space-y-1">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectMainNav(item.id);
                          onCloseMobileDrawer();
                        }}
                        className={`flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2 text-left text-sm font-semibold transition-colors ${
                          isActive
                            ? 'bg-gradient-to-r from-[#1261FF] to-[#00C6E8] text-white'
                            : 'text-[#CBD5E1] hover:bg-[#101C32] hover:text-white'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-3">
                          <Icon
                            className={`h-4 w-4 shrink-0 ${
                              isActive ? 'text-white' : 'text-[#00C6E8]'
                            }`}
                            aria-hidden="true"
                          />
                          <span className="truncate">{item.label}</span>
                        </span>
                        <ChevronRight
                          className={`h-4 w-4 shrink-0 ${
                            isActive ? 'text-white' : 'text-[#64748B]'
                          }`}
                          aria-hidden="true"
                        />
                      </button>

                      {isActive && item.subItems.length > 0 && (
                        <div className="ml-4 space-y-0.5 border-l border-[#1E2D47] pl-3 py-1">
                          {item.subItems.map((sub) => {
                            const subActive = activeSubNavId === sub.id;
                            return (
                              <button
                                key={sub.id}
                                type="button"
                                onClick={() => {
                                  onSelectSubNav(item.id, sub.id);
                                  onCloseMobileDrawer();
                                }}
                                className={`flex min-h-[38px] w-full items-center rounded-lg px-2.5 text-left text-xs font-medium transition-colors ${
                                  subActive
                                    ? 'bg-[#101C32] text-[#00C6E8]'
                                    : 'text-[#94A3B8] hover:text-white'
                                }`}
                              >
                                <span className="truncate">{sub.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </nav>

              <div className="border-t border-[#1E2D47] pt-3">
                <nav aria-label="Help and support navigation" className="space-y-1">
                  {bottomItems.map((item) => {
                    const Icon = NAV_ICONS[item.id];
                    const isActive = activeMainNav === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onSelectMainNav(item.id);
                          onCloseMobileDrawer();
                        }}
                        className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 py-2 text-left text-sm font-medium transition-colors ${
                          isActive
                            ? 'bg-gradient-to-r from-[#1261FF] to-[#00C6E8] text-white'
                            : 'text-[#CBD5E1] hover:bg-[#101C32] hover:text-white'
                        }`}
                      >
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            isActive ? 'text-white' : 'text-[#00C6E8]'
                          }`}
                          aria-hidden="true"
                        />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

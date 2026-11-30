import {
  Bell,
  Building2,
  Check,
  CheckSquare,
  CreditCard,
  Globe,
  MoreVertical,
  Search,
  Settings,
  Tags,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type {
  AccessibleCompanyWorkspace,
  PendingTeamInvite,
} from '../../services/teamAccessService';
import type { TeamMemberRole } from '../../types/accountSettings';
import type { DashboardMenuSectionId } from '../../types/dashboard';
import type { OnboardingFormData } from '../../types/onboarding';

interface DashboardHeaderProps {
  businessName: string;
  totalCatalogues: number;
  phoneNumber?: string;
  onboardingData: OnboardingFormData;
  hasCompletedOnboarding: boolean;
  isSearchOpen: boolean;
  searchQuery: string;
  pendingInvites?: PendingTeamInvite[];
  acceptingInviteId?: string | null;
  workspaces?: AccessibleCompanyWorkspace[];
  activeCompanyId?: number | null;
  activeRole?: TeamMemberRole;
  onToggleSearch: () => void;
  onSearchChange: (value: string) => void;
  onNotificationClick: () => void;
  onAcceptInvite?: (invite: PendingTeamInvite) => void;
  onSwitchWorkspace?: (companyId: number) => void;
  onSelectMenuOption: (section: DashboardMenuSectionId) => void;
  onCompanyNameClick?: () => void;
}

const THREE_DOT_MENU_ITEMS: Array<{
  id: DashboardMenuSectionId;
  label: string;
  icon: typeof Settings;
}> = [
  { id: 'settings', label: 'Settings', icon: Settings },
  {
    id: 'manage-labels',
    label: 'Manage Catalogue Labels',
    icon: Tags,
  },
  {
    id: 'payment-dashboard',
    label: 'Payment Dashboard',
    icon: CreditCard,
  },
  {
    id: 'select-catalogues',
    label: 'Select Catalogues',
    icon: CheckSquare,
  },
  {
    id: 'kivosell-web',
    label: 'Access KivoSell Web',
    icon: Globe,
  },
];

export function DashboardHeader({
  businessName,
  totalCatalogues,
  isSearchOpen,
  searchQuery,
  pendingInvites = [],
  acceptingInviteId = null,
  workspaces = [],
  activeCompanyId = null,
  activeRole,
  onToggleSearch,
  onSearchChange,
  onNotificationClick,
  onAcceptInvite,
  onSwitchWorkspace,
  onSelectMenuOption,
  onCompanyNameClick,
}: DashboardHeaderProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const notificationRef = useRef<HTMLDivElement | null>(null);

  const hasNotificationDrawerContent =
    pendingInvites.length > 0 || workspaces.length > 1;

  useEffect(() => {
    if (!isMenuOpen && !isNotificationsOpen) return;

    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node;
      if (menuRef.current && !menuRef.current.contains(target)) {
        setIsMenuOpen(false);
      }
      if (notificationRef.current && !notificationRef.current.contains(target)) {
        setIsNotificationsOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsMenuOpen(false);
        setIsNotificationsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [isMenuOpen, isNotificationsOpen]);

  return (
    <header className="pt-safe sticky top-0 z-30 border-b border-[#152544] bg-[#081020]/95 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Registered Business/Firm Name (Clickable -> Company Profile) + Total Catalogue Count */}
        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={onCompanyNameClick}
            aria-label={`Open Company Profile for ${businessName}`}
            className="max-w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] rounded-lg"
          >
            <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight text-white truncate transition-colors hover:text-[#00C6E8]">
              {businessName}
            </h1>
          </button>
          <p className="mt-0.5 text-xs sm:text-[13px] font-medium tabular-nums text-[#94A3B8]">
            {totalCatalogues}{' '}
            {totalCatalogues === 1 ? 'Catalogue' : 'Catalogues'}
            {activeCompanyId !== null
              ? ` · Company #${activeCompanyId}${activeRole && activeRole !== 'Owner' ? ` (${activeRole})` : ''}`
              : ''}
          </p>
        </div>

        {/* Right Actions: Bell, Search, Three-Dot Menu */}
        <div className="flex items-center gap-1 shrink-0">
          <div ref={notificationRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setIsMenuOpen(false);
                if (hasNotificationDrawerContent) {
                  setIsNotificationsOpen((prev) => !prev);
                } else {
                  onNotificationClick();
                }
              }}
              aria-label={
                pendingInvites.length > 0
                  ? `Notifications (${pendingInvites.length} pending team invitations)`
                  : 'Notifications'
              }
              aria-expanded={
                hasNotificationDrawerContent ? isNotificationsOpen : undefined
              }
              className={`relative inline-flex h-11 w-11 items-center justify-center rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] ${
                isNotificationsOpen
                  ? 'bg-[#1261FF]/20 text-[#00C6E8]'
                  : 'text-[#94A3B8] hover:bg-[#12203A] hover:text-[#00C6E8]'
              }`}
            >
              <Bell className="h-5 w-5" aria-hidden="true" />
              {pendingInvites.length > 0 && (
                <span className="absolute right-1.5 top-1.5 inline-flex min-w-[18px] h-[18px] items-center justify-center rounded-full bg-[#00C6E8] px-1 text-[10px] font-bold leading-none text-[#050B18] shadow">
                  {pendingInvites.length}
                </span>
              )}
            </button>

            {isNotificationsOpen && hasNotificationDrawerContent && (
              <div
                role="dialog"
                aria-label="Team Invitations and Company Workspaces"
                className="fixed left-4 right-4 top-[4.25rem] z-50 rounded-2xl border border-[#1B2E52] bg-[#0D1729] p-3.5 shadow-[0_22px_50px_-12px_rgba(2,8,23,0.95)] sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-88"
              >
                {pendingInvites.length > 0 && (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between border-b border-[#1B2E52] pb-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#00C6E8]">
                        Pending Team Invitations ({pendingInvites.length})
                      </span>
                    </div>
                    <div className="max-h-60 space-y-2 overflow-y-auto">
                      {pendingInvites.map((invite) => {
                        const isAccepting = acceptingInviteId === invite.id;
                        return (
                          <div
                            key={invite.id}
                            className="rounded-xl border border-[#00C6E8]/35 bg-[#081020] p-3"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="truncate text-xs font-bold text-white">
                                  {invite.companyName}
                                </p>
                                <p className="mt-0.5 text-[11px] text-[#94A3B8]">
                                  Company #{invite.companyId} · Role: {invite.role}
                                  {invite.invitedAt ? ` · ${invite.invitedAt}` : ''}
                                </p>
                              </div>
                              <button
                                type="button"
                                disabled={Boolean(acceptingInviteId)}
                                onClick={() => onAcceptInvite?.(invite)}
                                className="inline-flex min-h-[32px] shrink-0 items-center rounded-lg bg-[#1261FF] px-3 text-xs font-semibold text-white hover:bg-[#1D6BFF] disabled:opacity-50"
                              >
                                {isAccepting ? 'Accepting...' : 'Accept'}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {workspaces.length > 1 && (
                  <div className={pendingInvites.length > 0 ? 'mt-3 border-t border-[#1B2E52] pt-3' : ''}>
                    <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#94A3B8]">
                      Switch Company Workspace
                    </p>
                    <div className="space-y-1.5">
                      {workspaces.map((ws) => {
                        const isSelected = ws.companyId === activeCompanyId;
                        return (
                          <button
                            key={ws.companyId}
                            type="button"
                            onClick={() => {
                              setIsNotificationsOpen(false);
                              onSwitchWorkspace?.(ws.companyId);
                            }}
                            className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                              isSelected
                                ? 'border-[#00C6E8]/60 bg-[#1261FF]/15 text-white'
                                : 'border-[#1B2E52] bg-[#081020] text-[#CBD5E1] hover:border-[#00C6E8]/40'
                            }`}
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <Building2 className="h-3.5 w-3.5 shrink-0 text-[#00C6E8]" />
                              <div className="min-w-0">
                                <p className="truncate font-semibold">{ws.companyName}</p>
                                <p className="text-[11px] text-[#94A3B8]">
                                  Company #{ws.companyId} · {ws.role}
                                </p>
                              </div>
                            </div>
                            {isSelected && (
                              <Check className="h-3.5 w-3.5 shrink-0 text-[#00C6E8]" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleSearch}
            aria-label={isSearchOpen ? 'Close search' : 'Search catalogues'}
            aria-expanded={isSearchOpen}
            className={`inline-flex h-11 w-11 items-center justify-center rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] ${
              isSearchOpen
                ? 'bg-[#1261FF]/20 text-[#00C6E8]'
                : 'text-[#94A3B8] hover:bg-[#12203A] hover:text-[#00C6E8]'
            }`}
          >
            {isSearchOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Search className="h-5 w-5" aria-hidden="true" />
            )}
          </button>

          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setIsNotificationsOpen(false);
                setIsMenuOpen((prev) => !prev);
              }}
              aria-label="More options"
              aria-expanded={isMenuOpen}
              aria-haspopup="menu"
              className={`inline-flex h-11 w-11 items-center justify-center rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] ${
                isMenuOpen
                  ? 'bg-[#1261FF]/20 text-[#00C6E8]'
                  : 'text-[#94A3B8] hover:bg-[#12203A] hover:text-white'
              }`}
            >
              <MoreVertical className="h-5 w-5" aria-hidden="true" />
            </button>

            {isMenuOpen && (
              <div
                role="menu"
                aria-label="Dashboard menu"
                className="absolute right-0 top-full z-40 mt-2 w-64 max-w-[calc(100vw-2rem)] rounded-2xl border border-[#1B2E52] bg-[#0D1729] p-1.5 shadow-[0_22px_50px_-12px_rgba(2,8,23,0.95)]"
              >
                <div className="flex flex-col gap-0.5">
                  {THREE_DOT_MENU_ITEMS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setIsMenuOpen(false);
                          onSelectMenuOption(item.id);
                        }}
                        className="group flex min-h-[46px] w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium text-white transition-colors hover:bg-gradient-to-r hover:from-[#1261FF]/20 hover:to-[#00C6E8]/15 hover:text-[#00C6E8] active:bg-[#1261FF]/30 active:text-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8]"
                      >
                        <Icon
                          className="h-4 w-4 shrink-0 text-[#00C6E8] transition-colors group-hover:text-cyan-300"
                          aria-hidden="true"
                        />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Expandable Inline Search Bar */}
      {isSearchOpen && (
        <div className="mx-auto w-full max-w-5xl border-t border-[#152544] px-4 py-2.5 sm:px-6">
          <div className="relative flex items-center">
            <Search
              className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#94A3B8]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Search catalogues by name..."
              autoFocus
              className="h-11 w-full rounded-xl border border-[#1B2E52] bg-[#0D1729] pl-10 pr-9 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2 inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#94A3B8] hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

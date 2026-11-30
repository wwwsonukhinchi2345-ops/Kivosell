import {
  ArrowLeft,
  Bell,
  Building2,
  Check,
  ChevronDown,
  LogOut,
  Menu,
  Settings,
  Smartphone,
  Store,
  User,
  UserPlus,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type {
  AccessibleCompanyWorkspace,
  PendingTeamInvite,
} from '../../services/teamAccessService';
import type { TeamMemberRole } from '../../types/accountSettings';
import type { PortalUpdateNotification } from '../../types/portal';
import { KivoSellLogo } from '../brand/KivoSellLogo';

interface PortalTopHeaderProps {
  businessName: string;
  merchantOwnerName?: string;
  merchantPhone?: string;
  notifications: PortalUpdateNotification[];
  pendingInvites?: PendingTeamInvite[];
  acceptingInviteId?: string | null;
  workspaces?: AccessibleCompanyWorkspace[];
  activeCompanyId?: number | null;
  activeRole?: TeamMemberRole;
  hasMobileDashboardReturn: boolean;
  onOpenMobileDrawer: () => void;
  onSelectOverview: () => void;
  onViewStore: () => void;
  onOpenCompanyProfile: () => void;
  onOpenAccountSettings: () => void;
  onAcceptInvite?: (invite: PendingTeamInvite) => void;
  onSwitchWorkspace?: (companyId: number) => void;
  onMarkNotificationRead: (id: string) => void;
  onMarkAllNotificationsRead: () => void;
  onSwitchToMobileDashboard?: () => void;
  onSignOut?: () => void;
}

export function PortalTopHeader({
  businessName,
  merchantOwnerName,
  merchantPhone,
  notifications,
  pendingInvites = [],
  acceptingInviteId = null,
  workspaces = [],
  activeCompanyId = null,
  activeRole,
  hasMobileDashboardReturn,
  onOpenMobileDrawer,
  onSelectOverview,
  onViewStore,
  onOpenCompanyProfile,
  onOpenAccountSettings,
  onAcceptInvite,
  onSwitchWorkspace,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  onSwitchToMobileDashboard,
  onSignOut,
}: PortalTopHeaderProps) {
  const [isUpdatesOpen, setIsUpdatesOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const updatesRef = useRef<HTMLDivElement | null>(null);
  const profileRef = useRef<HTMLDivElement | null>(null);

  const unreadCount =
    notifications.filter((item) => !item.isRead).length + pendingInvites.length;
  const ownerDisplay = merchantOwnerName?.trim() || 'Merchant Admin';
  const initials = (businessName || 'KS')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  useEffect(() => {
    if (!isUpdatesOpen && !isProfileOpen) return;
    const handleOutside = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node;
      if (updatesRef.current && !updatesRef.current.contains(target)) {
        setIsUpdatesOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setIsProfileOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsUpdatesOpen(false);
        setIsProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isUpdatesOpen, isProfileOpen]);

  return (
    <header className="pt-safe sticky top-0 z-40 border-b border-[#1E2D47] bg-[#0D1729]/95 backdrop-blur-md">
      <div className="flex h-16 w-full items-center justify-between gap-3 px-3 sm:px-5 lg:px-6">
        {/* Left Zone: Mobile Drawer Toggle + KivoSell Brand */}
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={onOpenMobileDrawer}
            aria-label="Open navigation menu"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#1E2D47] bg-[#101C32] text-[#CBD5E1] transition-colors hover:border-[#00C6E8]/50 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] lg:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onSelectOverview}
            aria-label="Go to KivoSell Merchant Web Portal Overview"
            className="flex min-w-0 items-center gap-2.5 rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8]"
          >
            <span className="shrink-0 scale-75 origin-left -mr-2">
              <KivoSellLogo size="md" showWordmark={false} />
            </span>
            <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0">
              Kivo
              <span className="bg-gradient-to-r from-[#38BDF8] to-[#00C6E8] bg-clip-text text-transparent">
                Sell
              </span>
            </span>
            <span
              className="hidden sm:inline text-[#1E2D47] select-none"
              aria-hidden="true"
            >
              /
            </span>
            <span className="hidden sm:inline text-xs font-medium text-[#94A3B8] whitespace-nowrap shrink-0">
              Merchant Web Portal
            </span>
          </button>
        </div>

        {/* Right Zone: View Store, Updates, Company Name, Profile */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Current Business Name */}
          <button
            type="button"
            onClick={onOpenCompanyProfile}
            title={`Manage profile for ${businessName}`}
            className="hidden md:inline-flex min-h-[40px] max-w-[200px] items-center gap-2 rounded-xl border border-[#1E2D47] bg-[#101C32] px-3 text-xs font-semibold text-white transition-colors hover:border-[#00C6E8]/50 hover:text-[#00C6E8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8]"
          >
            <Building2
              className="h-3.5 w-3.5 shrink-0 text-[#00C6E8]"
              aria-hidden="true"
            />
            <span className="truncate">{businessName}</span>
          </button>

          {/* View Store CTA */}
          <button
            type="button"
            onClick={onViewStore}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-3 sm:px-4 text-xs sm:text-sm font-semibold text-white shadow-[0_8px_22px_-8px_rgba(0,198,232,0.65)] transition-all hover:brightness-110 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] whitespace-nowrap shrink-0"
          >
            <Store className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>View Store</span>
          </button>

          {/* New Updates Notification Popover */}
          <div ref={updatesRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setIsProfileOpen(false);
                setIsUpdatesOpen((prev) => !prev);
              }}
              aria-label={`New Updates${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
              aria-expanded={isUpdatesOpen}
              className={`relative inline-flex h-10 w-10 sm:w-auto sm:px-3 items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] ${
                isUpdatesOpen
                  ? 'border-[#00C6E8]/60 bg-[#1261FF]/15 text-[#00C6E8]'
                  : 'border-[#1E2D47] bg-[#101C32] text-[#CBD5E1] hover:border-[#00C6E8]/40 hover:text-white'
              }`}
            >
              <Bell className="h-4 w-4 shrink-0 text-[#00C6E8]" aria-hidden="true" />
              <span className="hidden xl:inline whitespace-nowrap">
                New Updates
              </span>
              {unreadCount > 0 && (
                <span className="tabular-nums text-[11px] font-bold text-[#00C6E8]">
                  ({unreadCount})
                </span>
              )}
            </button>

            {isUpdatesOpen && (
              <div
                role="dialog"
                aria-label="New Updates"
                className="fixed left-4 right-4 top-[4.25rem] z-50 rounded-2xl border border-[#1E2D47] bg-[#0D1729] p-4 shadow-[0_24px_60px_-16px_rgba(2,6,23,0.95)] sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96"
              >
                <div className="flex items-center justify-between gap-2 border-b border-[#1E2D47] pb-3">
                  <div>
                    <h2 className="font-display text-sm font-bold text-white">
                      New Updates
                    </h2>
                    <p className="text-xs text-[#94A3B8]">
                      Product improvements for KivoSell Merchants
                    </p>
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={onMarkAllNotificationsRead}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-[#00C6E8] hover:bg-[#101C32]"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Mark read</span>
                    </button>
                  )}
                </div>

                {pendingInvites.length > 0 && (
                  <div className="mt-3 space-y-2 border-b border-[#1E2D47] pb-3">
                    <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#00C6E8]">
                      <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        Pending Team Invitations ({pendingInvites.length})
                      </span>
                    </p>
                    {pendingInvites.map((invite) => {
                      const isAccepting = acceptingInviteId === invite.id;
                      return (
                        <div
                          key={invite.id}
                          className="rounded-xl border border-[#00C6E8]/40 bg-[#101C32] p-3"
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
                              className="inline-flex min-h-[30px] shrink-0 items-center rounded-lg bg-[#1261FF] px-3 text-xs font-semibold text-white hover:bg-[#1D6BFF] disabled:opacity-50"
                            >
                              {isAccepting ? 'Accepting...' : 'Accept'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <ul className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-0.5">
                  {notifications.map((note) => (
                    <li key={note.id}>
                      <button
                        type="button"
                        onClick={() => onMarkNotificationRead(note.id)}
                        className={`w-full rounded-xl border p-3 text-left transition-colors ${
                          note.isRead
                            ? 'border-[#1E2D47] bg-[#091224]/70 text-[#94A3B8]'
                            : 'border-[#00C6E8]/35 bg-[#101C32] text-white'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-white">
                            {note.title}
                          </span>
                          <span className="shrink-0 text-[11px] tabular-nums text-[#94A3B8]">
                            {note.publishedAt}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
                          {note.summary}
                        </p>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* User Profile Menu */}
          <div ref={profileRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setIsUpdatesOpen(false);
                setIsProfileOpen((prev) => !prev);
              }}
              aria-label="Open user profile menu"
              aria-expanded={isProfileOpen}
              aria-haspopup="menu"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#1E2D47] bg-[#101C32] px-2.5 py-1.5 text-left transition-colors hover:border-[#00C6E8]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8]"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#1261FF] to-[#00C6E8] font-display text-xs font-bold text-white">
                {initials || 'KS'}
              </span>
              <span className="hidden sm:block max-w-[110px] truncate text-xs font-semibold text-white">
                {ownerDisplay}
              </span>
              <ChevronDown
                className="h-3.5 w-3.5 shrink-0 text-[#94A3B8]"
                aria-hidden="true"
              />
            </button>

            {isProfileOpen && (
              <div
                role="menu"
                aria-label="Merchant account menu"
                className="absolute right-0 top-full z-50 mt-2 w-64 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-[#1E2D47] bg-[#0D1729] p-1.5 shadow-[0_24px_60px_-16px_rgba(2,6,23,0.95)]"
              >
                <div className="border-b border-[#1E2D47] px-3 py-2.5">
                  <p className="truncate font-display text-sm font-bold text-white">
                    {businessName}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-[#94A3B8]">
                    {ownerDisplay}
                    {activeCompanyId !== null
                      ? ` · Company #${activeCompanyId}${activeRole ? ` (${activeRole})` : ''}`
                      : ''}
                    {merchantPhone ? ` · ${merchantPhone}` : ''}
                  </p>
                </div>

                {workspaces.length > 1 && (
                  <div className="border-b border-[#1E2D47] px-2 py-2">
                    <p className="px-1.5 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#94A3B8]">
                      Switch Company Workspace
                    </p>
                    <div className="space-y-1">
                      {workspaces.map((ws) => {
                        const isSelected = ws.companyId === activeCompanyId;
                        return (
                          <button
                            key={ws.companyId}
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setIsProfileOpen(false);
                              onSwitchWorkspace?.(ws.companyId);
                            }}
                            className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition-colors ${
                              isSelected
                                ? 'bg-[#1261FF]/20 text-white'
                                : 'text-[#CBD5E1] hover:bg-[#101C32] hover:text-white'
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="truncate font-semibold">
                                {ws.companyName}
                              </p>
                              <p className="text-[11px] text-[#94A3B8]">
                                Company #{ws.companyId} · {ws.role}
                              </p>
                            </div>
                            {isSelected && (
                              <Check
                                className="h-3.5 w-3.5 shrink-0 text-[#00C6E8]"
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="mt-1 flex flex-col gap-0.5">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsProfileOpen(false);
                      onOpenCompanyProfile();
                    }}
                    className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs sm:text-sm font-medium text-[#CBD5E1] transition-colors hover:bg-[#101C32] hover:text-white"
                  >
                    <User className="h-4 w-4 shrink-0 text-[#00C6E8]" aria-hidden="true" />
                    <span>Business Profile</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsProfileOpen(false);
                      onOpenAccountSettings();
                    }}
                    className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs sm:text-sm font-medium text-[#CBD5E1] transition-colors hover:bg-[#101C32] hover:text-white"
                  >
                    <Settings
                      className="h-4 w-4 shrink-0 text-[#00C6E8]"
                      aria-hidden="true"
                    />
                    <span>Account Settings</span>
                  </button>

                  {hasMobileDashboardReturn && onSwitchToMobileDashboard && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setIsProfileOpen(false);
                        onSwitchToMobileDashboard();
                      }}
                      className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs sm:text-sm font-medium text-[#00C6E8] transition-colors hover:bg-[#101C32]"
                    >
                      <Smartphone className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Back to Mobile Dashboard</span>
                    </button>
                  )}

                  {onSignOut && (
                    <>
                      <div className="my-1 border-t border-[#1E2D47]" />
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setIsProfileOpen(false);
                          onSignOut();
                        }}
                        className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs sm:text-sm font-medium text-rose-300 transition-colors hover:bg-rose-950/40 hover:text-rose-200"
                      >
                        {hasMobileDashboardReturn ? (
                          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                        ) : (
                          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                        )}
                        <span>
                          {hasMobileDashboardReturn ? 'Sign Out' : 'Exit Web Portal'}
                        </span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

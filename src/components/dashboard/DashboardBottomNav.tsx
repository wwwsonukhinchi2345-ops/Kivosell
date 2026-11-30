import {
  BookOpen,
  Gift,
  LayoutGrid,
  ShoppingBag,
  Store,
} from 'lucide-react';
import type { DashboardTabId } from '../../types/dashboard';

interface DashboardBottomNavProps {
  activeTab: DashboardTabId;
  onSelectTab: (tab: DashboardTabId) => void;
}

const NAV_ITEMS: Array<{
  id: DashboardTabId;
  label: string;
  icon: typeof BookOpen;
}> = [
  { id: 'learn', label: 'Learn', icon: BookOpen },
  { id: 'catalogues', label: 'Catalogues', icon: LayoutGrid },
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'store', label: 'Store', icon: Store },
  { id: 'referral', label: 'Referral', icon: Gift },
];

export function DashboardBottomNav({
  activeTab,
  onSelectTab,
}: DashboardBottomNavProps) {
  return (
    <nav
      aria-label="Primary dashboard navigation"
      className="pb-safe fixed bottom-0 left-0 right-0 z-40 border-t border-[#152544] bg-[#081020]/95 backdrop-blur-md"
    >
      <div className="mx-auto grid h-16 w-full max-w-5xl grid-cols-5 items-center px-1 sm:px-4">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex h-full min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl px-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] ${
                isActive
                  ? 'text-[#00C6E8]'
                  : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 h-[2.5px] w-8 rounded-full bg-gradient-to-r from-[#1261FF] to-[#00C6E8]"
                />
              )}
              <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="text-[11px] font-semibold tracking-tight whitespace-nowrap">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

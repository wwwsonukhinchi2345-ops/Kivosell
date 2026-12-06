import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  Contact,
  List,
  MoreVertical,
  Search,
  ThumbsDown,
  ThumbsUp,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { OrderCard } from '../components/orders/OrderCard';
import { OrdersActionSheet } from '../components/orders/OrdersActionSheet';
import { INITIAL_SAMPLE_ORDERS } from '../constants/sampleOrders';
import type {
  ContactPermissionState,
  OrderContact,
  OrderRecord,
  OrderStatus,
  OrderTabFilter,
} from '../types/orders';

interface OrdersPageProps {
  onBack: () => void;
}

interface NavigatorWithContacts extends Navigator {
  contacts?: {
    select: (
      properties: Array<'name' | 'tel'>,
      options?: { multiple?: boolean }
    ) => Promise<Array<{ name?: string[]; tel?: string[] }>>;
  };
}

const ORDER_STATUS_TABS: Array<{
  id: OrderTabFilter;
  label: string;
  icon: typeof List;
}> = [
  { id: 'all', label: 'All', icon: List },
  { id: 'confirmed', label: 'Confirmed', icon: Check },
  { id: 'accepted', label: 'Accepted', icon: ThumbsUp },
  { id: 'completed', label: 'Completed', icon: CheckCircle2 },
  { id: 'unconfirmed', label: 'Unconfirmed', icon: Clock },
  { id: 'rejected', label: 'Rejected', icon: ThumbsDown },
];

const STATUS_LABELS: Record<OrderStatus, string> = {
  unconfirmed: 'Unconfirmed',
  confirmed: 'Confirmed',
  accepted: 'Accepted',
  completed: 'Completed',
  rejected: 'Rejected',
};

export function OrdersPage({ onBack }: OrdersPageProps) {
  const [orders, setOrders] = useState<OrderRecord[]>(INITIAL_SAMPLE_ORDERS);
  const [activeStatusTab, setActiveStatusTab] =
    useState<OrderTabFilter>('all');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isActionSheetOpen, setIsActionSheetOpen] = useState(false);

  const [contactPermission, setContactPermission] =
    useState<ContactPermissionState>('prompt');
  const [contacts, setContacts] = useState<OrderContact[]>([]);
  const [selectedContactId, setSelectedContactId] = useState<string | null>(
    null
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => {
      setToastMessage(null);
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const statusCounts = useMemo(() => {
    const counts: Record<OrderTabFilter, number> = {
      all: orders.length,
      confirmed: 0,
      accepted: 0,
      completed: 0,
      unconfirmed: 0,
      rejected: 0,
    };

    for (const order of orders) {
      counts[order.status] += 1;
    }
    return counts;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    const digitsQuery = searchQuery.replace(/\D/g, '');
    const activeContact = contacts.find((c) => c.id === selectedContactId);

    return orders.filter((order) => {
      if (activeStatusTab !== 'all' && order.status !== activeStatusTab) {
        return false;
      }

      if (activeContact) {
        const contactDigits = activeContact.phone.replace(/\D/g, '');
        const orderDigits = order.customerPhone.replace(/\D/g, '');
        const matchesContact =
          order.customerName.toLowerCase() ===
            activeContact.name.toLowerCase() ||
          (contactDigits.length > 0 && orderDigits.includes(contactDigits));
        if (!matchesContact) return false;
      }

      if (!normalizedQuery) return true;

      const matchesName = order.customerName
        .toLowerCase()
        .includes(normalizedQuery);
      const matchesOrderId = order.orderNumber
        .toLowerCase()
        .includes(normalizedQuery);
      const matchesPhoneText = order.customerPhone
        .toLowerCase()
        .includes(normalizedQuery);
      const matchesPhoneDigits =
        digitsQuery.length > 0 &&
        order.customerPhone.replace(/\D/g, '').includes(digitsQuery);

      return (
        matchesName ||
        matchesOrderId ||
        matchesPhoneText ||
        matchesPhoneDigits
      );
    });
  }, [orders, activeStatusTab, searchQuery, contacts, selectedContactId]);

  const handleRequestContactsPermission = async () => {
    const nav = navigator as NavigatorWithContacts;

    if (nav.contacts && typeof nav.contacts.select === 'function') {
      try {
        const picked = await nav.contacts.select(['name', 'tel'], {
          multiple: true,
        });

        const parsed: OrderContact[] = picked
          .map((entry, idx) => ({
            id: `contact-${Date.now()}-${idx}`,
            name: entry.name?.[0]?.trim() || 'Unknown Contact',
            phone: entry.tel?.[0]?.trim() || '',
          }))
          .filter((c) => c.name || c.phone);

        setContactPermission('granted');
        setContacts(parsed);
        setToastMessage(
          parsed.length > 0
            ? `Loaded ${parsed.length} selected contact${parsed.length === 1 ? '' : 's'}.`
            : 'Contacts permission granted.'
        );
        return;
      } catch (err) {
        const errorName = err instanceof Error ? err.name : '';
        if (errorName === 'NotAllowedError' || errorName === 'AbortError') {
          setContactPermission('denied');
          setToastMessage(
            'Contacts permission was denied. Orders remain accessible.'
          );
          return;
        }
        // SecurityError (e.g., sandboxed iframe) or platform restriction
        setContactPermission('unsupported');
        setToastMessage(
          'Device contact picker is unavailable in this browser. Orders remain accessible.'
        );
        return;
      }
    }

    setContactPermission('unsupported');
    setToastMessage(
      'Contact access is not supported on this browser. Orders remain accessible.'
    );
  };

  const handleOrderStatusChange = (
    orderId: string,
    nextStatus: OrderStatus
  ) => {
    let updatedOrderNumber = '';
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId) return order;
        updatedOrderNumber = order.orderNumber;
        return { ...order, status: nextStatus };
      })
    );

    if (updatedOrderNumber) {
      setToastMessage(
        `Order #${updatedOrderNumber} updated to ${STATUS_LABELS[nextStatus]}.`
      );
    }
  };

  return (
    <div className="relative flex min-h-dvh w-full flex-col overflow-x-hidden bg-[#050B18] text-white">
      {/* Subtle KivoSell dark navy & blue-cyan ambient glow */}
      <div
        className="pointer-events-none fixed inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <div className="absolute -top-44 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-gradient-to-b from-[#1261FF]/14 via-[#00C6E8]/8 to-transparent blur-3xl" />
      </div>

      {/* 1. Top Header + Status Tabs */}
      <header className="pt-safe sticky top-0 z-30 border-b border-[#152544] bg-[#081020]/95 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6 sm:py-3">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to Dashboard"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[#CBD5E1] transition-colors hover:bg-[#12203A] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8]"
            >
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </button>

            <div className="min-w-0 flex-1">
              <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight text-white truncate">
                All Orders
              </h1>
              <p className="text-xs font-medium tabular-nums text-[#94A3B8]">
                {filteredOrders.length}{' '}
                {filteredOrders.length === 1 ? 'order' : 'orders'}
              </p>
            </div>
          </div>

          {/* Search Icon + Three-Dot Overflow Menu */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                setIsSearchOpen((prev) => {
                  if (prev) setSearchQuery('');
                  return !prev;
                });
              }}
              aria-label={isSearchOpen ? 'Close search' : 'Search orders'}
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

            <button
              type="button"
              onClick={() => setIsActionSheetOpen(true)}
              aria-label="Order options menu"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-[#94A3B8] transition-colors hover:bg-[#12203A] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8]"
            >
              <MoreVertical className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* 7. Search Input Bar */}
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
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search by customer name, phone or Order ID..."
                autoFocus
                className="h-11 w-full rounded-xl border border-[#1B2E52] bg-[#0D1729] pl-10 pr-9 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2 inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#94A3B8] hover:text-white"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* 2. Horizontally Scrollable Order Status Tabs */}
        <div className="mx-auto w-full max-w-5xl border-t border-[#132240]">
          <div
            role="tablist"
            aria-label="Order status filters"
            className="flex items-center overflow-x-auto px-2 sm:px-4"
          >
            {ORDER_STATUS_TABS.map((tab) => {
              const Icon = tab.icon;
              const isSelected = activeStatusTab === tab.id;
              const count = statusCounts[tab.id];

              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveStatusTab(tab.id)}
                  className={`relative flex min-h-[48px] shrink-0 items-center gap-2 border-b-2 px-3.5 py-2.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#00C6E8] ${
                    isSelected
                      ? 'border-[#00C6E8] text-[#00C6E8]'
                      : 'border-transparent text-[#94A3B8] hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[11px] tabular-nums ${
                      isSelected
                        ? 'bg-[#00C6E8]/15 text-[#00C6E8]'
                        : 'bg-[#101C33] text-[#94A3B8]'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 pt-4 pb-28 sm:px-6">
        {/* 3. Contact Permission Notice */}
        {contactPermission === 'prompt' && (
          <section
            aria-label="Contacts permission notice"
            className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#1B2E52] bg-[#0D1729]/95 px-4 py-3.5 shadow-[0_10px_28px_-14px_rgba(2,8,23,0.85)]"
          >
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#1261FF]/20 to-[#00C6E8]/15 text-[#00C6E8]">
                <Contact className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="text-xs sm:text-sm font-medium text-[#E2E8F0]">
                Contacts permission required to show contacts
              </p>
            </div>

            <button
              type="button"
              onClick={handleRequestContactsPermission}
              className="inline-flex min-h-[38px] shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-4 text-xs sm:text-sm font-bold text-white shadow-[0_6px_18px_-6px_rgba(0,198,232,0.55)] transition-[filter,transform] hover:brightness-110 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 whitespace-nowrap"
            >
              Allow
            </button>
          </section>
        )}

        {(contactPermission === 'denied' ||
          contactPermission === 'unsupported') && (
          <section
            aria-label="Contacts permission status"
            className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#1E355E] bg-[#0D1729]/85 px-4 py-3 text-xs sm:text-sm text-[#94A3B8]"
          >
            <span className="min-w-0 flex-1">
              {contactPermission === 'denied'
                ? 'Contacts permission denied. Orders remain accessible below.'
                : 'Device contact access is unavailable on this browser. Orders remain accessible below.'}
            </span>
            <button
              type="button"
              onClick={handleRequestContactsPermission}
              className="shrink-0 text-xs font-semibold text-[#00C6E8] hover:text-cyan-300"
            >
              Try Again
            </button>
          </section>
        )}

        {contactPermission === 'granted' && contacts.length > 0 && (
          <section
            aria-label="Selected contacts filter"
            className="mb-4 rounded-2xl border border-[#1B2E52] bg-[#0D1729]/95 p-3.5"
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#00C6E8]">
                Contacts ({contacts.length})
              </p>
              {selectedContactId && (
                <button
                  type="button"
                  onClick={() => setSelectedContactId(null)}
                  className="text-xs font-semibold text-[#94A3B8] hover:text-white"
                >
                  Clear Contact Filter
                </button>
              )}
            </div>
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {contacts.map((contact) => {
                const isSelected = selectedContactId === contact.id;
                return (
                  <button
                    key={contact.id}
                    type="button"
                    onClick={() =>
                      setSelectedContactId(isSelected ? null : contact.id)
                    }
                    className={`shrink-0 rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                      isSelected
                        ? 'border-[#00C6E8] bg-[#122446] text-white'
                        : 'border-[#1E355E] bg-[#081020] text-[#CBD5E1] hover:border-[#2C4B84]'
                    }`}
                  >
                    <p className="font-semibold">{contact.name}</p>
                    {contact.phone && (
                      <p className="tabular-nums text-[11px] text-[#94A3B8]">
                        {contact.phone}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* 4. Order List OR 6. Centered Empty State */}
        {filteredOrders.length > 0 ? (
          <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
            {filteredOrders.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                onChangeStatus={handleOrderStatusChange}
              />
            ))}
          </div>
        ) : (
          <section
            aria-label="Empty orders state"
            className="flex flex-1 flex-col items-center justify-center py-16 text-center"
          >
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#1B2E52] bg-[#0D1729] text-[#00C6E8] shadow-[0_14px_36px_-16px_rgba(0,198,232,0.3)]">
              <ClipboardList className="h-8 w-8" aria-hidden="true" />
            </div>
            <h2 className="mt-4 font-display text-lg sm:text-xl font-bold text-white">
              No orders
            </h2>
            <p className="mt-1 max-w-xs text-xs sm:text-sm text-[#94A3B8]">
              {searchQuery.trim()
                ? 'No orders matched your search criteria.'
                : activeStatusTab === 'all'
                  ? 'Customer orders will appear here when buyers place an order.'
                  : `There are currently no ${activeStatusTab} orders.`}
            </p>
          </section>
        )}
      </main>

      {toastMessage && (() => {
        const isError = /unable|could not|failed|failure|error|cannot|not found|please enter|invalid|denied/i.test(toastMessage);
        return (
          <div
            role={isError ? 'alert' : 'status'}
            aria-live={isError ? 'assertive' : 'polite'}
            className={`fixed bottom-20 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs font-medium text-white shadow-2xl backdrop-blur-md sm:text-sm ${isError ? 'border-rose-400/50 bg-[#25111A]/95' : 'border-emerald-400/45 bg-[#0D211D]/95'}`}
          >
            <span className="flex min-w-0 flex-1 items-center gap-2">
              {isError ? <AlertCircle className="h-5 w-5 shrink-0 text-rose-300" aria-hidden="true" /> : <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-300" aria-hidden="true" />}
              <span>{toastMessage}</span>
            </span>
            <button type="button" onClick={() => setToastMessage(null)} aria-label="Dismiss notification" className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#94A3B8] hover:text-white">
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        );
      })()}
      {/* 8. Three-Dot Menu Bottom Sheet */}
      <OrdersActionSheet
        isOpen={isActionSheetOpen}
        onClose={() => setIsActionSheetOpen(false)}
        onSelectContacts={handleRequestContactsPermission}
      />
    </div>
  );
}

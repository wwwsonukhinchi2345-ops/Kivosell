import {
  ArrowUpDown,
  Check,
  CheckCircle2,
  CheckSquare,
  CreditCard,
  Download,
  Eye,
  FileText,
  ListChecks,
  MoreVertical,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  ShoppingBag,
  Square,
  ThumbsDown,
  ThumbsUp,
  Clock,
  X,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type {
  Order,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Product,
} from '../../../types/portal';
import {
  ORDER_STATUS_STYLE_META,
  PAYMENT_STATUS_LIST,
  PAYMENT_STATUS_STYLE_META,
  VALID_ORDER_TRANSITIONS,
  downloadOrdersCsv,
  formatOrderDateTime,
} from '../../../utils/orderStorage';
import { formatMoney } from '../../payments/paymentUtils';
import { CreateManualOrderModal } from './CreateManualOrderModal';
import { OrderDetailsView } from './OrderDetailsView';
import { OrderInvoiceModal } from './OrderInvoiceModal';
import {
  MerchantNoteModal,
  OrderTransitionConfirmModal,
  UpdatePaymentModal,
} from './OrderStatusModals';

export type OrderSortOption =
  | 'newest'
  | 'oldest'
  | 'highest-value'
  | 'lowest-value';

export type OrderDatePreset = 'all' | 'today' | '7d' | '30d' | 'custom';

interface PortalOrdersWorkspaceProps {
  businessName: string;
  orders: Order[];
  products: Product[];
  activeSubNavId: string;
  externalInspectOrderId?: string | null;
  onClearExternalInspect?: () => void;
  onSelectStatusSubNav: (subId: string) => void;
  onTransitionOrders: (
    orderIds: string[],
    nextStatus: OrderStatus,
    rejectionReason?: string
  ) => void;
  onUpdateOrderPayment: (
    orderId: string,
    paymentStatus: PaymentStatus,
    paymentMethod: PaymentMethod
  ) => void;
  onUpdateMerchantNote: (orderId: string, note: string) => void;
  onCreateManualOrder: (order: Order) => void;
  onRefreshOrders: () => void;
  onNotify: (message: string) => void;
}

const ORDER_TABS: Array<{
  subId: string;
  status: 'All' | OrderStatus;
  label: string;
  emptyText: string;
  icon: typeof ListChecks;
}> = [
  {
    subId: 'orders-all',
    status: 'All',
    label: 'All Orders',
    emptyText: 'No orders received yet.',
    icon: ListChecks,
  },
  {
    subId: 'orders-confirmed',
    status: 'Confirmed',
    label: 'Confirmed',
    emptyText: 'No confirmed orders.',
    icon: CheckCircle2,
  },
  {
    subId: 'orders-accepted',
    status: 'Accepted',
    label: 'Accepted',
    emptyText: 'No accepted orders.',
    icon: ThumbsUp,
  },
  {
    subId: 'orders-completed',
    status: 'Completed',
    label: 'Completed',
    emptyText: 'No completed orders.',
    icon: CheckSquare,
  },
  {
    subId: 'orders-unconfirmed',
    status: 'Unconfirmed',
    label: 'Unconfirmed',
    emptyText: 'No pending orders.',
    icon: Clock,
  },
  {
    subId: 'orders-rejected',
    status: 'Rejected',
    label: 'Rejected',
    emptyText: 'No rejected orders.',
    icon: ThumbsDown,
  },
];

export function PortalOrdersWorkspace({
  businessName,
  orders,
  products,
  activeSubNavId,
  externalInspectOrderId,
  onClearExternalInspect,
  onSelectStatusSubNav,
  onTransitionOrders,
  onUpdateOrderPayment,
  onUpdateMerchantNote,
  onCreateManualOrder,
  onRefreshOrders,
  onNotify,
}: PortalOrdersWorkspaceProps) {
  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [paymentFilter, setPaymentFilter] = useState<'all' | PaymentStatus>(
    'all'
  );
  const [datePreset, setDatePreset] = useState<OrderDatePreset>('all');
  const [customFromDate, setCustomFromDate] = useState('');
  const [customToDate, setCustomToDate] = useState('');
  const [minAmount, setMinAmount] = useState('');
  const [maxAmount, setMaxAmount] = useState('');
  const [productNameFilter, setProductNameFilter] = useState('');
  const [sortBy, setSortBy] = useState<OrderSortOption>('newest');

  // Active detail view
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  // Selection / Bulk Actions
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Row dropdown & Modals
  const [openMenuOrderId, setOpenMenuOrderId] = useState<string | null>(null);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);
  const [transitionModal, setTransitionModal] = useState<{
    targetStatus: OrderStatus | null;
    orders: Order[];
  }>({ targetStatus: null, orders: [] });
  const [paymentModalOrder, setPaymentModalOrder] = useState<Order | null>(
    null
  );
  const [noteModalOrder, setNoteModalOrder] = useState<Order | null>(null);
  const [invoiceOrders, setInvoiceOrders] = useState<Order[]>([]);
  const [isCreateManualOpen, setIsCreateManualOpen] = useState(false);

  useEffect(() => {
    if (externalInspectOrderId) {
      const exists = orders.some((o) => o.id === externalInspectOrderId);
      if (exists) {
        setSelectedOrderId(externalInspectOrderId);
      }
      onClearExternalInspect?.();
    }
  }, [externalInspectOrderId, orders, onClearExternalInspect]);

  useEffect(() => {
    const idSet = new Set(orders.map((o) => o.id));
    setSelectedIds((prev) => prev.filter((id) => idSet.has(id)));
    setSelectedOrderId((prev) => (prev && idSet.has(prev) ? prev : null));
  }, [orders]);

  useEffect(() => {
    if (!openMenuOrderId) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target as Node)
      ) {
        setOpenMenuOrderId(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenuOrderId(null);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [openMenuOrderId]);

  const activeTab = useMemo(
    () => ORDER_TABS.find((t) => t.subId === activeSubNavId) ?? ORDER_TABS[0],
    [activeSubNavId]
  );

  // Summary metrics updated dynamically from current orders array
  const summaryStats = useMemo(() => {
    const counts: Record<OrderStatus, number> = {
      Unconfirmed: 0,
      Confirmed: 0,
      Accepted: 0,
      Completed: 0,
      Rejected: 0,
    };
    let totalOrderValue = 0;

    for (const o of orders) {
      counts[o.orderStatus] += 1;
      if (o.orderStatus !== 'Rejected') {
        totalOrderValue += o.grandTotal;
      }
    }

    return {
      total: orders.length,
      counts,
      totalOrderValue,
    };
  }, [orders]);

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    paymentFilter !== 'all' ||
    datePreset !== 'all' ||
    Boolean(minAmount.trim()) ||
    Boolean(maxAmount.trim()) ||
    Boolean(productNameFilter.trim());

  const handleResetFilters = () => {
    setSearchQuery('');
    setPaymentFilter('all');
    setDatePreset('all');
    setCustomFromDate('');
    setCustomToDate('');
    setMinAmount('');
    setMaxAmount('');
    setProductNameFilter('');
  };

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const prodQ = productNameFilter.trim().toLowerCase();
    const minVal = minAmount.trim() ? Number.parseFloat(minAmount) : null;
    const maxVal = maxAmount.trim() ? Number.parseFloat(maxAmount) : null;

    const now = new Date();
    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    ).getTime();

    const list = orders.filter((order) => {
      // Tab status filter
      if (
        activeTab.status !== 'All' &&
        order.orderStatus !== activeTab.status
      ) {
        return false;
      }

      // Payment status filter
      if (paymentFilter !== 'all' && order.paymentStatus !== paymentFilter) {
        return false;
      }

      // Date range filter
      const orderTime = new Date(order.orderDate).getTime();
      if (datePreset === 'today' && orderTime < startOfToday) {
        return false;
      }
      if (
        datePreset === '7d' &&
        orderTime < now.getTime() - 7 * 24 * 3600 * 1000
      ) {
        return false;
      }
      if (
        datePreset === '30d' &&
        orderTime < now.getTime() - 30 * 24 * 3600 * 1000
      ) {
        return false;
      }
      if (datePreset === 'custom') {
        if (customFromDate) {
          const fromMs = new Date(`${customFromDate}T00:00:00`).getTime();
          if (orderTime < fromMs) return false;
        }
        if (customToDate) {
          const toMs = new Date(`${customToDate}T23:59:59.999`).getTime();
          if (orderTime > toMs) return false;
        }
      }

      // Amount filter
      if (minVal !== null && Number.isFinite(minVal) && order.grandTotal < minVal) {
        return false;
      }
      if (maxVal !== null && Number.isFinite(maxVal) && order.grandTotal > maxVal) {
        return false;
      }

      // Specific product name filter
      if (prodQ) {
        const hasProd = order.items.some((item) =>
          item.name.toLowerCase().includes(prodQ)
        );
        if (!hasProd) return false;
      }

      // Global search (Order ID, Customer Name, Mobile Number, Product Name)
      if (q) {
        const matchesOrderId = order.orderNumber.toLowerCase().includes(q);
        const matchesCust =
          order.customer.name.toLowerCase().includes(q) ||
          (order.customer.businessName ?? '').toLowerCase().includes(q);
        const matchesPhone = order.customer.phone
          .replace(/\s+/g, '')
          .toLowerCase()
          .includes(q.replace(/\s+/g, ''));
        const matchesProd = order.items.some((item) =>
          item.name.toLowerCase().includes(q)
        );
        if (
          !matchesOrderId &&
          !matchesCust &&
          !matchesPhone &&
          !matchesProd
        ) {
          return false;
        }
      }

      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'oldest':
          return a.orderDate.localeCompare(b.orderDate);
        case 'highest-value':
          return b.grandTotal - a.grandTotal;
        case 'lowest-value':
          return a.grandTotal - b.grandTotal;
        case 'newest':
        default:
          return b.orderDate.localeCompare(a.orderDate);
      }
    });
  }, [
    orders,
    activeTab.status,
    paymentFilter,
    datePreset,
    customFromDate,
    customToDate,
    minAmount,
    maxAmount,
    productNameFilter,
    searchQuery,
    sortBy,
  ]);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const selectedOrders = useMemo(
    () => orders.filter((o) => selectedSet.has(o.id)),
    [orders, selectedSet]
  );

  // Valid transition eligibility subsets for bulk operations
  const bulkConfirmEligible = useMemo(
    () =>
      selectedOrders.filter((o) =>
        VALID_ORDER_TRANSITIONS[o.orderStatus]?.includes('Confirmed')
      ),
    [selectedOrders]
  );
  const bulkAcceptEligible = useMemo(
    () =>
      selectedOrders.filter((o) =>
        VALID_ORDER_TRANSITIONS[o.orderStatus]?.includes('Accepted')
      ),
    [selectedOrders]
  );

  const areAllFilteredSelected =
    filteredOrders.length > 0 &&
    filteredOrders.every((o) => selectedSet.has(o.id));

  const toggleOrderSelection = (orderId: string) => {
    setSelectedIds((prev) =>
      prev.includes(orderId)
        ? prev.filter((id) => id !== orderId)
        : [...prev, orderId]
    );
  };

  const handleSelectAllFiltered = () => {
    setIsSelectionMode(true);
    if (areAllFilteredSelected) {
      const visibleIds = new Set(filteredOrders.map((o) => o.id));
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.has(id)));
      return;
    }
    setSelectedIds((prev) => {
      const merged = new Set(prev);
      for (const o of filteredOrders) merged.add(o.id);
      return Array.from(merged);
    });
  };

  const handleDeselectAll = () => {
    setSelectedIds([]);
    setIsSelectionMode(false);
  };

  // Details Screen
  const activeDetailOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) ?? null,
    [orders, selectedOrderId]
  );

  if (activeDetailOrder) {
    return (
      <>
        <OrderDetailsView
          order={activeDetailOrder}
          onBack={() => setSelectedOrderId(null)}
          onRequestStatusChange={(ord, nextStatus) =>
            setTransitionModal({ targetStatus: nextStatus, orders: [ord] })
          }
          onOpenUpdatePayment={(ord) => setPaymentModalOrder(ord)}
          onOpenEditNote={(ord) => setNoteModalOrder(ord)}
          onOpenInvoice={(ord) => setInvoiceOrders([ord])}
          onNotify={onNotify}
        />

        <OrderTransitionConfirmModal
          targetStatus={transitionModal.targetStatus}
          orders={transitionModal.orders}
          onClose={() => setTransitionModal({ targetStatus: null, orders: [] })}
          onConfirm={(reason) => {
            if (!transitionModal.targetStatus) return;
            onTransitionOrders(
              transitionModal.orders.map((o) => o.id),
              transitionModal.targetStatus,
              reason
            );
            setTransitionModal({ targetStatus: null, orders: [] });
          }}
        />

        <UpdatePaymentModal
          order={paymentModalOrder}
          onClose={() => setPaymentModalOrder(null)}
          onSavePayment={(orderId, pStatus, pMethod) => {
            onUpdateOrderPayment(orderId, pStatus, pMethod);
            setPaymentModalOrder(null);
          }}
        />

        <MerchantNoteModal
          order={noteModalOrder}
          onClose={() => setNoteModalOrder(null)}
          onSaveNote={(orderId, note) => {
            onUpdateMerchantNote(orderId, note);
            setNoteModalOrder(null);
          }}
        />

        <OrderInvoiceModal
          orders={invoiceOrders}
          businessName={businessName}
          onClose={() => setInvoiceOrders([])}
          onNotify={onNotify}
        />
      </>
    );
  }

  const renderOrderActionMenu = (order: Order) => {
    const validNext = VALID_ORDER_TRANSITIONS[order.orderStatus] ?? [];
    return (
      <div
        role="menu"
        aria-label={`Actions for Order #${order.orderNumber}`}
        className="absolute right-0 top-full z-40 mt-1.5 w-56 rounded-2xl border border-[#1E2D47] bg-[#0D1729] p-1.5 shadow-[0_24px_60px_-14px_rgba(2,6,23,0.95)]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            setOpenMenuOrderId(null);
            setSelectedOrderId(order.id);
          }}
          className="flex min-h-[36px] w-full items-center gap-2.5 rounded-xl px-3 py-1.5 text-left text-xs font-medium text-white hover:bg-[#101C32] hover:text-[#00C6E8]"
        >
          <Eye className="h-3.5 w-3.5 text-[#00C6E8]" aria-hidden="true" />
          <span>View Order</span>
        </button>

        {validNext.includes('Confirmed') && (
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpenMenuOrderId(null);
              setTransitionModal({ targetStatus: 'Confirmed', orders: [order] });
            }}
            className="flex min-h-[36px] w-full items-center gap-2.5 rounded-xl px-3 py-1.5 text-left text-xs font-medium text-white hover:bg-[#101C32] hover:text-[#00C6E8]"
          >
            <CheckCircle2 className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
            <span>Confirm Order</span>
          </button>
        )}

        {validNext.includes('Accepted') && (
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpenMenuOrderId(null);
              setTransitionModal({ targetStatus: 'Accepted', orders: [order] });
            }}
            className="flex min-h-[36px] w-full items-center gap-2.5 rounded-xl px-3 py-1.5 text-left text-xs font-medium text-white hover:bg-[#101C32] hover:text-[#00C6E8]"
          >
            <ThumbsUp className="h-3.5 w-3.5 text-purple-400" aria-hidden="true" />
            <span>Accept Order</span>
          </button>
        )}

        {validNext.includes('Completed') && (
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpenMenuOrderId(null);
              setTransitionModal({ targetStatus: 'Completed', orders: [order] });
            }}
            className="flex min-h-[36px] w-full items-center gap-2.5 rounded-xl px-3 py-1.5 text-left text-xs font-medium text-white hover:bg-[#101C32] hover:text-emerald-300"
          >
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            <span>Mark Completed</span>
          </button>
        )}

        {validNext.includes('Rejected') && (
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpenMenuOrderId(null);
              setTransitionModal({ targetStatus: 'Rejected', orders: [order] });
            }}
            className="flex min-h-[36px] w-full items-center gap-2.5 rounded-xl px-3 py-1.5 text-left text-xs font-medium text-rose-300 hover:bg-rose-950/45"
          >
            <XCircle className="h-3.5 w-3.5 text-rose-400" aria-hidden="true" />
            <span>Reject Order</span>
          </button>
        )}

        <div className="my-1 border-t border-[#1E2D47]" />

        <button
          type="button"
          role="menuitem"
          onClick={() => {
            setOpenMenuOrderId(null);
            setPaymentModalOrder(order);
          }}
          className="flex min-h-[36px] w-full items-center gap-2.5 rounded-xl px-3 py-1.5 text-left text-xs font-medium text-white hover:bg-[#101C32] hover:text-[#00C6E8]"
        >
          <CreditCard className="h-3.5 w-3.5 text-[#00C6E8]" aria-hidden="true" />
          <span>Update Payment Status</span>
        </button>

        <button
          type="button"
          role="menuitem"
          onClick={() => {
            setOpenMenuOrderId(null);
            setNoteModalOrder(order);
          }}
          className="flex min-h-[36px] w-full items-center gap-2.5 rounded-xl px-3 py-1.5 text-left text-xs font-medium text-white hover:bg-[#101C32] hover:text-[#00C6E8]"
        >
          <FileText className="h-3.5 w-3.5 text-[#00C6E8]" aria-hidden="true" />
          <span>Add Merchant Note</span>
        </button>

        <button
          type="button"
          role="menuitem"
          onClick={() => {
            setOpenMenuOrderId(null);
            setInvoiceOrders([order]);
          }}
          className="flex min-h-[36px] w-full items-center gap-2.5 rounded-xl px-3 py-1.5 text-left text-xs font-medium text-white hover:bg-[#101C32] hover:text-[#00C6E8]"
        >
          <Printer className="h-3.5 w-3.5 text-[#00C6E8]" aria-hidden="true" />
          <span>Print / Download Invoice</span>
        </button>
      </div>
    );
  };

  const showCheckboxes = isSelectionMode || selectedIds.length > 0;
  const tabCounts: Record<'All' | OrderStatus, number> = {
    All: summaryStats.total,
    Unconfirmed: summaryStats.counts.Unconfirmed,
    Confirmed: summaryStats.counts.Confirmed,
    Accepted: summaryStats.counts.Accepted,
    Completed: summaryStats.counts.Completed,
    Rejected: summaryStats.counts.Rejected,
  };

  const ordersMatchingActiveTabCount = tabCounts[activeTab.status];

  return (
    <div className="space-y-5">
      {/* Top Toolbar */}
      <section
        aria-label="Orders workspace toolbar"
        className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-4 sm:p-5"
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#94A3B8]">
              <span>Merchant Web Portal</span>
              <span className="mx-1.5" aria-hidden="true">
                /
              </span>
              <span className="text-[#00C6E8]">{activeTab.label}</span>
            </p>
            <div className="mt-1 flex flex-wrap items-baseline gap-2.5">
              <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white">
                Orders
              </h1>
              <span className="text-xs sm:text-sm font-medium tabular-nums text-[#94A3B8]">
                {filteredOrders.length}{' '}
                {filteredOrders.length === 1 ? 'order' : 'orders'}
                {filteredOrders.length !== orders.length &&
                  ` of ${orders.length} total`}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onRefreshOrders}
              aria-label="Refresh orders"
              title="Refresh orders"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#1E2D47] bg-[#0D1729] text-[#CBD5E1] hover:border-[#00C6E8]/50 hover:text-[#00C6E8]"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
            </button>

            {orders.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    if (showCheckboxes) {
                      handleDeselectAll();
                    } else {
                      setIsSelectionMode(true);
                    }
                  }}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold whitespace-nowrap ${
                    showCheckboxes
                      ? 'border-[#00C6E8] bg-[#1261FF]/20 text-[#00C6E8]'
                      : 'border-[#1E2D47] bg-[#0D1729] text-[#CBD5E1] hover:border-[#00C6E8]/50 hover:text-white'
                  }`}
                >
                  <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{showCheckboxes ? 'Exit Select' : 'Select'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleSelectAllFiltered}
                  className="inline-flex min-h-[40px] items-center rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-xs font-semibold text-[#CBD5E1] hover:border-[#00C6E8]/50 hover:text-white whitespace-nowrap"
                >
                  {areAllFilteredSelected ? 'Deselect All' : 'Select All'}
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setIsCreateManualOpen(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-4 text-xs sm:text-sm font-semibold text-white shadow-[0_8px_22px_-8px_rgba(0,198,232,0.55)] hover:brightness-110 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Create Order</span>
            </button>
          </div>
        </div>

        {/* 6 Order Status Tabs with Live Counts & Active Underline */}
        <div
          role="tablist"
          aria-label="Order status tabs"
          className="mt-4 flex items-center gap-1 overflow-x-auto border-b border-[#1E2D47] no-scrollbar"
        >
          {ORDER_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = tab.subId === activeTab.subId;
            return (
              <button
                key={tab.subId}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectStatusSubNav(tab.subId)}
                className={`relative inline-flex min-h-[42px] shrink-0 items-center gap-2 border-b-2 px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'border-[#00C6E8] text-[#00C6E8]'
                    : 'border-transparent text-[#94A3B8] hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
                <span
                  className={`tabular-nums text-[11px] font-bold ${
                    active ? 'text-white' : 'text-[#64748B]'
                  }`}
                >
                  ({tabCounts[tab.status]})
                </span>
              </button>
            );
          })}
        </div>

        {/* Search, Date Range, Payment Status, Amount, Product & Sort Controls */}
        <div className="mt-4 space-y-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by Order ID, customer, mobile, or product..."
                aria-label="Search orders"
                className="h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] pl-10 pr-8 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[#94A3B8] hover:text-white"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="inline-flex min-h-[38px] items-center rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-xs font-semibold text-[#CBD5E1] hover:text-white"
                >
                  Clear Search
                </button>
              )}
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-xs font-semibold text-[#00C6E8] hover:border-[#00C6E8]/50"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset Filters</span>
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Date Preset */}
            <select
              value={datePreset}
              onChange={(e) => setDatePreset(e.target.value as OrderDatePreset)}
              aria-label="Filter by date range"
              className="h-10 rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs font-semibold text-white focus:border-[#00C6E8] focus:outline-none"
            >
              <option value="all">Date: All Time</option>
              <option value="today">Date: Today</option>
              <option value="7d">Date: Last 7 Days</option>
              <option value="30d">Date: Last 30 Days</option>
              <option value="custom">Date: Custom Range</option>
            </select>

            {datePreset === 'custom' && (
              <div className="flex items-center gap-1.5">
                <input
                  type="date"
                  value={customFromDate}
                  onChange={(e) => setCustomFromDate(e.target.value)}
                  aria-label="From date"
                  className="h-10 rounded-xl border border-[#1E2D47] bg-[#050B18] px-2.5 text-xs text-white focus:border-[#00C6E8] focus:outline-none"
                />
                <span className="text-xs text-[#64748B]">to</span>
                <input
                  type="date"
                  value={customToDate}
                  onChange={(e) => setCustomToDate(e.target.value)}
                  aria-label="To date"
                  className="h-10 rounded-xl border border-[#1E2D47] bg-[#050B18] px-2.5 text-xs text-white focus:border-[#00C6E8] focus:outline-none"
                />
              </div>
            )}

            {/* Payment Status Filter */}
            <select
              value={paymentFilter}
              onChange={(e) =>
                setPaymentFilter(e.target.value as 'all' | PaymentStatus)
              }
              aria-label="Filter by payment status"
              className="h-10 rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs font-semibold text-white focus:border-[#00C6E8] focus:outline-none"
            >
              <option value="all">Payment: All Statuses</option>
              {PAYMENT_STATUS_LIST.map((ps) => (
                <option key={ps} value={ps}>
                  Payment: {ps}
                </option>
              ))}
            </select>

            {/* Order Amount Range */}
            <div className="flex h-10 items-center gap-1.5 rounded-xl border border-[#1E2D47] bg-[#050B18] px-2.5">
              <span className="text-[11px] font-semibold text-[#94A3B8]">₹</span>
              <input
                type="number"
                min="0"
                value={minAmount}
                onChange={(e) => setMinAmount(e.target.value)}
                placeholder="Min"
                aria-label="Minimum order amount"
                className="w-16 bg-transparent text-xs tabular-nums text-white placeholder:text-slate-500 focus:outline-none"
              />
              <span className="text-xs text-[#64748B]">–</span>
              <input
                type="number"
                min="0"
                value={maxAmount}
                onChange={(e) => setMaxAmount(e.target.value)}
                placeholder="Max"
                aria-label="Maximum order amount"
                className="w-16 bg-transparent text-xs tabular-nums text-white placeholder:text-slate-500 focus:outline-none"
              />
            </div>

            {/* Product Filter */}
            <input
              type="text"
              value={productNameFilter}
              onChange={(e) => setProductNameFilter(e.target.value)}
              placeholder="Filter by product..."
              aria-label="Filter by product name"
              className="h-10 w-40 rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
            />

            {/* Sort Dropdown */}
            <div className="relative flex items-center ml-auto">
              <ArrowUpDown
                className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[#00C6E8]"
                aria-hidden="true"
              />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as OrderSortOption)}
                aria-label="Sort orders"
                className="h-10 rounded-xl border border-[#1E2D47] bg-[#050B18] pl-8 pr-3 text-xs font-semibold text-white focus:border-[#00C6E8] focus:outline-none"
              >
                <option value="newest">Sort: Newest First</option>
                <option value="oldest">Sort: Oldest First</option>
                <option value="highest-value">Sort: Highest Order Value</option>
                <option value="lowest-value">Sort: Lowest Order Value</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* 7 Order Summary Cards (Displayed at top of All Orders, live-synced) */}
      {activeTab.status === 'All' && (
        <section
          aria-label="Order status summary metrics"
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7"
        >
          {[
            {
              subId: 'orders-all',
              label: 'Total Orders',
              value: String(summaryStats.total),
              tone: 'text-white',
            },
            {
              subId: 'orders-unconfirmed',
              label: 'Unconfirmed',
              value: String(summaryStats.counts.Unconfirmed),
              tone: 'text-amber-300',
            },
            {
              subId: 'orders-confirmed',
              label: 'Confirmed',
              value: String(summaryStats.counts.Confirmed),
              tone: 'text-sky-300',
            },
            {
              subId: 'orders-accepted',
              label: 'Accepted',
              value: String(summaryStats.counts.Accepted),
              tone: 'text-purple-300',
            },
            {
              subId: 'orders-completed',
              label: 'Completed',
              value: String(summaryStats.counts.Completed),
              tone: 'text-emerald-400',
            },
            {
              subId: 'orders-rejected',
              label: 'Rejected',
              value: String(summaryStats.counts.Rejected),
              tone: 'text-rose-400',
            },
            {
              subId: 'orders-all',
              label: 'Total Order Value',
              value: formatMoney(summaryStats.totalOrderValue, 'INR'),
              tone: 'text-[#00C6E8]',
            },
          ].map((card) => (
            <button
              key={card.label}
              type="button"
              onClick={() => onSelectStatusSubNav(card.subId)}
              className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-3.5 text-left transition-colors hover:border-[#00C6E8]/45"
            >
              <p className="text-[11px] font-medium text-[#94A3B8] truncate">
                {card.label}
              </p>
              <p
                className={`mt-1.5 font-display text-lg sm:text-xl font-bold tabular-nums truncate ${card.tone}`}
              >
                {card.value}
              </p>
            </button>
          ))}
        </section>
      )}

      {/* Bulk Order Actions Toolbar */}
      {selectedIds.length > 0 && (
        <section
          aria-label="Bulk order actions"
          className="flex flex-col gap-3 rounded-2xl border border-[#00C6E8]/45 bg-[#0D1729] p-4 shadow-lg xl:flex-row xl:items-center xl:justify-between"
        >
          <div className="flex items-center gap-3">
            <span className="font-display text-sm sm:text-base font-bold tabular-nums text-[#00C6E8]">
              {selectedIds.length}{' '}
              {selectedIds.length === 1 ? 'Order Selected' : 'Orders Selected'}
            </span>
            <button
              type="button"
              onClick={handleSelectAllFiltered}
              className="text-xs font-semibold text-white hover:text-[#00C6E8]"
            >
              Select All
            </button>
            <button
              type="button"
              onClick={handleDeselectAll}
              className="text-xs font-semibold text-[#94A3B8] hover:text-white"
            >
              Deselect All
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={bulkConfirmEligible.length === 0}
              onClick={() =>
                setTransitionModal({
                  targetStatus: 'Confirmed',
                  orders: bulkConfirmEligible,
                })
              }
              title={
                bulkConfirmEligible.length === 0
                  ? 'Select Unconfirmed orders to use Bulk Confirm'
                  : undefined
              }
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-3.5 text-xs font-semibold text-white disabled:opacity-40 whitespace-nowrap"
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                Bulk Confirm
                {bulkConfirmEligible.length > 0
                  ? ` (${bulkConfirmEligible.length})`
                  : ''}
              </span>
            </button>

            <button
              type="button"
              disabled={bulkAcceptEligible.length === 0}
              onClick={() =>
                setTransitionModal({
                  targetStatus: 'Accepted',
                  orders: bulkAcceptEligible,
                })
              }
              title={
                bulkAcceptEligible.length === 0
                  ? 'Select Confirmed orders to use Bulk Accept'
                  : undefined
              }
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#1E2D47] bg-[#101C32] px-3 text-xs font-semibold text-white hover:border-[#00C6E8]/50 disabled:opacity-40 whitespace-nowrap"
            >
              <ThumbsUp className="h-3.5 w-3.5 text-purple-400" aria-hidden="true" />
              <span>
                Bulk Accept
                {bulkAcceptEligible.length > 0
                  ? ` (${bulkAcceptEligible.length})`
                  : ''}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                downloadOrdersCsv(selectedOrders);
                onNotify(
                  `Exported ${selectedOrders.length} orders to CSV.`
                );
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#1E2D47] bg-[#101C32] px-3 text-xs font-semibold text-white hover:border-[#00C6E8]/50 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5 text-[#00C6E8]" aria-hidden="true" />
              <span>Bulk Export (CSV)</span>
            </button>

            <button
              type="button"
              onClick={() => setInvoiceOrders(selectedOrders)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#1E2D47] bg-[#101C32] px-3 text-xs font-semibold text-white hover:border-[#00C6E8]/50 whitespace-nowrap"
            >
              <Printer className="h-3.5 w-3.5 text-[#00C6E8]" aria-hidden="true" />
              <span>Bulk Print</span>
            </button>
          </div>
        </section>
      )}

      {/* Main Content Area: Empty States OR Responsive Table (Desktop) + Cards (Mobile/Tablet) */}
      <div ref={menuContainerRef}>
        {ordersMatchingActiveTabCount === 0 && !hasActiveFilters ? (
          <section className="rounded-2xl border border-dashed border-[#1E2D47] bg-[#101C32] px-6 py-16 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#1E2D47] bg-[#0D1729] text-[#00C6E8]">
              <ShoppingBag className="h-7 w-7" aria-hidden="true" />
            </div>
            <h2 className="mt-4 font-display text-lg sm:text-xl font-bold text-white">
              {activeTab.emptyText}
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-[#94A3B8]">
              {activeTab.status === 'All'
                ? 'Incoming customer orders from your storefront or manually recorded wholesale orders will appear here.'
                : 'Switch tabs or record a new manual customer order to begin processing.'}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              {activeTab.status !== 'All' && (
                <button
                  type="button"
                  onClick={() => onSelectStatusSubNav('orders-all')}
                  className="inline-flex min-h-[40px] items-center rounded-xl border border-[#1E2D47] bg-[#0D1729] px-4 text-xs sm:text-sm font-semibold text-white hover:border-[#00C6E8]/50"
                >
                  View All Orders
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsCreateManualOpen(true)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-4 text-xs sm:text-sm font-semibold text-white"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Create Manual Order</span>
              </button>
            </div>
          </section>
        ) : filteredOrders.length === 0 ? (
          <section className="rounded-2xl border border-dashed border-[#1E2D47] bg-[#101C32] px-6 py-14 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#1E2D47] bg-[#0D1729] text-[#00C6E8]">
              <Search className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mt-4 font-display text-lg font-bold text-white">
              No matching orders found.
            </h2>
            <p className="mx-auto mt-1 max-w-md text-xs sm:text-sm text-[#94A3B8]">
              Clear your search text or reset your date, payment, and amount filters.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="inline-flex min-h-[38px] items-center rounded-xl border border-[#1E2D47] bg-[#0D1729] px-4 text-xs font-semibold text-white"
                >
                  Clear Search
                </button>
              )}
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex min-h-[38px] items-center rounded-xl border border-[#1E2D47] bg-[#0D1729] px-4 text-xs font-semibold text-[#00C6E8] hover:border-[#00C6E8]/60"
              >
                Reset Filters
              </button>
            </div>
          </section>
        ) : (
          <>
            {/* DESKTOP ORDERS TABLE */}
            <section className="hidden lg:block overflow-visible rounded-2xl border border-[#1E2D47] bg-[#101C32]">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-[#1E2D47] bg-[#0D1729] text-xs font-semibold text-[#94A3B8]">
                      <th className="w-10 px-3 py-3">
                        <button
                          type="button"
                          onClick={handleSelectAllFiltered}
                          aria-label="Toggle select all filtered orders"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#CBD5E1] hover:text-[#00C6E8]"
                        >
                          {areAllFilteredSelected ? (
                            <CheckSquare className="h-4 w-4 text-[#00C6E8]" />
                          ) : (
                            <Square className="h-4 w-4" />
                          )}
                        </button>
                      </th>
                      <th className="px-3 py-3">Order ID</th>
                      <th className="px-3 py-3">Customer</th>
                      <th className="px-3 py-3">Order Date & Time</th>
                      <th className="px-3 py-3 text-right">Items</th>
                      <th className="px-3 py-3 text-right">Qty</th>
                      <th className="px-3 py-3 text-right">Amount</th>
                      <th className="px-3 py-3">Payment</th>
                      <th className="px-3 py-3">Order Status</th>
                      <th className="px-3 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1E2D47]">
                    {filteredOrders.map((order) => {
                      const isChecked = selectedSet.has(order.id);
                      const statusMeta =
                        ORDER_STATUS_STYLE_META[order.orderStatus];
                      const paymentMeta =
                        PAYMENT_STATUS_STYLE_META[order.paymentStatus];
                      const isMenuOpen = openMenuOrderId === order.id;

                      return (
                        <tr
                          key={order.id}
                          onClick={() => setSelectedOrderId(order.id)}
                          className="cursor-pointer transition-colors hover:bg-[#0D1729]/75"
                        >
                          <td
                            className="px-3 py-3.5"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              role="checkbox"
                              aria-checked={isChecked}
                              aria-label={`Select order #${order.orderNumber}`}
                              onClick={() => {
                                setIsSelectionMode(true);
                                toggleOrderSelection(order.id);
                              }}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg"
                            >
                              {isChecked ? (
                                <span className="flex h-5 w-5 items-center justify-center rounded-md bg-gradient-to-r from-[#1261FF] to-[#00C6E8] text-white">
                                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                </span>
                              ) : (
                                <Square
                                  className="h-4 w-4 text-[#64748B]"
                                  aria-hidden="true"
                                />
                              )}
                            </button>
                          </td>

                          <td className="px-3 py-3.5 font-mono text-xs font-bold text-[#00C6E8] whitespace-nowrap">
                            #{order.orderNumber}
                          </td>

                          <td className="px-3 py-3.5">
                            <p className="font-semibold text-white truncate max-w-[180px]">
                              {order.customer.name}
                            </p>
                            <p className="text-xs tabular-nums text-[#94A3B8]">
                              {order.customer.phone}
                            </p>
                          </td>

                          <td className="px-3 py-3.5 text-xs tabular-nums text-[#CBD5E1] whitespace-nowrap">
                            {formatOrderDateTime(order.orderDate)}
                          </td>

                          <td className="px-3 py-3.5 text-right tabular-nums text-[#CBD5E1]">
                            {order.items.length}
                          </td>

                          <td className="px-3 py-3.5 text-right font-semibold tabular-nums text-white">
                            {order.totalQuantity}
                          </td>

                          <td className="px-3 py-3.5 text-right font-display font-bold tabular-nums text-white whitespace-nowrap">
                            {formatMoney(order.grandTotal, 'INR')}
                          </td>

                          <td className="px-3 py-3.5 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center rounded-lg border px-2 py-0.5 text-[11px] font-bold ${paymentMeta.badgeClass}`}
                            >
                              {order.paymentStatus}
                            </span>
                          </td>

                          <td className="px-3 py-3.5 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center rounded-lg border px-2.5 py-0.5 text-[11px] font-bold ${statusMeta.badgeClass}`}
                            >
                              {order.orderStatus}
                            </span>
                          </td>

                          <td
                            className="relative px-3 py-3.5 text-right whitespace-nowrap"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setSelectedOrderId(order.id)}
                                className="inline-flex min-h-[32px] items-center rounded-lg border border-[#1E2D47] bg-[#0D1729] px-2.5 text-xs font-semibold text-[#00C6E8] hover:border-[#00C6E8]/50"
                              >
                                View
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setOpenMenuOrderId((prev) =>
                                    prev === order.id ? null : order.id
                                  )
                                }
                                aria-label={`More actions for Order #${order.orderNumber}`}
                                aria-expanded={isMenuOpen}
                                aria-haspopup="menu"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#94A3B8] hover:bg-[#0D1729] hover:text-white"
                              >
                                <MoreVertical
                                  className="h-4 w-4"
                                  aria-hidden="true"
                                />
                              </button>
                            </div>

                            {isMenuOpen && renderOrderActionMenu(order)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            {/* MOBILE & TABLET ORDER CARDS */}
            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:hidden">
              {filteredOrders.map((order) => {
                const isChecked = selectedSet.has(order.id);
                const statusMeta = ORDER_STATUS_STYLE_META[order.orderStatus];
                const paymentMeta =
                  PAYMENT_STATUS_STYLE_META[order.paymentStatus];
                const isMenuOpen = openMenuOrderId === order.id;

                return (
                  <article
                    key={order.id}
                    onClick={() => setSelectedOrderId(order.id)}
                    className="relative rounded-2xl border border-[#1E2D47] bg-[#101C32] p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={isChecked}
                          aria-label={`Select order #${order.orderNumber}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setIsSelectionMode(true);
                            toggleOrderSelection(order.id);
                          }}
                          className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#1E2D47] bg-[#050B18] ${
                            showCheckboxes || isChecked ? 'opacity-100' : 'opacity-80'
                          }`}
                        >
                          {isChecked ? (
                            <Check className="h-4 w-4 text-[#00C6E8]" aria-hidden="true" />
                          ) : (
                            <Square className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
                          )}
                        </button>

                        <div className="min-w-0">
                          <p className="font-mono text-xs font-bold text-[#00C6E8]">
                            #{order.orderNumber}
                          </p>
                          <p className="font-display text-sm font-bold text-white truncate">
                            {order.customer.name}
                          </p>
                        </div>
                      </div>

                      <div
                        className="relative shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setOpenMenuOrderId((prev) =>
                              prev === order.id ? null : order.id
                            )
                          }
                          aria-label={`More actions for Order #${order.orderNumber}`}
                          aria-expanded={isMenuOpen}
                          aria-haspopup="menu"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#1E2D47] bg-[#0D1729] text-[#CBD5E1]"
                        >
                          <MoreVertical className="h-4 w-4" aria-hidden="true" />
                        </button>
                        {isMenuOpen && renderOrderActionMenu(order)}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-lg border px-2.5 py-0.5 text-[11px] font-bold ${statusMeta.badgeClass}`}
                      >
                        {order.orderStatus}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-lg border px-2 py-0.5 text-[11px] font-bold ${paymentMeta.badgeClass}`}
                      >
                        {order.paymentStatus}
                      </span>
                    </div>

                    <dl className="grid grid-cols-2 gap-2 border-t border-[#1E2D47] pt-3 text-xs tabular-nums">
                      <div>
                        <dt className="text-[#94A3B8]">Phone</dt>
                        <dd className="font-medium text-white">
                          {order.customer.phone}
                        </dd>
                      </div>
                      <div className="text-right">
                        <dt className="text-[#94A3B8]">Order Amount</dt>
                        <dd className="font-display text-sm font-bold text-[#00C6E8]">
                          {formatMoney(order.grandTotal, 'INR')}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#94A3B8]">Products / Qty</dt>
                        <dd className="text-white">
                          {order.items.length} items · {order.totalQuantity} units
                        </dd>
                      </div>
                      <div className="text-right">
                        <dt className="text-[#94A3B8]">Date</dt>
                        <dd className="text-[#CBD5E1]">
                          {formatOrderDateTime(order.orderDate)}
                        </dd>
                      </div>
                    </dl>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedOrderId(order.id);
                      }}
                      className="flex min-h-[40px] w-full items-center justify-center rounded-xl border border-[#1E2D47] bg-[#0D1729] text-xs font-semibold text-[#00C6E8]"
                    >
                      View Order Details
                    </button>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Modals */}
      <OrderTransitionConfirmModal
        targetStatus={transitionModal.targetStatus}
        orders={transitionModal.orders}
        onClose={() => setTransitionModal({ targetStatus: null, orders: [] })}
        onConfirm={(reason) => {
          if (!transitionModal.targetStatus) return;
          onTransitionOrders(
            transitionModal.orders.map((o) => o.id),
            transitionModal.targetStatus,
            reason
          );
          setTransitionModal({ targetStatus: null, orders: [] });
        }}
      />

      <UpdatePaymentModal
        order={paymentModalOrder}
        onClose={() => setPaymentModalOrder(null)}
        onSavePayment={(orderId, pStatus, pMethod) => {
          onUpdateOrderPayment(orderId, pStatus, pMethod);
          setPaymentModalOrder(null);
        }}
      />

      <MerchantNoteModal
        order={noteModalOrder}
        onClose={() => setNoteModalOrder(null)}
        onSaveNote={(orderId, note) => {
          onUpdateMerchantNote(orderId, note);
          setNoteModalOrder(null);
        }}
      />

      <OrderInvoiceModal
        orders={invoiceOrders}
        businessName={businessName}
        onClose={() => setInvoiceOrders([])}
        onNotify={onNotify}
      />

      <CreateManualOrderModal
        isOpen={isCreateManualOpen}
        existingOrders={orders}
        existingProducts={products}
        onClose={() => setIsCreateManualOpen(false)}
        onCreateOrder={onCreateManualOrder}
      />
    </div>
  );
}

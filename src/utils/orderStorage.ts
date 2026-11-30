import type {
  Order,
  OrderItem,
  OrderSource,
  OrderStatus,
  OrderTimelineEvent,
  PaymentMethod,
  PaymentStatus,
  Product,
} from '../types/portal';
import { getPrimaryProductImage } from './productStorage';

const PORTAL_ORDERS_STORAGE_KEY = 'kivosell_portal_orders_v1';

export const ORDER_STATUS_LIST: OrderStatus[] = [
  'Unconfirmed',
  'Confirmed',
  'Accepted',
  'Completed',
  'Rejected',
];

export const PAYMENT_STATUS_LIST: PaymentStatus[] = [
  'Pending',
  'Paid',
  'Partially Paid',
  'Failed',
  'Refunded',
];

export const PAYMENT_METHOD_LIST: PaymentMethod[] = [
  'Cash',
  'UPI',
  'Bank Transfer',
  'Online Payment',
  'Other',
];

/**
 * Valid status transition rules enforced across single & bulk actions.
 * Completed and Rejected are terminal states.
 */
export const VALID_ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  Unconfirmed: ['Confirmed', 'Rejected'],
  Confirmed: ['Accepted', 'Rejected'],
  Accepted: ['Completed'],
  Completed: [],
  Rejected: [],
};

export function canTransitionOrderStatus(
  from: OrderStatus,
  to: OrderStatus
): boolean {
  if (from === to) return false;
  return VALID_ORDER_TRANSITIONS[from]?.includes(to) ?? false;
}

export const ORDER_STATUS_STYLE_META: Record<
  OrderStatus,
  { badgeClass: string; textClass: string; dotLabel: string }
> = {
  Unconfirmed: {
    badgeClass: 'border-amber-500/40 bg-amber-950/45 text-amber-300',
    textClass: 'text-amber-300',
    dotLabel: 'Unconfirmed',
  },
  Confirmed: {
    badgeClass: 'border-sky-500/40 bg-sky-950/45 text-sky-300',
    textClass: 'text-sky-300',
    dotLabel: 'Confirmed',
  },
  Accepted: {
    badgeClass: 'border-purple-500/40 bg-purple-950/45 text-purple-300',
    textClass: 'text-purple-300',
    dotLabel: 'Accepted',
  },
  Completed: {
    badgeClass: 'border-emerald-500/40 bg-emerald-950/45 text-emerald-300',
    textClass: 'text-emerald-300',
    dotLabel: 'Completed',
  },
  Rejected: {
    badgeClass: 'border-rose-500/40 bg-rose-950/45 text-rose-300',
    textClass: 'text-rose-300',
    dotLabel: 'Rejected',
  },
};

export const PAYMENT_STATUS_STYLE_META: Record<
  PaymentStatus,
  { badgeClass: string }
> = {
  Pending: {
    badgeClass: 'border-amber-500/35 bg-amber-950/35 text-amber-300',
  },
  Paid: {
    badgeClass: 'border-emerald-500/35 bg-emerald-950/35 text-emerald-300',
  },
  'Partially Paid': {
    badgeClass: 'border-cyan-500/35 bg-cyan-950/35 text-cyan-300',
  },
  Failed: {
    badgeClass: 'border-rose-500/35 bg-rose-950/35 text-rose-300',
  },
  Refunded: {
    badgeClass: 'border-slate-500/40 bg-slate-800/50 text-slate-300',
  },
};

export function createOrderId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `ord-${crypto.randomUUID()}`;
  }
  return `ord-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createOrderTimelineId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `evt-${crypto.randomUUID()}`;
  }
  return `evt-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function formatOrderDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function buildPhoneTelHref(phone: string): string {
  const clean = phone.replace(/[^\d+]/g, '');
  return clean ? `tel:${clean}` : '#';
}

export function buildWhatsAppHref(phone: string, orderNumber: string): string {
  let digits = phone.replace(/\D/g, '');
  if (digits.length === 10) {
    digits = `91${digits}`;
  }
  if (!digits) return 'https://wa.me/';
  const text = encodeURIComponent(
    `Hello! Regarding your KivoSell order #${orderNumber}.`
  );
  return `https://wa.me/${digits}?text=${text}`;
}

export function calculateOrderTotals(params: {
  items: OrderItem[];
  discount: number;
  tax: number;
  shippingCost: number;
}): {
  totalQuantity: number;
  subtotal: number;
  discount: number;
  tax: number;
  shippingCost: number;
  grandTotal: number;
} {
  const totalQuantity = params.items.reduce(
    (sum, item) => sum + Math.max(1, Math.floor(item.quantity)),
    0
  );
  const subtotal = params.items.reduce(
    (sum, item) => sum + item.unitPrice * Math.max(1, Math.floor(item.quantity)),
    0
  );
  const discount = Math.max(0, Number.isFinite(params.discount) ? params.discount : 0);
  const tax = Math.max(0, Number.isFinite(params.tax) ? params.tax : 0);
  const shippingCost = Math.max(
    0,
    Number.isFinite(params.shippingCost) ? params.shippingCost : 0
  );
  const grandTotal = Math.max(0, subtotal - discount + tax + shippingCost);

  return {
    totalQuantity,
    subtotal,
    discount,
    tax,
    shippingCost,
    grandTotal,
  };
}

/**
 * Transitions an order safely, rejecting invalid state changes and updating
 * the chronological timeline. Never auto-marks paymentStatus as 'Paid'.
 */
export function applyOrderStatusTransition(
  order: Order,
  nextStatus: OrderStatus,
  options?: { rejectionReason?: string }
): Order | null {
  if (!canTransitionOrderStatus(order.orderStatus, nextStatus)) {
    return null;
  }

  const nowIso = new Date().toISOString();
  const reason = options?.rejectionReason?.trim();

  const descriptionMap: Record<OrderStatus, string> = {
    Unconfirmed: 'Order marked as unconfirmed',
    Confirmed: 'Order confirmed by merchant for stock allocation',
    Accepted: 'Order accepted and moved into active fulfilment',
    Completed: 'Order marked completed and fulfilled',
    Rejected: reason
      ? `Order rejected by merchant — Reason: ${reason}`
      : 'Order rejected by merchant',
  };

  const event: OrderTimelineEvent = {
    id: createOrderTimelineId(),
    previousStatus: order.orderStatus,
    newStatus: nextStatus,
    description: descriptionMap[nextStatus],
    timestamp: nowIso,
    type: 'status',
  };

  return {
    ...order,
    orderStatus: nextStatus,
    rejectionReason: nextStatus === 'Rejected' ? reason || order.rejectionReason : undefined,
    timeline: [event, ...order.timeline],
    updatedAt: nowIso,
  };
}

export function applyOrderPaymentUpdate(
  order: Order,
  nextPaymentStatus: PaymentStatus,
  nextPaymentMethod: PaymentMethod
): Order {
  const nowIso = new Date().toISOString();
  const event: OrderTimelineEvent = {
    id: createOrderTimelineId(),
    previousStatus: order.orderStatus,
    newStatus: `Payment: ${nextPaymentStatus}`,
    description: `Payment updated to ${nextPaymentStatus} via ${nextPaymentMethod}`,
    timestamp: nowIso,
    type: 'payment',
  };

  return {
    ...order,
    paymentStatus: nextPaymentStatus,
    paymentMethod: nextPaymentMethod,
    timeline: [event, ...order.timeline],
    updatedAt: nowIso,
  };
}

export function applyOrderMerchantNote(
  order: Order,
  merchantNotes: string
): Order {
  const nowIso = new Date().toISOString();
  const trimmed = merchantNotes.trim();
  const event: OrderTimelineEvent = {
    id: createOrderTimelineId(),
    previousStatus: order.orderStatus,
    newStatus: order.orderStatus,
    description: trimmed
      ? `Merchant note updated: "${trimmed}"`
      : 'Merchant note cleared',
    timestamp: nowIso,
    type: 'note',
  };

  return {
    ...order,
    merchantNotes: trimmed,
    timeline: [event, ...order.timeline],
    updatedAt: nowIso,
  };
}

function makeSeedSnapshotItems(existingProducts: Product[]): OrderItem[][] {
  const snapshots: OrderItem[] = existingProducts.slice(0, 4).map((prod) => {
    const primaryImg = getPrimaryProductImage(prod);
    const variant = prod.variants[0];
    const unitPrice = prod.sellingPrice + (variant?.additionalPrice ?? 0);
    const qty = Math.max(prod.minimumOrderQuantity || 1, 10);
    return {
      id: `snap-${prod.id}`,
      productId: prod.id,
      name: prod.name,
      image: primaryImg?.url,
      sku: variant?.sku || prod.sku || 'KS-SKU',
      variantName: variant?.name,
      quantity: qty,
      unitPrice,
      totalPrice: unitPrice * qty,
    };
  });

  if (snapshots.length >= 2) {
    return [
      [snapshots[0]],
      [snapshots[1]],
      [snapshots[0], snapshots[1]],
      [snapshots[2] ?? snapshots[0]],
      [snapshots[3] ?? snapshots[1]],
      [snapshots[0]],
    ];
  }

  return [
    [
      {
        id: 'item-seed-1',
        name: 'Heavy Duty 20L Plastic Bucket (Virgin PP)',
        sku: 'BKT-20L-BLU',
        variantName: '20 Litre · Royal Blue',
        quantity: 40,
        unitPrice: 185,
        totalPrice: 7400,
      },
      {
        id: 'item-seed-2',
        name: 'Reinforced Plastic Bathroom Mug Set',
        sku: 'MUG-1500-CLR',
        variantName: '1.5 Litre · Pack of 12',
        quantity: 12,
        unitPrice: 320,
        totalPrice: 3840,
      },
    ],
    [
      {
        id: 'item-seed-3',
        name: 'Ceramic Matte Coffee Mug Wholesale Box',
        sku: 'CMUG-320-MAT',
        variantName: 'Large (320 ml)',
        quantity: 30,
        unitPrice: 295,
        totalPrice: 8850,
      },
    ],
    [
      {
        id: 'item-seed-4',
        name: 'Stainless Steel Electric Kettle 1.5L',
        sku: 'KTL-15L-SS',
        variantName: 'Silver Gloss',
        quantity: 12,
        unitPrice: 1299,
        totalPrice: 15588,
      },
    ],
    [
      {
        id: 'item-seed-5',
        name: 'Microfiber Spin Mop Bucket Kit',
        sku: 'MOP-SPN-360',
        variantName: 'Standard Twin Bucket',
        quantity: 15,
        unitPrice: 640,
        totalPrice: 9600,
      },
    ],
    [
      {
        id: 'item-seed-6',
        name: 'Multi-Purpose Heavy Utility Storage Crate',
        sku: 'CRT-45L-BLK',
        variantName: '45 Litre Stackable',
        quantity: 25,
        unitPrice: 410,
        totalPrice: 10250,
      },
    ],
    [
      {
        id: 'item-seed-7',
        name: 'Insulated Hot Casserole 3-Piece Gift Pack',
        sku: 'CAS-3PC-IVR',
        variantName: 'Ivory / 3-Set',
        quantity: 8,
        unitPrice: 890,
        totalPrice: 7120,
      },
    ],
  ];
}

export function createInitialDemoOrders(existingProducts: Product[]): Order[] {
  const now = Date.now();
  const hoursAgo = (h: number) => new Date(now - h * 3600 * 1000).toISOString();
  const itemGroups = makeSeedSnapshotItems(existingProducts);

  const buildOrder = (cfg: {
    idx: number;
    orderNumber: string;
    hoursOld: number;
    status: OrderStatus;
    paymentStatus: PaymentStatus;
    paymentMethod: PaymentMethod;
    source: OrderSource;
    customerName: string;
    businessName: string;
    phone: string;
    email?: string;
    line1: string;
    city: string;
    state: string;
    postalCode: string;
    discount: number;
    tax: number;
    shippingCost: number;
    customerNotes: string;
    merchantNotes: string;
    rejectionReason?: string;
  }): Order => {
    const items = itemGroups[cfg.idx % itemGroups.length];
    const totals = calculateOrderTotals({
      items,
      discount: cfg.discount,
      tax: cfg.tax,
      shippingCost: cfg.shippingCost,
    });
    const createdAt = hoursAgo(cfg.hoursOld);

    const timeline: OrderTimelineEvent[] = [
      {
        id: `evt-init-${cfg.orderNumber}-1`,
        previousStatus: null,
        newStatus: 'Unconfirmed',
        description: `Order received via ${cfg.source}`,
        timestamp: createdAt,
        type: 'created',
      },
    ];

    if (cfg.status !== 'Unconfirmed') {
      if (cfg.status === 'Rejected') {
        timeline.unshift({
          id: `evt-init-${cfg.orderNumber}-rej`,
          previousStatus: 'Unconfirmed',
          newStatus: 'Rejected',
          description: cfg.rejectionReason
            ? `Order rejected by merchant — Reason: ${cfg.rejectionReason}`
            : 'Order rejected by merchant',
          timestamp: hoursAgo(Math.max(1, cfg.hoursOld - 2)),
          type: 'status',
        });
      } else {
        timeline.unshift({
          id: `evt-init-${cfg.orderNumber}-conf`,
          previousStatus: 'Unconfirmed',
          newStatus: 'Confirmed',
          description: 'Order confirmed by merchant',
          timestamp: hoursAgo(Math.max(1, cfg.hoursOld - 2)),
          type: 'status',
        });
        if (cfg.status === 'Accepted' || cfg.status === 'Completed') {
          timeline.unshift({
            id: `evt-init-${cfg.orderNumber}-acc`,
            previousStatus: 'Confirmed',
            newStatus: 'Accepted',
            description: 'Order accepted for wholesale dispatch',
            timestamp: hoursAgo(Math.max(1, cfg.hoursOld - 4)),
            type: 'status',
          });
        }
        if (cfg.status === 'Completed') {
          timeline.unshift({
            id: `evt-init-${cfg.orderNumber}-comp`,
            previousStatus: 'Accepted',
            newStatus: 'Completed',
            description: 'Order delivered and marked completed',
            timestamp: hoursAgo(Math.max(1, cfg.hoursOld - 8)),
            type: 'status',
          });
        }
      }
    }

    return {
      id: `ord-seed-${cfg.orderNumber.toLowerCase()}`,
      orderNumber: cfg.orderNumber,
      orderDate: createdAt,
      orderStatus: cfg.status,
      paymentStatus: cfg.paymentStatus,
      paymentMethod: cfg.paymentMethod,
      orderSource: cfg.source,
      customer: {
        id: `cust-${cfg.orderNumber.toLowerCase()}`,
        name: cfg.customerName,
        businessName: cfg.businessName,
        phone: cfg.phone,
        email: cfg.email,
        address: {
          line1: cfg.line1,
          city: cfg.city,
          state: cfg.state,
          postalCode: cfg.postalCode,
        },
      },
      items,
      ...totals,
      customerNotes: cfg.customerNotes,
      merchantNotes: cfg.merchantNotes,
      rejectionReason: cfg.rejectionReason,
      timeline,
      createdAt,
      updatedAt: timeline[0]?.timestamp || createdAt,
    };
  };

  return [
    buildOrder({
      idx: 0,
      orderNumber: 'KS-5042',
      hoursOld: 2,
      status: 'Unconfirmed',
      paymentStatus: 'Pending',
      paymentMethod: 'UPI',
      source: 'Public Storefront',
      customerName: 'Vikram Singh',
      businessName: 'Metro Kitchen Distributors',
      phone: '+91 99104 61882',
      email: 'orders@metrokitchen.in',
      line1: 'Plot 42, Bhagirath Palace Wholesale Market',
      city: 'New Delhi',
      state: 'Delhi',
      postalCode: '110006',
      discount: 400,
      tax: 960,
      shippingCost: 350,
      customerNotes: 'Please pack royal blue and maroon separately in master cartons.',
      merchantNotes: '',
    }),
    buildOrder({
      idx: 1,
      orderNumber: 'KS-5041',
      hoursOld: 6,
      status: 'Confirmed',
      paymentStatus: 'Partially Paid',
      paymentMethod: 'Bank Transfer',
      source: 'WhatsApp Enquiry',
      customerName: 'Rajesh Patel',
      businessName: 'Patel Home Needs & Hardware',
      phone: '+91 98250 44120',
      email: 'rajesh@patelhardware.co.in',
      line1: 'Shop 18, Panchkuva Commercial Complex',
      city: 'Ahmedabad',
      state: 'Gujarat',
      postalCode: '380001',
      discount: 250,
      tax: 780,
      shippingCost: 0,
      customerNotes: 'Deliver before Saturday evening dispatch.',
      merchantNotes: '50% token received via NEFT; dispatch via Shree Maruti Transport.',
    }),
    buildOrder({
      idx: 2,
      orderNumber: 'KS-5040',
      hoursOld: 14,
      status: 'Accepted',
      paymentStatus: 'Paid',
      paymentMethod: 'UPI',
      source: 'Public Storefront',
      customerName: 'Neha Sharma',
      businessName: 'Sharma Crockery Mart',
      phone: '+91 98112 73019',
      email: 'neha@sharmacrockery.com',
      line1: '104, Johari Bazaar Main Road',
      city: 'Jaipur',
      state: 'Rajasthan',
      postalCode: '302003',
      discount: 500,
      tax: 1240,
      shippingCost: 450,
      customerNotes: 'Send GST invoice copy inside carton 1.',
      merchantNotes: 'Quality checked and wrapped in 5-ply corrugated boxes.',
    }),
    buildOrder({
      idx: 3,
      orderNumber: 'KS-5039',
      hoursOld: 34,
      status: 'Completed',
      paymentStatus: 'Paid',
      paymentMethod: 'Online Payment',
      source: 'Public Storefront',
      customerName: 'Ananya Verma',
      businessName: 'Verma General Stores',
      phone: '+91 97654 20931',
      email: 'billing@vermageneral.in',
      line1: '27, Laxmi Road Trading Centre',
      city: 'Pune',
      state: 'Maharashtra',
      postalCode: '411030',
      discount: 0,
      tax: 864,
      shippingCost: 250,
      customerNotes: 'Repeat monthly order.',
      merchantNotes: 'Delivered and signed by store manager.',
    }),
    buildOrder({
      idx: 4,
      orderNumber: 'KS-5038',
      hoursOld: 52,
      status: 'Completed',
      paymentStatus: 'Paid',
      paymentMethod: 'Cash',
      source: 'Manual Portal Order',
      customerName: 'Imran Khan',
      businessName: 'City Bazaar Wholesale',
      phone: '+91 98201 55410',
      line1: 'Gala 9, Crawford Market Annex',
      city: 'Mumbai',
      state: 'Maharashtra',
      postalCode: '400001',
      discount: 300,
      tax: 1020,
      shippingCost: 0,
      customerNotes: 'Buyer pickup arranged by tempo.',
      merchantNotes: 'Cash collected at warehouse gate.',
    }),
    buildOrder({
      idx: 5,
      orderNumber: 'KS-5037',
      hoursOld: 76,
      status: 'Rejected',
      paymentStatus: 'Refunded',
      paymentMethod: 'Online Payment',
      source: 'Public Storefront',
      customerName: 'Suresh Nair',
      businessName: 'Malabar Mart Agencies',
      phone: '+91 94471 80215',
      email: 'purchase@malabarmart.in',
      line1: '88, MG Road Ernakulam South',
      city: 'Kochi',
      state: 'Kerala',
      postalCode: '682016',
      discount: 0,
      tax: 580,
      shippingCost: 600,
      customerNotes: 'Urgent air freight needed within 24 hours.',
      merchantNotes: 'Offered surface dispatch next week.',
      rejectionReason: 'Requested 24-hour outstation delivery timeline not serviceable.',
    }),
  ];
}

function normalizeOrderRecord(raw: unknown): Order | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Partial<Order>;
  if (typeof o.id !== 'string' || typeof o.orderNumber !== 'string') return null;
  if (!o.customer || !Array.isArray(o.items)) return null;

  const validStatus: OrderStatus = ORDER_STATUS_LIST.includes(
    o.orderStatus as OrderStatus
  )
    ? (o.orderStatus as OrderStatus)
    : 'Unconfirmed';
  const validPayment: PaymentStatus = PAYMENT_STATUS_LIST.includes(
    o.paymentStatus as PaymentStatus
  )
    ? (o.paymentStatus as PaymentStatus)
    : 'Pending';
  const validMethod: PaymentMethod = PAYMENT_METHOD_LIST.includes(
    o.paymentMethod as PaymentMethod
  )
    ? (o.paymentMethod as PaymentMethod)
    : 'UPI';

  return {
    id: o.id,
    orderNumber: o.orderNumber,
    orderDate: typeof o.orderDate === 'string' ? o.orderDate : new Date().toISOString(),
    orderStatus: validStatus,
    paymentStatus: validPayment,
    paymentMethod: validMethod,
    orderSource: o.orderSource || 'Public Storefront',
    customer: {
      id: o.customer.id || `cust-${o.id}`,
      name: o.customer.name || 'Customer',
      businessName: o.customer.businessName,
      phone: o.customer.phone || '',
      email: o.customer.email,
      address: {
        line1: o.customer.address?.line1 || '',
        city: o.customer.address?.city || '',
        state: o.customer.address?.state || '',
        postalCode: o.customer.address?.postalCode || '',
      },
    },
    items: o.items.map((item, idx) => ({
      id: item.id || `item-${idx}`,
      productId: item.productId,
      name: item.name || 'Product',
      image: item.image,
      sku: item.sku,
      variantName: item.variantName,
      quantity: Math.max(1, Number(item.quantity) || 1),
      unitPrice: Math.max(0, Number(item.unitPrice) || 0),
      totalPrice: Math.max(0, Number(item.totalPrice) || 0),
    })),
    totalQuantity: Math.max(0, Number(o.totalQuantity) || 0),
    subtotal: Math.max(0, Number(o.subtotal) || 0),
    discount: Math.max(0, Number(o.discount) || 0),
    tax: Math.max(0, Number(o.tax) || 0),
    shippingCost: Math.max(0, Number(o.shippingCost) || 0),
    grandTotal: Math.max(0, Number(o.grandTotal) || 0),
    customerNotes: typeof o.customerNotes === 'string' ? o.customerNotes : '',
    merchantNotes: typeof o.merchantNotes === 'string' ? o.merchantNotes : '',
    rejectionReason: typeof o.rejectionReason === 'string' ? o.rejectionReason : undefined,
    timeline: Array.isArray(o.timeline) ? o.timeline : [],
    createdAt: typeof o.createdAt === 'string' ? o.createdAt : new Date().toISOString(),
    updatedAt: typeof o.updatedAt === 'string' ? o.updatedAt : new Date().toISOString(),
  };
}

export function loadPortalOrders(existingProducts: Product[]): Order[] {
  if (typeof window === 'undefined') {
    return createInitialDemoOrders(existingProducts);
  }
  try {
    const raw = window.localStorage.getItem(PORTAL_ORDERS_STORAGE_KEY);
    if (!raw) {
      const seeded = createInitialDemoOrders(existingProducts);
      savePortalOrders(seeded);
      return seeded;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      const seeded = createInitialDemoOrders(existingProducts);
      savePortalOrders(seeded);
      return seeded;
    }
    return parsed
      .map(normalizeOrderRecord)
      .filter((item): item is Order => Boolean(item));
  } catch {
    return createInitialDemoOrders(existingProducts);
  }
}

export function savePortalOrders(orders: Order[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PORTAL_ORDERS_STORAGE_KEY, JSON.stringify(orders));
  } catch {
    // Graceful no-op if quota unavailable
  }
}

function escapeCsvCell(value: string | number | undefined): string {
  const str = value === undefined || value === null ? '' : String(value);
  const formulaSafe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(formulaSafe)) {
    return `"${formulaSafe.replace(/"/g, '""')}"`;
  }
  return formulaSafe;
}

export function buildOrdersCsvContent(orders: Order[]): string {
  const headers = [
    'Order ID',
    'Order Date',
    'Customer Name',
    'Business Name',
    'Customer Phone',
    'City',
    'State',
    'Products Count',
    'Total Quantity',
    'Subtotal (INR)',
    'Discount (INR)',
    'Tax (INR)',
    'Shipping (INR)',
    'Grand Total (INR)',
    'Payment Status',
    'Payment Method',
    'Order Status',
    'Source',
  ];

  const rows = orders.map((o) =>
    [
      o.orderNumber,
      formatOrderDateTime(o.orderDate),
      o.customer.name,
      o.customer.businessName ?? '',
      o.customer.phone,
      o.customer.address.city,
      o.customer.address.state,
      o.items.length,
      o.totalQuantity,
      o.subtotal,
      o.discount,
      o.tax,
      o.shippingCost,
      o.grandTotal,
      o.paymentStatus,
      o.paymentMethod,
      o.orderStatus,
      o.orderSource,
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  return [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
}

export function downloadOrdersCsv(orders: Order[]): void {
  if (typeof window === 'undefined' || orders.length === 0) return;
  const csv = buildOrdersCsvContent(orders);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `kivosell-orders-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

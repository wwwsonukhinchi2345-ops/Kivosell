export type PaymentDateFilterId =
  | 'today'
  | 'week'
  | 'month'
  | 'all'
  | 'custom';

export type PaymentTransactionStatus =
  | 'Successful'
  | 'Pending'
  | 'Failed'
  | 'Refunded';

export type PaymentLinkStatus = 'Active' | 'Paid' | 'Expired' | 'Cancelled';

export type PaymentGatewayProvider =
  | 'none'
  | 'razorpay'
  | 'stripe'
  | 'cashfree'
  | 'upi_direct';

export interface PaymentStatusHistoryEntry {
  id: string;
  businessId: string;
  entityType: 'transaction' | 'link';
  entityId: string;
  previousStatus: string | null;
  newStatus: string;
  source: 'system' | 'merchant' | 'gateway_webhook' | 'gateway_verify';
  note: string;
  createdAt: string;
}

export interface PaymentTransaction {
  id: string;
  businessId: string;
  paymentLinkId: string | null;
  orderId: string;
  transactionRef: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  productName: string;
  amount: number;
  refundedAmount: number;
  currency: string;
  paymentMethod: string;
  paymentGateway: string;
  gatewayOrderId: string;
  gatewayReferenceId: string;
  status: PaymentTransactionStatus;
  failureReason: string;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
  history?: PaymentStatusHistoryEntry[];
}

export interface PaymentLinkItem {
  id: string;
  businessId: string;
  paymentLinkId: string;
  catalogueId: string | null;
  productId: string | null;
  productName: string;
  productImage: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  createdAt: string;
}

export interface PaymentLink {
  id: string;
  businessId: string;
  linkCode: string;
  creationMethod: 'product' | 'custom';
  title: string;
  description: string;
  amount: number;
  currency: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  status: PaymentLinkStatus;
  expiresAt: string | null;
  paidAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  updatedAt: string;
  paymentUrl: string;
  items: PaymentLinkItem[];
  transactionId?: string | null;
  history?: PaymentStatusHistoryEntry[];
}

export interface PaymentSummaryStats {
  totalCollection: number;
  successfulCount: number;
  successfulAmount: number;
  pendingCount: number;
  pendingAmount: number;
  failedCount: number;
  failedAmount: number;
  refundedCount: number;
  refundedAmount: number;
}

export interface PaymentLinkStats {
  totalLinks: number;
  activeLinks: number;
  paidLinks: number;
  expiredLinks: number;
}

export interface PaymentGatewayStatus {
  businessId: string;
  provider: PaymentGatewayProvider;
  publishableKeyId: string;
  merchantUpiId: string;
  codEnabled: boolean;
  upiEnabled: boolean;
  onlineEnabled: boolean;
  isLiveMode: boolean;
  hasServerRazorpaySecret: boolean;
  hasServerStripeSecret: boolean;
  hasServerWebhookSecret: boolean;
  isGatewayConfigured: boolean;
  webhookEndpoint: string;
  updatedAt: string | null;
}

export interface CreatePaymentLinkPayload {
  creationMethod: 'product' | 'custom';
  title: string;
  description?: string;
  amount: number;
  currency?: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  expiresAt?: string | null;
  item?: {
    catalogueId?: string | null;
    productId?: string | null;
    productName: string;
    productImage?: string;
    unitPrice: number;
    quantity: number;
  };
}

export interface ProductLinkPrefill {
  catalogueId: string;
  productId: string;
  productName: string;
  productImage?: string;
  unitPrice: number;
}

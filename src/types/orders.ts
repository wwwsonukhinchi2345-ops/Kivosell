export type OrderStatus =
  | 'confirmed'
  | 'accepted'
  | 'completed'
  | 'unconfirmed'
  | 'rejected';

export type OrderTabFilter = 'all' | OrderStatus;

export type PaymentStatus = 'Paid' | 'Pending' | 'COD' | 'Refunded';

export type ContactPermissionState =
  | 'prompt'
  | 'granted'
  | 'denied'
  | 'unsupported';

export interface OrderProductLine {
  id: string;
  name: string;
  quantity: number;
  unitPrice: number;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  createdAt: string;
  displayDateTime: string;
  items: OrderProductLine[];
  totalQuantity: number;
  totalAmount: number;
  currency: string;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
}

export interface OrderContact {
  id: string;
  name: string;
  phone: string;
}

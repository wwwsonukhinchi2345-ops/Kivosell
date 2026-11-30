import { Package, Plus, Trash2, UserPlus, Users, X } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type {
  Order,
  OrderCustomer,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  Product,
} from '../../../types/portal';
import {
  PAYMENT_METHOD_LIST,
  calculateOrderTotals,
  createOrderId,
  createOrderTimelineId,
} from '../../../utils/orderStorage';
import { getPrimaryProductImage } from '../../../utils/productStorage';
import { formatMoney } from '../../payments/paymentUtils';

interface CreateManualOrderModalProps {
  isOpen: boolean;
  existingOrders: Order[];
  existingProducts: Product[];
  onClose: () => void;
  onCreateOrder: (order: Order) => void;
}

interface DraftLineItem {
  key: string;
  productId?: string;
  variantId?: string;
  name: string;
  sku: string;
  variantName: string;
  image?: string;
  unitPrice: number;
  quantity: number;
}

export function CreateManualOrderModal({
  isOpen,
  existingOrders,
  existingProducts,
  onClose,
  onCreateOrder,
}: CreateManualOrderModalProps) {
  const [customerMode, setCustomerMode] = useState<'existing' | 'new'>('new');
  const [selectedExistingCustomerId, setSelectedExistingCustomerId] =
    useState('');

  // Customer form fields
  const [customerName, setCustomerName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [postalCode, setPostalCode] = useState('');

  // Line items
  const [lines, setLines] = useState<DraftLineItem[]>([]);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [selectedVariantId, setSelectedVariantId] = useState('');
  const [addQty, setAddQty] = useState('1');

  // Custom item fallback when merchant has 0 products or wants ad-hoc item
  const [customItemName, setCustomItemName] = useState('');
  const [customItemPrice, setCustomItemPrice] = useState('');
  const [customItemQty, setCustomItemQty] = useState('1');

  // Pricing & status
  const [discount, setDiscount] = useState('0');
  const [tax, setTax] = useState('0');
  const [shippingCost, setShippingCost] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [initialStatus, setInitialStatus] = useState<OrderStatus>('Unconfirmed');
  const [customerNotes, setCustomerNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  const uniqueExistingCustomers = useMemo(() => {
    const map = new Map<string, OrderCustomer>();
    for (const ord of existingOrders) {
      const key = `${ord.customer.phone}-${ord.customer.name}`.toLowerCase();
      if (!map.has(key)) {
        map.set(key, ord.customer);
      }
    }
    return Array.from(map.values());
  }, [existingOrders]);

  useEffect(() => {
    if (!isOpen) return;
    setCustomerMode(uniqueExistingCustomers.length > 0 ? 'existing' : 'new');
    const firstCust = uniqueExistingCustomers[0];
    setSelectedExistingCustomerId(firstCust?.id ?? '');
    setCustomerName('');
    setBusinessName('');
    setPhone('');
    setEmail('');
    setAddressLine1('');
    setCity('');
    setStateName('');
    setPostalCode('');

    const firstProd = existingProducts[0];
    setSelectedProductId(firstProd?.id ?? '');
    setSelectedVariantId(firstProd?.variants[0]?.id ?? '');
    setAddQty(String(firstProd?.minimumOrderQuantity || 1));
    setCustomItemName('');
    setCustomItemPrice('');
    setCustomItemQty('1');
    setLines([]);
    setDiscount('0');
    setTax('0');
    setShippingCost('0');
    setPaymentMethod('UPI');
    setInitialStatus('Unconfirmed');
    setCustomerNotes('');
    setError(null);
  }, [isOpen, uniqueExistingCustomers, existingProducts]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const activeProduct = useMemo(
    () => existingProducts.find((p) => p.id === selectedProductId) ?? null,
    [existingProducts, selectedProductId]
  );

  useEffect(() => {
    if (!activeProduct) {
      setSelectedVariantId('');
      return;
    }
    setSelectedVariantId(activeProduct.variants[0]?.id ?? '');
    setAddQty(String(activeProduct.minimumOrderQuantity || 1));
  }, [activeProduct]);

  const selectedCustomerObj = useMemo(
    () =>
      uniqueExistingCustomers.find((c) => c.id === selectedExistingCustomerId) ??
      null,
    [uniqueExistingCustomers, selectedExistingCustomerId]
  );

  const previewTotals = useMemo(() => {
    const orderItems: OrderItem[] = lines.map((l) => ({
      id: l.key,
      productId: l.productId,
      name: l.name,
      image: l.image,
      sku: l.sku,
      variantName: l.variantName || undefined,
      quantity: l.quantity,
      unitPrice: l.unitPrice,
      totalPrice: l.unitPrice * l.quantity,
    }));
    return calculateOrderTotals({
      items: orderItems,
      discount: Number.parseFloat(discount) || 0,
      tax: Number.parseFloat(tax) || 0,
      shippingCost: Number.parseFloat(shippingCost) || 0,
    });
  }, [lines, discount, tax, shippingCost]);

  if (!isOpen) return null;

  const handleAddExistingProduct = () => {
    if (!activeProduct) return;
    const variant = activeProduct.variants.find(
      (v) => v.id === selectedVariantId
    );
    const qty = Math.max(1, Number.parseInt(addQty || '1', 10) || 1);
    const unitPrice =
      activeProduct.sellingPrice + (variant?.additionalPrice ?? 0);
    const primaryImg = getPrimaryProductImage(activeProduct);

    setLines((prev) => [
      ...prev,
      {
        key: `line-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        productId: activeProduct.id,
        variantId: variant?.id,
        name: activeProduct.name,
        sku: variant?.sku || activeProduct.sku || 'KS-ITEM',
        variantName: variant?.name ?? '',
        image: primaryImg?.url,
        unitPrice,
        quantity: qty,
      },
    ]);
    setError(null);
  };

  const handleAddCustomProduct = () => {
    const nameTrim = customItemName.trim();
    const priceNum = Number.parseFloat(customItemPrice);
    const qtyNum = Math.max(1, Number.parseInt(customItemQty || '1', 10) || 1);
    if (!nameTrim || !Number.isFinite(priceNum) || priceNum < 0) {
      setError('Enter a valid item name and unit price.');
      return;
    }
    setLines((prev) => [
      ...prev,
      {
        key: `line-custom-${Date.now()}`,
        name: nameTrim,
        sku: 'CUSTOM',
        variantName: '',
        unitPrice: priceNum,
        quantity: qtyNum,
      },
    ]);
    setCustomItemName('');
    setCustomItemPrice('');
    setCustomItemQty('1');
    setError(null);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();

    let resolvedCustomer: OrderCustomer;
    if (customerMode === 'existing' && selectedCustomerObj) {
      resolvedCustomer = {
        ...selectedCustomerObj,
        address: { ...selectedCustomerObj.address },
      };
    } else {
      if (!customerName.trim()) {
        setError('Please enter customer name.');
        return;
      }
      const digits = phone.replace(/\D/g, '');
      if (digits.length < 7) {
        setError('Please enter a valid customer mobile number.');
        return;
      }
      if (!addressLine1.trim() || !city.trim()) {
        setError('Please enter delivery address and city.');
        return;
      }
      resolvedCustomer = {
        id: `cust-${Date.now()}`,
        name: customerName.trim(),
        businessName: businessName.trim() || undefined,
        phone: phone.trim(),
        email: email.trim() || undefined,
        address: {
          line1: addressLine1.trim(),
          city: city.trim(),
          state: stateName.trim() || 'India',
          postalCode: postalCode.trim(),
        },
      };
    }

    if (lines.length === 0) {
      setError('Add at least one product to create the order.');
      return;
    }

    const orderItems: OrderItem[] = lines.map((l) => ({
      id: l.key,
      productId: l.productId,
      name: l.name,
      image: l.image,
      sku: l.sku,
      variantName: l.variantName || undefined,
      quantity: l.quantity,
      unitPrice: l.unitPrice,
      totalPrice: l.unitPrice * l.quantity,
    }));

    const totals = calculateOrderTotals({
      items: orderItems,
      discount: Number.parseFloat(discount) || 0,
      tax: Number.parseFloat(tax) || 0,
      shippingCost: Number.parseFloat(shippingCost) || 0,
    });

    const nowIso = new Date().toISOString();
    const orderNum = `KS-${Math.floor(5100 + Math.random() * 4800)}`;

    const timeline = [
      {
        id: createOrderTimelineId(),
        previousStatus: null,
        newStatus: initialStatus,
        description: `Manual order created in Merchant Portal (${initialStatus})`,
        timestamp: nowIso,
        type: 'created' as const,
      },
    ];

    const createdOrder: Order = {
      id: createOrderId(),
      orderNumber: orderNum,
      orderDate: nowIso,
      orderStatus: initialStatus,
      paymentStatus: 'Pending',
      paymentMethod,
      orderSource: 'Manual Portal Order',
      customer: resolvedCustomer,
      items: orderItems,
      ...totals,
      customerNotes: customerNotes.trim(),
      merchantNotes: '',
      timeline,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    onCreateOrder(createdOrder);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-manual-order-title"
      className="fixed inset-0 z-[75] flex items-end justify-center bg-[#020612]/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl border border-[#1E2D47] bg-[#0D1729] shadow-2xl sm:rounded-3xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-[#1E2D47] bg-[#091224] px-5 py-4">
          <div>
            <h2
              id="create-manual-order-title"
              className="font-display text-lg font-bold text-white"
            >
              Create Manual Order
            </h2>
            <p className="text-xs text-[#94A3B8]">
              Record a phone, walk-in, or WhatsApp wholesale order without modifying catalogue prices.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#94A3B8] hover:bg-[#101C32] hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {error && (
            <p
              role="alert"
              className="rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-2.5 text-xs font-medium text-rose-200"
            >
              {error}
            </p>
          )}

          {/* 1. Customer Selection */}
          <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-4 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-white">
                Customer Details
              </h3>
              <div className="inline-flex rounded-xl border border-[#1E2D47] bg-[#050B18] p-1">
                <button
                  type="button"
                  disabled={uniqueExistingCustomers.length === 0}
                  onClick={() => setCustomerMode('existing')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold ${
                    customerMode === 'existing'
                      ? 'bg-[#1261FF] text-white'
                      : 'text-[#94A3B8] hover:text-white disabled:opacity-40'
                  }`}
                >
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Existing Customer</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCustomerMode('new')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold ${
                    customerMode === 'new'
                      ? 'bg-[#1261FF] text-white'
                      : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>New Customer</span>
                </button>
              </div>
            </div>

            {customerMode === 'existing' && uniqueExistingCustomers.length > 0 ? (
              <div className="space-y-2.5">
                <select
                  value={selectedExistingCustomerId}
                  onChange={(e) => setSelectedExistingCustomerId(e.target.value)}
                  aria-label="Select existing customer"
                  className="h-11 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                >
                  {uniqueExistingCustomers.map((cust) => (
                    <option key={cust.id} value={cust.id}>
                      {cust.name}
                      {cust.businessName ? ` (${cust.businessName})` : ''} ·{' '}
                      {cust.phone}
                    </option>
                  ))}
                </select>
                {selectedCustomerObj && (
                  <p className="text-xs text-[#94A3B8]">
                    Delivery: {selectedCustomerObj.address.line1},{' '}
                    {selectedCustomerObj.address.city},{' '}
                    {selectedCustomerObj.address.state}{' '}
                    {selectedCustomerObj.address.postalCode}
                  </p>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#CBD5E1]">
                    Customer Name <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Amit Agrawal"
                    className="mt-1 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs sm:text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#CBD5E1]">
                    Mobile Number <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98260 12345"
                    className="mt-1 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs sm:text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#CBD5E1]">
                    Business / Shop Name
                  </label>
                  <input
                    type="text"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="Agrawal Traders"
                    className="mt-1 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs sm:text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#CBD5E1]">
                    Email (Optional)
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="orders@firm.in"
                    className="mt-1 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs sm:text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#CBD5E1]">
                    Delivery Address <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={addressLine1}
                    onChange={(e) => setAddressLine1(e.target.value)}
                    placeholder="Shop / Godown Street Address"
                    className="mt-1 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs sm:text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2 sm:col-span-2">
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="City *"
                    className="h-10 rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs text-white focus:border-[#00C6E8] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    placeholder="State"
                    className="h-10 rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs text-white focus:border-[#00C6E8] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="PIN Code"
                    className="h-10 rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs text-white focus:border-[#00C6E8] focus:outline-none"
                  />
                </div>
              </div>
            )}
          </section>

          {/* 2. Select Products from Existing KivoSell Inventory */}
          <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-4 space-y-3.5">
            <h3 className="font-display text-sm font-bold text-white">
              Order Products
            </h3>

            {existingProducts.length > 0 && (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12 items-end">
                <div className="sm:col-span-5">
                  <label className="block text-[11px] font-semibold text-[#94A3B8]">
                    Select Existing Product
                  </label>
                  <select
                    value={selectedProductId}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                    className="mt-1 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs text-white focus:border-[#00C6E8] focus:outline-none"
                  >
                    {existingProducts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} (₹{p.sellingPrice})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-[11px] font-semibold text-[#94A3B8]">
                    Variant
                  </label>
                  <select
                    value={selectedVariantId}
                    onChange={(e) => setSelectedVariantId(e.target.value)}
                    disabled={!activeProduct || activeProduct.variants.length === 0}
                    className="mt-1 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs text-white disabled:opacity-50 focus:border-[#00C6E8] focus:outline-none"
                  >
                    {!activeProduct || activeProduct.variants.length === 0 ? (
                      <option value="">Standard</option>
                    ) : (
                      activeProduct.variants.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.name} (
                          {v.additionalPrice >= 0 ? '+' : ''}
                          ₹{v.additionalPrice})
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-[#94A3B8]">
                    Qty
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={addQty}
                    onChange={(e) => setAddQty(e.target.value)}
                    className="mt-1 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs tabular-nums text-white focus:border-[#00C6E8] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <button
                    type="button"
                    onClick={handleAddExistingProduct}
                    className="inline-flex h-10 w-full items-center justify-center gap-1 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-3 text-xs font-semibold text-white"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add</span>
                  </button>
                </div>
              </div>
            )}

            {/* Quick Custom Line Item */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-12 items-end border-t border-[#1E2D47] pt-3">
              <div className="sm:col-span-5">
                <label className="block text-[11px] font-semibold text-[#94A3B8]">
                  Or Add Custom Line Item
                </label>
                <input
                  type="text"
                  value={customItemName}
                  onChange={(e) => setCustomItemName(e.target.value)}
                  placeholder="Product name"
                  className="mt-1 h-9 w-full rounded-lg border border-[#1E2D47] bg-[#050B18] px-3 text-xs text-white focus:border-[#00C6E8] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-[11px] font-semibold text-[#94A3B8]">
                  Unit Price (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={customItemPrice}
                  onChange={(e) => setCustomItemPrice(e.target.value)}
                  placeholder="150"
                  className="mt-1 h-9 w-full rounded-lg border border-[#1E2D47] bg-[#050B18] px-3 text-xs tabular-nums text-white focus:border-[#00C6E8] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-[#94A3B8]">
                  Qty
                </label>
                <input
                  type="number"
                  min="1"
                  value={customItemQty}
                  onChange={(e) => setCustomItemQty(e.target.value)}
                  className="mt-1 h-9 w-full rounded-lg border border-[#1E2D47] bg-[#050B18] px-3 text-xs tabular-nums text-white focus:border-[#00C6E8] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <button
                  type="button"
                  onClick={handleAddCustomProduct}
                  className="inline-flex h-9 w-full items-center justify-center rounded-lg border border-[#1E2D47] bg-[#0D1729] px-3 text-xs font-semibold text-[#00C6E8] hover:border-[#00C6E8]/50"
                >
                  Add Item
                </button>
              </div>
            </div>

            {lines.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#1E2D47] bg-[#050B18] px-4 py-5 text-center text-xs text-[#94A3B8]">
                No items added to this order yet.
              </div>
            ) : (
              <ul className="divide-y divide-[#1E2D47] rounded-xl border border-[#1E2D47] bg-[#050B18]">
                {lines.map((line) => (
                  <li
                    key={line.key}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Package className="h-4 w-4 shrink-0 text-[#00C6E8]" aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="font-semibold text-white truncate">
                          {line.name}
                        </p>
                        <p className="text-[11px] tabular-nums text-[#94A3B8]">
                          {line.variantName ? `${line.variantName} · ` : ''}
                          {line.quantity} × {formatMoney(line.unitPrice, 'INR')}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-bold tabular-nums text-[#00C6E8]">
                        {formatMoney(line.unitPrice * line.quantity, 'INR')}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setLines((prev) => prev.filter((l) => l.key !== line.key))
                        }
                        aria-label={`Remove ${line.name}`}
                        className="text-rose-300 hover:text-rose-200"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* 3. Charges, Payment Method, Initial Status & Notes */}
          <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-4 space-y-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1]">
                  Discount (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                  className="mt-1 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs tabular-nums text-white focus:border-[#00C6E8] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1]">
                  Tax (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={tax}
                  onChange={(e) => setTax(e.target.value)}
                  className="mt-1 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs tabular-nums text-white focus:border-[#00C6E8] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1]">
                  Shipping Cost (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={shippingCost}
                  onChange={(e) => setShippingCost(e.target.value)}
                  className="mt-1 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs tabular-nums text-white focus:border-[#00C6E8] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1]">
                  Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) =>
                    setPaymentMethod(e.target.value as PaymentMethod)
                  }
                  className="mt-1 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs sm:text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                >
                  {PAYMENT_METHOD_LIST.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1]">
                  Initial Order Status
                </label>
                <select
                  value={initialStatus}
                  onChange={(e) =>
                    setInitialStatus(e.target.value as OrderStatus)
                  }
                  className="mt-1 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs sm:text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                >
                  <option value="Unconfirmed">Unconfirmed (Default)</option>
                  <option value="Confirmed">Confirmed</option>
                  <option value="Accepted">Accepted</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#CBD5E1]">
                Customer Notes
              </label>
              <textarea
                rows={2}
                value={customerNotes}
                onChange={(e) => setCustomerNotes(e.target.value)}
                placeholder="Delivery preferences or packing instructions..."
                className="mt-1 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] p-3 text-xs text-white focus:border-[#00C6E8] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2D47] pt-3 text-xs tabular-nums">
              <span className="text-[#94A3B8]">
                {previewTotals.totalQuantity} total units · Subtotal{' '}
                {formatMoney(previewTotals.subtotal, 'INR')}
              </span>
              <span className="font-display text-base font-bold text-[#00C6E8]">
                Grand Total: {formatMoney(previewTotals.grandTotal, 'INR')}
              </span>
            </div>
          </section>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[#1E2D47] bg-[#091224] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[42px] items-center rounded-xl border border-[#1E2D47] bg-[#101C32] px-4 text-xs sm:text-sm font-semibold text-[#CBD5E1] hover:text-white"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="inline-flex min-h-[42px] items-center rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-5 text-xs sm:text-sm font-semibold text-white hover:brightness-110"
          >
            Create Order
          </button>
        </div>
      </form>
    </div>
  );
}

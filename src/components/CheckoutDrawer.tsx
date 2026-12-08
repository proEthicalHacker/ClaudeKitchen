import { useEffect, useMemo, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertCircle,
  Camera,
  Check,
  Copy,
  ExternalLink,
  MessageCircle,
  Minus,
  Plus,
  QrCode,
  ShoppingBag,
  Smartphone,
  Trash2,
  X,
} from 'lucide-react';
import type { KitchenConfig } from '../data/menu';
import {
  buildUpiUri,
  buildWhatsAppOrderMessage,
  buildWhatsAppUrl,
  formatRupees,
  generateOrderId,
  sanitizePhoneDigits,
  type CartEntry,
  type CustomerDetails,
} from '../utils/whatsapp';
import { VegMark } from './VegMark';

interface CheckoutDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  entries: CartEntry[];
  kitchen: KitchenConfig;
  onIncrement: (itemId: string) => void;
  onDecrement: (itemId: string) => void;
  onClearCart: () => void;
}

interface FormErrors {
  name?: string;
  phone?: string;
  upiPaid?: string;
  upiRef?: string;
}

interface PlacedOrderRecord {
  orderId: string;
  items: { name: string; quantity: number; lineTotal: number }[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  upiRef: string;
  whatsappUrl: string;
  messageText: string;
  customerName: string;
  customerPhone: string;
}

export function CheckoutDrawer({
  isOpen,
  onClose,
  entries,
  kitchen,
  onIncrement,
  onDecrement,
  onClearCart,
}: CheckoutDrawerProps) {
  const [orderId, setOrderId] = useState<string>(() => generateOrderId());
  const [upiRef, setUpiRef] = useState('');
  const [upiPaidConfirmed, setUpiPaidConfirmed] = useState(false);
  const [customer, setCustomer] = useState<CustomerDetails>({
    name: '',
    phone: '',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [copiedPhonePe, setCopiedPhonePe] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<PlacedOrderRecord | null>(null);

  const nameInputRef = useRef<HTMLInputElement>(null);
  const phoneInputRef = useRef<HTMLInputElement>(null);
  const paidCheckboxRef = useRef<HTMLInputElement>(null);
  const utrInputRef = useRef<HTMLInputElement>(null);

  // Lock background scroll & bind Escape key while drawer is open
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  // If user adds fresh items after a previous completed order, show the active cart
  useEffect(() => {
    if (isOpen && entries.length > 0 && placedOrder) {
      setPlacedOrder(null);
    }
  }, [isOpen, entries.length, placedOrder]);

  const subtotal = useMemo(
    () => entries.reduce((sum, entry) => sum + entry.item.price * entry.quantity, 0),
    [entries],
  );

  const itemCount = useMemo(
    () => entries.reduce((sum, entry) => sum + entry.quantity, 0),
    [entries],
  );

  const deliveryFee =
    entries.length === 0
      ? 0
      : kitchen.freeDeliveryAbove > 0 && subtotal >= kitchen.freeDeliveryAbove
        ? 0
        : kitchen.deliveryFee;

  const total = subtotal + deliveryFee;

  const remainingForFreeDelivery = Math.max(0, kitchen.freeDeliveryAbove - subtotal);
  const remainingForMinOrder = Math.max(0, kitchen.minOrderAmount - subtotal);
  const meetsMinOrder = remainingForMinOrder === 0;

  const hasValidUpiId = Boolean(kitchen.upiId && kitchen.upiId.includes('@'));

  const upiUri = useMemo(
    () =>
      hasValidUpiId
        ? buildUpiUri({
            upiId: kitchen.upiId,
            payeeName: kitchen.upiPayeeName || kitchen.kitchenName,
            amount: total,
            orderId,
          })
        : '',
    [hasValidUpiId, kitchen.upiId, kitchen.upiPayeeName, kitchen.kitchenName, total, orderId],
  );

  const orderMessage = useMemo(
    () =>
      buildWhatsAppOrderMessage({
        orderId,
        kitchen,
        entries,
        subtotal,
        deliveryFee,
        total,
        upiRef,
        customer,
      }),
    [orderId, kitchen, entries, subtotal, deliveryFee, total, upiRef, customer],
  );

  const whatsappUrl = useMemo(
    () => buildWhatsAppUrl(kitchen.whatsappNumber, orderMessage),
    [kitchen.whatsappNumber, orderMessage],
  );

  const phoneDigits = sanitizePhoneDigits(customer.phone);
  const trimmedUpiRef = upiRef.trim();
  const isOnlinePaymentReady = upiPaidConfirmed && trimmedUpiRef.length >= 6;
  const isFormValid =
    kitchen.isAcceptingOrders &&
    entries.length > 0 &&
    meetsMinOrder &&
    customer.name.trim().length >= 2 &&
    phoneDigits.length >= 10 &&
    isOnlinePaymentReady;

  const validateAndShowErrors = (): boolean => {
    const nextErrors: FormErrors = {};
    if (customer.name.trim().length < 2) {
      nextErrors.name = 'Please enter your name.';
    }
    if (phoneDigits.length < 10) {
      nextErrors.phone = 'Please enter a valid 10-digit phone number.';
    }
    if (!upiPaidConfirmed) {
      nextErrors.upiPaid =
        'First complete the online payment and tick "I have completed the online payment".';
    } else if (trimmedUpiRef.length < 6) {
      nextErrors.upiRef =
        'Please enter a valid UTR / Transaction Reference Number (at least 6 characters).';
    }

    setErrors(nextErrors);

    // Smoothly scroll the first missing field into view on mobile
    if (nextErrors.name) {
      nameInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      nameInputRef.current?.focus();
    } else if (nextErrors.phone) {
      phoneInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      phoneInputRef.current?.focus();
    } else if (nextErrors.upiPaid) {
      paidCheckboxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      paidCheckboxRef.current?.focus();
    } else if (nextErrors.upiRef) {
      utrInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      utrInputRef.current?.focus();
    }

    return Object.keys(nextErrors).length === 0;
  };

  const handleConfirmDirectWhatsApp = () => {
    if (!kitchen.isAcceptingOrders || !meetsMinOrder || !validateAndShowErrors()) return;
    setPlacedOrder({
      orderId,
      items: entries.map(({ item, quantity }) => ({
        name: item.name,
        quantity,
        lineTotal: item.price * quantity,
      })),
      subtotal,
      deliveryFee,
      total,
      upiRef: trimmedUpiRef,
      whatsappUrl,
      messageText: orderMessage,
      customerName: customer.name.trim(),
      customerPhone: customer.phone.trim(),
    });
    onClearCart();
    setOrderId(generateOrderId());
    setUpiRef('');
    setUpiPaidConfirmed(false);
    setErrors({});
  };

  const handleCopyUpi = async () => {
    if (!kitchen.upiId) return;
    try {
      await navigator.clipboard.writeText(kitchen.upiId);
      setCopiedUpi(true);
      window.setTimeout(() => setCopiedUpi(false), 2000);
    } catch {
      // Clipboard blocked in restricted iframe
    }
  };

  const handleCopyPhonePe = async () => {
    if (!kitchen.phonePeNumber) return;
    try {
      await navigator.clipboard.writeText(kitchen.phonePeNumber);
      setCopiedPhonePe(true);
      window.setTimeout(() => setCopiedPhonePe(false), 2000);
    } catch {
      // Clipboard blocked in restricted iframe
    }
  };

  const handleCopyOrderMessage = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMsg(true);
      window.setTimeout(() => setCopiedMsg(false), 2000);
    } catch {
      // Clipboard blocked in restricted iframe
    }
  };

  const handleStartFreshOrder = () => {
    setPlacedOrder(null);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-end bg-black/45 backdrop-blur-[1px] sm:items-stretch"
      role="dialog"
      aria-modal="true"
      aria-label="Order Bag and Checkout"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-[94dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:h-full sm:rounded-none">
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-[#E5E5E0] px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2 className="truncate font-display text-xl font-semibold text-[#1A1918]">
              {placedOrder ? 'Send Payment Screenshot' : 'Your Order'}
            </h2>
            {!placedOrder && entries.length > 0 && (
              <p className="mt-0.5 text-xs text-[#63615C] tabular-nums">
                {itemCount} {itemCount === 1 ? 'item' : 'items'} · Direct kitchen pricing
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#63615C] transition-colors hover:bg-[#F7F7F5] hover:text-[#1A1918] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B93815]"
            aria-label="Close order drawer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6 sm:py-6">
          {placedOrder ? (
            <div className="space-y-6">
              <div className="flex flex-col items-center rounded-2xl border border-[#F5D0A9] bg-[#FFFBEB] px-6 py-7 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#B93815] text-white">
                  <Camera className="h-6 w-6" strokeWidth={2} />
                </div>
                <h3 className="mt-3.5 font-display text-xl font-semibold text-[#7C2D12]">
                  Order #{placedOrder.orderId} · Screenshot Required
                </h3>
                <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-[#9A3412]">
                  WhatsApp has opened with your order &amp; UTR number. Please send your{' '}
                  <strong>payment screenshot</strong> in the WhatsApp chat — {kitchen.kitchenName}{' '}
                  will confirm your order only after verifying the screenshot.
                </p>
              </div>

              <div className="rounded-xl border border-[#E5E5E0] bg-white p-5">
                <div className="mb-3 flex items-center justify-between border-b border-[#F0EFEA] pb-3 text-sm">
                  <span className="font-semibold text-[#1A1918]">Order Summary</span>
                  <span className="text-xs font-medium text-[#63615C] tabular-nums">
                    #{placedOrder.orderId}
                  </span>
                </div>

                <ul className="space-y-2 text-sm">
                  {placedOrder.items.map((item, idx) => (
                    <li
                      key={`${item.name}-${idx}`}
                      className="flex items-center justify-between gap-3"
                    >
                      <span className="text-[#4A4844]">
                        {item.name} × {item.quantity}
                      </span>
                      <span className="font-medium text-[#1A1918] tabular-nums">
                        {formatRupees(item.lineTotal)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-3.5 space-y-1.5 border-t border-[#F0EFEA] pt-3 text-sm">
                  <div className="flex items-center justify-between gap-3 text-[#63615C]">
                    <span>Customer</span>
                    <span className="truncate font-medium text-[#1A1918] tabular-nums">
                      {placedOrder.customerName} · {placedOrder.customerPhone}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3 text-[#63615C]">
                    <span>Payment Mode</span>
                    <span className="font-medium text-[#1A1918]">
                      Online Payment (Pending Screenshot)
                    </span>
                  </div>
                  {placedOrder.upiRef && (
                    <div className="flex items-center justify-between gap-3 text-[#63615C]">
                      <span>UTR Number</span>
                      <span className="font-medium text-[#1A1918] tabular-nums">
                        {placedOrder.upiRef}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between border-t border-[#E5E5E0] pt-2.5 text-base font-semibold text-[#1A1918]">
                    <span>Total Paid</span>
                    <span className="tabular-nums">{formatRupees(placedOrder.total)}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <a
                  href={placedOrder.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[#15803D] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#166534] whitespace-nowrap"
                >
                  <MessageCircle className="h-4 w-4" />
                  Open WhatsApp &amp; Send Screenshot
                </a>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleCopyOrderMessage(placedOrder.messageText)}
                    className="flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#E5E5E0] bg-white px-4 py-2.5 text-sm font-medium text-[#1A1918] hover:bg-[#F7F7F5] whitespace-nowrap"
                  >
                    {copiedMsg ? (
                      <>
                        <Check className="h-4 w-4 text-[#15803D]" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        Copy Details
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleStartFreshOrder}
                    className="flex min-h-[44px] cursor-pointer items-center justify-center rounded-lg border border-[#E5E5E0] bg-white px-4 py-2.5 text-sm font-medium text-[#1A1918] hover:bg-[#F7F7F5] whitespace-nowrap"
                  >
                    Back to Menu
                  </button>
                </div>
              </div>
            </div>
          ) : entries.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-[#E5E5E0] bg-[#F7F7F5] text-[#63615C]">
                <ShoppingBag className="h-5 w-5" />
              </div>
              <h3 className="text-base font-semibold text-[#1A1918]">Your bag is empty</h3>
              <p className="mt-1.5 max-w-xs text-sm text-[#63615C]">
                Add fresh tawa rotis, homestyle sabji, or a complete thali from the menu to place your order.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-6 inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-lg bg-[#1A1918] px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#B93815] whitespace-nowrap"
              >
                Browse Menu
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {!kitchen.isAcceptingOrders && (
                <div className="flex items-start gap-2.5 rounded-xl border border-[#F5C2B4] bg-[#FFF7F5] p-4 text-xs leading-relaxed text-[#9A2E10]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#B93815]" />
                  <div>
                    <p className="font-semibold">Kitchen Currently Closed</p>
                    <p className="mt-0.5">{kitchen.closedNotice}</p>
                  </div>
                </div>
              )}

              {/* Itemized List */}
              <section aria-label="Selected dishes">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[#1A1918]">Items</h3>
                  <button
                    type="button"
                    onClick={onClearCart}
                    className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#63615C] hover:text-[#B93815]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Clear all
                  </button>
                </div>

                <ul className="divide-y divide-[#F0EFEA] border-y border-[#E5E5E0]">
                  {entries.map(({ item, quantity }) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-3 py-3.5"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <VegMark />
                          <span className="truncate text-sm font-medium text-[#1A1918]">
                            {item.name}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-[#63615C] tabular-nums">
                          {formatRupees(item.price)} each
                        </p>
                      </div>

                      <div className="flex items-center gap-2.5 sm:gap-3">
                        <div className="inline-flex items-center rounded-md border border-[#E5E5E0] bg-white">
                          <button
                            type="button"
                            onClick={() => onDecrement(item.id)}
                            className="flex h-8 w-8 cursor-pointer items-center justify-center text-[#1A1918] hover:bg-[#F7F7F5]"
                            aria-label={`Remove one ${item.name}`}
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="min-w-[24px] text-center text-xs font-semibold tabular-nums">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onIncrement(item.id)}
                            className="flex h-8 w-8 cursor-pointer items-center justify-center text-[#1A1918] hover:bg-[#F7F7F5]"
                            aria-label={`Add one ${item.name}`}
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <span className="w-14 text-right text-sm font-semibold text-[#1A1918] tabular-nums sm:w-16">
                          {formatRupees(item.price * quantity)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>

                {/* Bill Breakdown */}
                <div className="mt-4 space-y-2 text-sm">
                  <div className="flex items-center justify-between text-[#63615C]">
                    <span>Item Total</span>
                    <span className="tabular-nums">{formatRupees(subtotal)}</span>
                  </div>
                  <div className="flex items-center justify-between text-[#63615C]">
                    <span>Delivery Charge</span>
                    <span className="tabular-nums">
                      {deliveryFee === 0 ? (
                        <span className="font-medium text-[#15803D]">Free</span>
                      ) : (
                        formatRupees(deliveryFee)
                      )}
                    </span>
                  </div>
                  {remainingForMinOrder > 0 && (
                    <p className="text-xs font-medium text-[#B93815]">
                      Minimum order is {formatRupees(kitchen.minOrderAmount)}. Add{' '}
                      {formatRupees(remainingForMinOrder)} more to proceed.
                    </p>
                  )}
                  {remainingForFreeDelivery > 0 && kitchen.freeDeliveryAbove > 0 && (
                    <p className="text-xs text-[#63615C]">
                      Add {formatRupees(remainingForFreeDelivery)} more for free delivery.
                    </p>
                  )}
                  <div className="flex items-center justify-between border-t border-[#E5E5E0] pt-3 text-base font-semibold text-[#1A1918]">
                    <span>Total Payable</span>
                    <span className="tabular-nums">{formatRupees(total)}</span>
                  </div>
                </div>
              </section>

              {/* Simple Customer Details — Only Name & Phone */}
              <section
                aria-label="Customer details"
                className="space-y-3.5 border-t border-[#E5E5E0] pt-6"
              >
                <h3 className="text-sm font-semibold text-[#1A1918]">Your Details</h3>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="cust-name"
                      className="mb-1 block text-xs font-medium text-[#4A4844]"
                    >
                      Your Name *
                    </label>
                    <input
                      ref={nameInputRef}
                      id="cust-name"
                      type="text"
                      autoComplete="name"
                      value={customer.name}
                      onChange={(e) => {
                        setCustomer((prev) => ({ ...prev, name: e.target.value }));
                        if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                      }}
                      placeholder="Rahul Sharma"
                      className="w-full rounded-lg border border-[#D8D6CE] bg-white px-3.5 py-2.5 text-sm text-[#1A1918] placeholder:text-[#9A968E] focus:border-[#1A1918] focus:outline-none"
                    />
                    {errors.name && (
                      <p className="mt-1 text-xs font-medium text-[#B93815]">{errors.name}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="cust-phone"
                      className="mb-1 block text-xs font-medium text-[#4A4844]"
                    >
                      Phone Number *
                    </label>
                    <input
                      ref={phoneInputRef}
                      id="cust-phone"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel"
                      value={customer.phone}
                      onChange={(e) => {
                        setCustomer((prev) => ({ ...prev, phone: e.target.value }));
                        if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
                      }}
                      placeholder="9876543210"
                      className="w-full rounded-lg border border-[#D8D6CE] bg-white px-3.5 py-2.5 text-sm text-[#1A1918] tabular-nums placeholder:text-[#9A968E] focus:border-[#1A1918] focus:outline-none"
                    />
                    {errors.phone && (
                      <p className="mt-1 text-xs font-medium text-[#B93815]">{errors.phone}</p>
                    )}
                  </div>
                </div>
              </section>

              {/* Online Payment Only Section */}
              <section
                aria-label="Online payment"
                className="space-y-4 border-t border-[#E5E5E0] pt-6"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <QrCode className="h-4 w-4 text-[#1A1918]" />
                    <h3 className="text-sm font-semibold text-[#1A1918]">
                      Online Payment (QR / PhonePe / UPI)
                    </h3>
                  </div>
                  <span className="text-xs font-semibold text-[#1A1918] tabular-nums">
                    {formatRupees(total)}
                  </span>
                </div>

                <div className="space-y-4 rounded-xl border border-[#E5E5E0] bg-[#F7F7F5] p-4 sm:p-5">
                  {/* Step 1: QR Scanner (Custom Uploaded QR or Auto-Generated UPI QR) */}
                  {(kitchen.customQrDataUrl || hasValidUpiId) && (
                    <div className="flex flex-col items-center text-center sm:flex-row sm:items-start sm:gap-5 sm:text-left">
                      <div className="shrink-0 overflow-hidden rounded-lg border border-[#E5E5E0] bg-white p-2.5">
                        {kitchen.customQrDataUrl ? (
                          <img
                            src={kitchen.customQrDataUrl}
                            alt={`${kitchen.kitchenName} Payment QR Code`}
                            className="h-40 w-40 object-contain"
                          />
                        ) : (
                          <QRCodeSVG
                            value={upiUri}
                            size={152}
                            level="M"
                            bgColor="#FFFFFF"
                            fgColor="#1A1918"
                          />
                        )}
                      </div>

                      <div className="mt-4 flex-1 sm:mt-0">
                        <p className="text-sm font-semibold text-[#1A1918] tabular-nums">
                          1. Scan &amp; Pay {formatRupees(total)}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-[#63615C]">
                          {kitchen.customQrDataUrl
                            ? `Scan this QR with PhonePe, GPay, or Paytm and pay ${formatRupees(total)} (Order ${orderId}).`
                            : `Scan with any UPI app. Amount and Order ID (${orderId}) are pre-filled automatically.`}
                        </p>

                        {hasValidUpiId && (
                          <div className="mt-3 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                            <span className="text-xs font-medium text-[#1A1918] break-all">
                              UPI ID: {kitchen.upiId}
                            </span>
                            <button
                              type="button"
                              onClick={handleCopyUpi}
                              className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#B93815] hover:underline"
                            >
                              {copiedUpi ? (
                                <>
                                  <Check className="h-3 w-3" />
                                  Copied
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3 w-3" />
                                  Copy
                                </>
                              )}
                            </button>
                          </div>
                        )}

                        {hasValidUpiId && (
                          <a
                            href={upiUri}
                            className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#1A1918] underline underline-offset-4 hover:text-[#B93815]"
                          >
                            Open UPI App on Phone
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Direct PhonePe Number Option */}
                  {kitchen.phonePeNumber && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E5E5E0] bg-white px-3.5 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#5F259F] text-white">
                          <Smartphone className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-[11px] font-medium uppercase tracking-wide text-[#63615C]">
                            Pay via PhonePe Number
                          </p>
                          <p className="text-sm font-semibold text-[#1A1918] tabular-nums">
                            {kitchen.phonePeNumber}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleCopyPhonePe}
                        className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-md border border-[#E5E5E0] bg-[#F7F7F5] px-3 py-1.5 text-xs font-semibold text-[#1A1918] transition-colors hover:border-[#5F259F] hover:text-[#5F259F] whitespace-nowrap"
                      >
                        {copiedPhonePe ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-[#15803D]" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Copy Number
                          </>
                        )}
                      </button>
                    </div>
                  )}

                  <div className="space-y-3.5 border-t border-[#E5E5E0] pt-4">
                    {/* Step 2: Confirm Payment Completed Checkbox */}
                    <div>
                      <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-[#E5E5E0] bg-white px-3.5 py-3 text-xs text-[#1A1918]">
                        <input
                          ref={paidCheckboxRef}
                          type="checkbox"
                          checked={upiPaidConfirmed}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            setUpiPaidConfirmed(checked);
                            if (errors.upiPaid) {
                              setErrors((prev) => ({ ...prev, upiPaid: undefined }));
                            }
                            if (!checked && errors.upiRef) {
                              setErrors((prev) => ({ ...prev, upiRef: undefined }));
                            }
                          }}
                          className="mt-0.5 h-4 w-4 shrink-0 rounded border-[#D8D6CE] accent-[#15803D]"
                        />
                        <span className="leading-relaxed">
                          <strong className="font-semibold">
                            2. I have completed the {formatRupees(total)} online payment *
                          </strong>
                          <span className="mt-0.5 block text-[11px] text-[#63615C]">
                            Tick this after paying via QR code or PhonePe to enter your UTR number.
                          </span>
                        </span>
                      </label>
                      {errors.upiPaid && (
                        <p className="mt-1.5 text-xs font-medium text-[#B93815]">
                          {errors.upiPaid}
                        </p>
                      )}
                    </div>

                    {/* Step 3: Mandatory UTR Number (unlocked once payment checkbox is ticked) */}
                    {upiPaidConfirmed && (
                      <div>
                        <label
                          htmlFor="upi-ref"
                          className="mb-1 block text-xs font-medium text-[#4A4844]"
                        >
                          3. Enter UTR / Transaction Reference Number *
                        </label>
                        <input
                          ref={utrInputRef}
                          id="upi-ref"
                          type="text"
                          value={upiRef}
                          onChange={(e) => {
                            setUpiRef(e.target.value);
                            if (errors.upiRef) {
                              setErrors((prev) => ({ ...prev, upiRef: undefined }));
                            }
                          }}
                          placeholder="e.g. 432918273645"
                          className="w-full rounded-lg border border-[#D8D6CE] bg-white px-3 py-2.5 text-xs text-[#1A1918] tabular-nums placeholder:text-[#9A968E] focus:border-[#1A1918] focus:outline-none"
                        />
                        {errors.upiRef && (
                          <p className="mt-1 text-xs font-medium text-[#B93815]">
                            {errors.upiRef}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Step 4 Notice: WhatsApp Screenshot Required for Confirmation */}
                    <div className="flex items-start gap-2 rounded-lg border border-[#F5D0A9] bg-[#FFFBEB] px-3 py-2.5 text-[11px] leading-relaxed text-[#9A3412]">
                      <Camera className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B93815]" />
                      <span>
                        After clicking <strong>Place Order on WhatsApp</strong>, please send your{' '}
                        <strong>payment screenshot</strong> in WhatsApp chat. Your order will be
                        confirmed only after payment screenshot verification.
                      </span>
                    </div>
                  </div>
                </div>
              </section>
            </div>
          )}
        </div>

        {/* Sticky Checkout Footer — Direct WhatsApp Redirect */}
        {!placedOrder && entries.length > 0 && (
          <div className="border-t border-[#E5E5E0] bg-white px-5 pt-3.5 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:px-6 sm:py-4">
            {!kitchen.isAcceptingOrders ? (
              <div className="flex min-h-[48px] w-full items-center justify-center rounded-lg bg-[#F7F7F5] px-4 py-3 text-center text-xs font-semibold text-[#63615C]">
                Kitchen is currently closed for orders
              </div>
            ) : !meetsMinOrder ? (
              <button
                type="button"
                onClick={onClose}
                className="flex min-h-[48px] w-full cursor-pointer items-center justify-center rounded-lg bg-[#1A1918] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#B93815]"
              >
                Add {formatRupees(remainingForMinOrder)} more to order
              </button>
            ) : isFormValid ? (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleConfirmDirectWhatsApp}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-[#15803D] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#166534] whitespace-nowrap"
              >
                <MessageCircle className="h-4 w-4" />
                Place Order on WhatsApp · {formatRupees(total)}
              </a>
            ) : (
              <div className="space-y-2">
                <p className="text-center text-[11px] text-[#63615C]">
                  Complete Name, Phone, Payment tick &amp; UTR number to unlock WhatsApp order
                </p>
                <button
                  type="button"
                  onClick={validateAndShowErrors}
                  className="flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#B93815] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#9A2E10] whitespace-nowrap"
                >
                  <MessageCircle className="h-4 w-4" />
                  Place Order on WhatsApp · {formatRupees(total)}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

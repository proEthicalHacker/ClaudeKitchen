import type { KitchenConfig, MenuItem } from '../data/menu';

export type PaymentMethod = 'upi' | 'cod';

export interface CartEntry {
  item: MenuItem;
  quantity: number;
}

export interface CustomerDetails {
  name: string;
  phone: string;
}

export interface OrderSummaryPayload {
  orderId: string;
  kitchen: KitchenConfig;
  entries: CartEntry[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  paymentMethod: PaymentMethod;
  upiRef: string;
  upiPaidConfirmed: boolean;
  customer: CustomerDetails;
}

export function generateOrderId(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `RG-${num}`;
}

export function sanitizePhoneDigits(raw: string): string {
  return raw.replace(/\D/g, '');
}

export function formatRupees(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function buildUpiUri(params: {
  upiId: string;
  payeeName: string;
  amount: number;
  orderId: string;
}): string {
  const pa = encodeURIComponent(params.upiId.trim());
  const pn = encodeURIComponent(params.payeeName.trim());
  const am = params.amount.toFixed(2);
  const tn = encodeURIComponent(`Order ${params.orderId}`);
  return `upi://pay?pa=${pa}&pn=${pn}&am=${am}&cu=INR&tn=${tn}`;
}

export function buildWhatsAppOrderMessage(payload: OrderSummaryPayload): string {
  const lines: string[] = [
    `*New Order — ${payload.kitchen.kitchenName}*`,
    `Order ID: *${payload.orderId}*`,
    '',
    '*Customer Details:*',
    `Name: ${payload.customer.name.trim()}`,
    `Phone: ${payload.customer.phone.trim()}`,
    '',
    '*Items Ordered:*',
  ];

  payload.entries.forEach(({ item, quantity }, idx) => {
    lines.push(`${idx + 1}. ${item.name} × ${quantity} = ₹${item.price * quantity}`);
  });

  lines.push('');
  lines.push(`Item Total: ₹${payload.subtotal}`);
  lines.push(
    payload.deliveryFee === 0 ? 'Delivery: FREE' : `Delivery: ₹${payload.deliveryFee}`,
  );
  lines.push(`*Total Payable: ₹${payload.total}*`);
  lines.push('');

  if (payload.paymentMethod === 'upi') {
    lines.push('*Payment Mode:* Online Payment (QR / PhonePe / UPI)');
    lines.push('*Payment Status:* Paid — Pending Screenshot Verification');
    if (payload.upiRef.trim()) {
      lines.push(`*UTR / Transaction No:* ${payload.upiRef.trim()}`);
    }
    lines.push('');
    lines.push(
      '📸 *Please share your payment screenshot here.* Your order will be confirmed only after payment screenshot verification.',
    );
  } else {
    lines.push('*Payment Mode:* Cash on Delivery (COD)');
  }

  return lines.join('\n');
}

export function buildWhatsAppUrl(whatsappNumber: string, message: string): string {
  const digits = sanitizePhoneDigits(whatsappNumber);
  const formattedPhone = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${formattedPhone}?text=${encodeURIComponent(message)}`;
}

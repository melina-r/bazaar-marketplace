import { colors } from '../../styles/theme';

// Payment status is orthogonal to fulfillment status (SalesOrderStatus).
// "Pending payment" only exists on the buyer side.
export type PaymentStatus = 'pending_payment' | 'paid';

// Valores tal cual los expone el backend (OrderStatus en bazaar-orders).
// El estado de la orden es a nivel orden; el envío por vendedor vive en cada fulfillment.
export type PurchaseOrderFilterType =
  | 'all'
  | 'PENDING'
  | 'CONFIRMED'
  | 'DELIVERED'
  | 'REJECTED';

export const PURCHASE_ORDER_FILTERS: { key: PurchaseOrderFilterType; label: string }[] = [
  { key: 'all',       label: 'All' },
  { key: 'PENDING',   label: 'Pending payment' },
  { key: 'CONFIRMED', label: 'Confirmed' },
  { key: 'DELIVERED', label: 'Delivered' },
  { key: 'REJECTED',  label: 'Rejected' },
];

export const PAYMENT_STATUS_BADGE: Record<PaymentStatus, { label: string; bg: string; text: string; dot: string }> = {
  pending_payment: { label: 'PENDING PAYMENT', bg: colors.tertiaryContainer, text: colors.tertiary, dot: colors.tertiary },
  paid:            { label: 'PAID',            bg: colors.primaryContainer, text: colors.primary,  dot: colors.primary },
};

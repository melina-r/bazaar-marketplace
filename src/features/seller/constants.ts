import { colors } from '../../styles/theme';
import { ProductStatus, StockStatus } from '../products/types';

export type ListingFilterType = 'all' | 'low_stock' | 'out_of_stock';

export const LISTING_FILTERS: { key: ListingFilterType; label: string; icon: string }[] = [
  { key: 'all',           label: 'All',          icon: 'apps-outline' },
  { key: 'low_stock',     label: 'Low Stock',    icon: 'warning-outline' },
  { key: 'out_of_stock',  label: 'Out of Stock', icon: 'close-circle-outline' },
];

export const PRODUCT_STATUS_BADGE: Record<ProductStatus, { label: string; icon: string; bg: string; text: string }> = {
  active:  { label: 'ACTIVE',   icon: 'checkmark-circle-outline', bg: colors.primary,   text: colors.onPrimary },
  paused:  { label: 'PAUSED',   icon: 'pause-circle-outline',     bg: colors.textVariant, text: colors.onPrimary },
  blocked: { label: 'BLOCKED',  icon: 'ban-outline',              bg: colors.tertiary,  text: colors.onTertiary },
};

export const STOCK_STATUS_BADGE: Record<StockStatus, { label: string; icon: string; bg: string; text: string } | null> = {
  in_stock:     null,
  low_stock:    { label: 'LOW STOCK',    icon: 'warning-outline',      bg: colors.secondary, text: colors.onSecondary },
  out_of_stock: { label: 'OUT OF STOCK', icon: 'close-circle-outline', bg: colors.textVariant, text: colors.onPrimary },
};

// Valores tal cual los expone el backend (FulfillmentStatus en bazaar-orders).
export type SalesOrderStatus = 'CONFIRMED' | 'PREPARING' | 'SHIPPED' | 'DELIVERED' | 'REJECTED';

export type SalesOrderFilterType = 'all' | 'CONFIRMED' | 'PREPARING' | 'SHIPPED' | 'DELIVERED' | 'REJECTED';

export const SALES_ORDER_FILTERS: { key: SalesOrderFilterType; label: string }[] = [
  { key: 'all',       label: 'All' },
  { key: 'CONFIRMED', label: 'Confirmed' },
  { key: 'PREPARING', label: 'Preparing' },
  { key: 'SHIPPED',   label: 'Shipped' },
  { key: 'DELIVERED', label: 'Delivered' },
  { key: 'REJECTED',  label: 'Rejected' },
];

export const ORDER_STATUS_BADGE: Record<SalesOrderStatus, { label: string; bg: string; text: string; dot: string }> = {
  DELIVERED: { label: 'DELIVERED', bg: colors.primary, text: colors.onPrimary, dot: colors.onPrimary },
  SHIPPED:   { label: 'SHIPPED',   bg: colors.secondary, text: colors.onSecondary, dot: colors.onSecondary },
  PREPARING: { label: 'PREPARING', bg: colors.secondaryContainer, text: colors.secondary, dot: colors.secondary },
  CONFIRMED: { label: 'CONFIRMED', bg: colors.primaryContainer, text: colors.primary, dot: colors.primary },
  REJECTED:  { label: 'REJECTED',  bg: colors.tertiary, text: colors.onTertiary, dot: colors.onTertiary },
};

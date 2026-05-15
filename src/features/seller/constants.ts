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

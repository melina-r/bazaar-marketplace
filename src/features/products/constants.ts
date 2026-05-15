export const PRODUCT_CATEGORIES = [
  { key: 'electronics', icon: 'hardware-chip-outline' },
  { key: 'fashion',     icon: 'shirt-outline' },
  { key: 'home',        icon: 'home-outline' },
  { key: 'books',       icon: 'book-outline' },
  { key: 'toys',        icon: 'game-controller-outline' },
  { key: 'sports',      icon: 'football-outline' },
  { key: 'beauty',      icon: 'flower-outline' },
  { key: 'automotive',  icon: 'car-outline' },
  { key: 'other',       icon: 'ellipsis-horizontal-outline' },
] as const;

import type { CatalogSort } from './types';

export type SortKey = 'default' | CatalogSort;

export const SORT_OPTIONS: { key: SortKey; label: string; icon: string }[] = [
  { key: 'default',   label: 'Relevance',           icon: 'sparkles-outline' },
  { key: 'recent',    label: 'Newest first',        icon: 'time-outline' },
  { key: 'priceAsc',  label: 'Price: Low to High',  icon: 'arrow-up-outline' },
  { key: 'priceDesc', label: 'Price: High to Low',  icon: 'arrow-down-outline' },
];

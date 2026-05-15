import { useGuestStore } from '../store/useGuestStore';
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  ScrollView,
  Dimensions,
  ActivityIndicator,
  FlatList,
  Image,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { StackNavigationProp } from '@react-navigation/stack';
import { colors, typography, spacing, radius, elevation } from '../styles/theme';
import { HomeStackParamList } from '../navigation/types';
import { useProductsStore } from '../store/useProductsStore';
import { useCartStore } from '../features/cart/store/useCartStore';
import { useWishlistStore } from '../features/wishlist/store/useWishlistStore';
import { Product, CatalogSort } from '../features/products/types';
import { PRODUCT_CATEGORIES, SORT_OPTIONS, SortKey } from '../features/products/constants';

type Props = {
  navigation: StackNavigationProp<HomeStackParamList, 'Home'>;
};

type Category = { key: string; icon: React.ComponentProps<typeof Ionicons>['name'] };

const ALL_CATEGORY: Category = { key: 'all', icon: 'apps-outline' };
const CATEGORIES: Category[] = [ALL_CATEGORY, ...PRODUCT_CATEGORIES];

const SEARCH_DEBOUNCE_MS = 350;

// ── Sub-components ─────────────────────────────

function SearchBar({ value, onChange }: { value: string; onChange: (t: string) => void }) {
  return (
    <View style={styles.searchBar}>
      <Ionicons name="search-outline" size={18} color={colors.textHint} />
      <TextInput
        style={styles.searchInput}
        placeholder="Search products, sellers..."
        placeholderTextColor={colors.textHint}
        value={value}
        onChangeText={onChange}
        returnKeyType="search"
      />
      {value.length > 0 && (
        <TouchableOpacity onPress={() => onChange('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Ionicons name="close-circle" size={16} color={colors.textHint} />
        </TouchableOpacity>
      )}
    </View>
  );
}

function SortButton({ activeKey, onPress }: { activeKey: SortKey; onPress: () => void }) {
  const active = SORT_OPTIONS.find((o) => o.key === activeKey) ?? SORT_OPTIONS[0];
  return (
    <TouchableOpacity style={styles.sortButton} onPress={onPress} activeOpacity={0.7}>
      <Ionicons name="swap-vertical-outline" size={14} color={colors.textVariant} />
      <Text style={styles.sortButtonText}>{active.label}</Text>
      <Ionicons name="chevron-down" size={14} color={colors.textVariant} />
    </TouchableOpacity>
  );
}

function SortSheet({
  visible,
  activeKey,
  onSelect,
  onClose,
}: {
  visible: boolean;
  activeKey: SortKey;
  onSelect: (key: SortKey) => void;
  onClose: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.sheetBackdrop} />
      </TouchableWithoutFeedback>
      <View style={styles.sheet}>
        <View style={styles.sheetHandle} />
        <Text style={styles.sheetTitle}>Sort by</Text>
        {SORT_OPTIONS.map((opt) => {
          const isActive = opt.key === activeKey;
          return (
            <TouchableOpacity
              key={opt.key}
              style={styles.sheetOption}
              onPress={() => onSelect(opt.key)}
              activeOpacity={0.7}
            >
              <Ionicons
                name={opt.icon as any}
                size={20}
                color={isActive ? colors.primary : colors.textVariant}
              />
              <Text style={[styles.sheetOptionText, isActive && styles.sheetOptionTextActive]}>
                {opt.label}
              </Text>
              {isActive && (
                <Ionicons name="checkmark" size={20} color={colors.primary} style={styles.sheetCheck} />
              )}
            </TouchableOpacity>
          );
        })}
        <TouchableOpacity style={styles.sheetCancel} onPress={onClose} activeOpacity={0.7}>
          <Text style={styles.sheetCancelText}>Cancel</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

type PriceRange = { min?: number; max?: number };

function PriceButton({ range, onPress }: { range: PriceRange; onPress: () => void }) {
  const hasFilter = range.min !== undefined || range.max !== undefined;
  let label = 'Price';
  if (range.min !== undefined && range.max !== undefined) label = `$${range.min}–$${range.max}`;
  else if (range.min !== undefined) label = `$${range.min}+`;
  else if (range.max !== undefined) label = `Up to $${range.max}`;

  return (
    <TouchableOpacity
      style={[styles.sortButton, hasFilter && styles.filterButtonActive]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Ionicons
        name="pricetag-outline"
        size={14}
        color={hasFilter ? colors.onPrimary : colors.textVariant}
      />
      <Text style={[styles.sortButtonText, hasFilter && styles.filterButtonTextActive]}>{label}</Text>
      <Ionicons
        name="chevron-down"
        size={14}
        color={hasFilter ? colors.onPrimary : colors.textVariant}
      />
    </TouchableOpacity>
  );
}

function PriceRangeSheet({
  visible,
  minValue,
  maxValue,
  onMinChange,
  onMaxChange,
  onApply,
  onClear,
  onClose,
}: {
  visible: boolean;
  minValue: string;
  maxValue: string;
  onMinChange: (v: string) => void;
  onMaxChange: (v: string) => void;
  onApply: () => void;
  onClear: () => void;
  onClose: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.sheetBackdrop} />
      </TouchableWithoutFeedback>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.sheet}>
          <View style={styles.sheetHandle} />
          <Text style={styles.sheetTitle}>Price range</Text>
          <View style={styles.priceInputRow}>
            <View style={styles.priceInputWrap}>
              <Text style={styles.priceInputLabel}>Min price</Text>
              <View style={styles.priceInputField}>
                <Text style={styles.priceCurrency}>$</Text>
                <TextInput
                  style={styles.priceInput}
                  value={minValue}
                  onChangeText={onMinChange}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor={colors.textHint}
                  returnKeyType="next"
                />
              </View>
            </View>
            <View style={styles.priceInputDivider} />
            <View style={styles.priceInputWrap}>
              <Text style={styles.priceInputLabel}>Max price</Text>
              <View style={styles.priceInputField}>
                <Text style={styles.priceCurrency}>$</Text>
                <TextInput
                  style={styles.priceInput}
                  value={maxValue}
                  onChangeText={onMaxChange}
                  keyboardType="numeric"
                  placeholder="Any"
                  placeholderTextColor={colors.textHint}
                  returnKeyType="done"
                  onSubmitEditing={onApply}
                />
              </View>
            </View>
          </View>
          <TouchableOpacity style={styles.priceApplyButton} onPress={onApply} activeOpacity={0.8}>
            <Text style={styles.priceApplyText}>Apply</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.sheetCancel} onPress={onClear} activeOpacity={0.7}>
            <View style={styles.clearFiltersBadge}>
              <Text style={styles.clearFiltersText}>Clear filter</Text>
            </View>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function CategoryChips({ active, onSelect }: { active: string[]; onSelect: (key: string) => void }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.chipsRow}
      style={styles.chipsScroll}
    >
      {CATEGORIES.map((cat) => {
        const isActive = cat.key === 'all' ? active.length === 0 : active.includes(cat.key);
        return (
          <TouchableOpacity
            key={cat.key}
            style={[styles.chip, isActive && styles.chipActive]}
            onPress={() => onSelect(cat.key)}
            activeOpacity={0.7}
          >
            <Ionicons name={cat.icon} size={14} color={isActive ? colors.onPrimary : colors.textVariant} />
            <Text style={[styles.chipText, isActive && styles.chipTextActive]}>
              {cat.key.charAt(0).toUpperCase() + cat.key.slice(1)}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}


function ProductCard({
  product,
  onPress,
  onAddToCart,
}: {
  product: Product;
  onPress: () => void;
  onAddToCart: () => void;
}) {
  const addWishlistItem = useWishlistStore((s) => s.addItem);
  const removeWishlistItem = useWishlistStore((s) => s.removeItem);
  const isInWishlist = useWishlistStore((s) => s.isInWishlist(product.id));
  const isGuest = useGuestStore((s) => s.isGuest);
  const requireAuth = useGuestStore((s) => s.requireAuth);
  const cover = product.imageUris?.[0];

  return (
    <TouchableOpacity style={styles.productCard} onPress={onPress} activeOpacity={0.85}>
      <View style={styles.productImageWrap}>
        {cover ? (
          <Image source={{ uri: cover }} style={StyleSheet.absoluteFill} resizeMode="cover" />
        ) : (
          <View style={styles.productImagePlaceholder} />
        )}

        {product.isNew && (
          <View style={styles.newBadge}>
            <Text style={styles.newBadgeText}>NEW</Text>
          </View>
        )}

        <TouchableOpacity
          style={styles.heartButton}
          onPress={(e) => {
            e.stopPropagation();
            if (isGuest) {
              requireAuth();
            } else {
              void (isInWishlist ? removeWishlistItem(product.id) : addWishlistItem(product.id));
            }
          }}
          activeOpacity={0.7}
        >
          <Ionicons
            name={isInWishlist ? 'heart' : 'heart-outline'}
            size={16}
            color={isInWishlist ? colors.tertiary : colors.textVariant}
          />
        </TouchableOpacity>
      </View>

      <View style={styles.productInfo}>
        <Text style={styles.productCategory} numberOfLines={1}>
          {product.category.toUpperCase()}
        </Text>
        <Text style={styles.productName} numberOfLines={2}>
          {product.title}
        </Text>
        <Text style={styles.productSeller} numberOfLines={1}>
          {product.seller}
        </Text>

        <View style={styles.productBottom}>
          <Text style={styles.productPrice}>${product.price.toFixed(2)}</Text>
          <TouchableOpacity
            style={styles.addButton}
            onPress={(e) => { e.stopPropagation(); onAddToCart(); }}
            activeOpacity={0.8}
          >
            <Ionicons name="add" size={16} color={colors.onSecondary} />
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
}

// ── Screen ─────────────────────────────────────

export const HomeScreen = ({ navigation }: Props) => {
  const [search, setSearch] = useState('');
  const [activeCategories, setActiveCategories] = useState<string[]>([]);
  const [activeSort, setActiveSort] = useState<SortKey>('default');
  const [sortSheetVisible, setSortSheetVisible] = useState(false);
  const [priceSheetVisible, setPriceSheetVisible] = useState(false);
  const [minPriceText, setMinPriceText] = useState('');
  const [maxPriceText, setMaxPriceText] = useState('');
  const [activePriceRange, setActivePriceRange] = useState<PriceRange>({});

  const products = useProductsStore((s) => s.products);
  const pagination = useProductsStore((s) => s.pagination);
  const isLoading = useProductsStore((s) => s.isLoading);
  const isLoadingMore = useProductsStore((s) => s.isLoadingMore);
  const fetchProducts = useProductsStore((s) => s.fetchProducts);
  const loadMore = useProductsStore((s) => s.loadMore);
  const setQuery = useProductsStore((s) => s.setQuery);
  const addToCart = useCartStore((s) => s.addItem);

  useEffect(() => {
    fetchProducts();
  }, []);

  // Debounced search → server-side query
  useEffect(() => {
    const handle = setTimeout(() => {
      setQuery({ searchTerm: search.trim() ? search.trim() : undefined });
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(handle);
  }, [search]);

  const handleToggleCategory = (key: string) => {
    if (key === 'all') {
      setActiveCategories([]);
      setQuery({ categories: undefined });
      return;
    }
    const next = activeCategories.includes(key)
      ? activeCategories.filter((k) => k !== key)
      : [...activeCategories, key];
    setActiveCategories(next);
    setQuery({ categories: next.length ? next : undefined });
  };

  const handleSelectSort = (key: SortKey) => {
    setActiveSort(key);
    setSortSheetVisible(false);
    setQuery({ sort: key === 'default' ? undefined : (key as CatalogSort) });
  };

  const handleApplyPrice = () => {
    const min = minPriceText !== '' ? Number(minPriceText) : undefined;
    const max = maxPriceText !== '' ? Number(maxPriceText) : undefined;
    const range: PriceRange = { min, max };
    setActivePriceRange(range);
    setPriceSheetVisible(false);
    setQuery({ minPrice: min, maxPrice: max });
  };

  const handleClearPrice = () => {
    setMinPriceText('');
    setMaxPriceText('');
    setActivePriceRange({});
    setPriceSheetVisible(false);
    setQuery({ minPrice: undefined, maxPrice: undefined });
  };

  const hasActiveFilters =
    activeCategories.length > 0 ||
    activePriceRange.min !== undefined ||
    activePriceRange.max !== undefined;

  const handleClearAllFilters = () => {
    setActiveCategories([]);
    setMinPriceText('');
    setMaxPriceText('');
    setActivePriceRange({});
    setQuery({ categories: undefined, minPrice: undefined, maxPrice: undefined });
  };

  const renderHeader = () => (
    <>
      <View style={styles.searchWrap}>
        <SearchBar value={search} onChange={setSearch} />
      </View>

      <CategoryChips active={activeCategories} onSelect={handleToggleCategory} />

      <View style={styles.sectionHeader}>
        <View style={styles.sectionTitleWrap}>
          {hasActiveFilters && (
            <TouchableOpacity onPress={handleClearAllFilters} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} style={styles.clearFiltersBadge}>
              <Text style={styles.clearFiltersText}>Clear filters</Text>
            </TouchableOpacity>
          )}
        </View>
        <View style={styles.filterButtons}>
          <PriceButton range={activePriceRange} onPress={() => setPriceSheetVisible(true)} />
          <SortButton activeKey={activeSort} onPress={() => setSortSheetVisible(true)} />
        </View>
      </View>
    </>
  );

  const renderEmpty = () => {
    if (isLoading) {
      return (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      );
    }
    return (
      <View style={styles.emptyState}>
        <Ionicons name="search-outline" size={40} color={colors.textHint} />
        <Text style={styles.emptyTitle}>No results</Text>
        <Text style={styles.emptySubtitle}>Try a different search or category.</Text>
      </View>
    );
  };

  const renderFooter = () => {
    if (!isLoadingMore) return null;
    return (
      <View style={styles.footerLoading}>
        <ActivityIndicator size="small" color={colors.primary} />
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* ── Top bar ── */}
      <View style={styles.topBar}>
        <Text style={styles.wordmark}>bazaar</Text>
        <TouchableOpacity style={styles.iconButton} activeOpacity={0.7}>
          <Ionicons name="notifications-outline" size={22} color={colors.text} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={products}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <ProductCard
            product={item}
            onPress={() => navigation.navigate('ProductDetail', { productId: item.id })}
            onAddToCart={() => addToCart({ productId: item.id, quantity: 1 })}
          />
        )}
        numColumns={2}
        columnWrapperStyle={styles.columnWrapper}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={renderHeader()}
        ListEmptyComponent={renderEmpty}
        ListFooterComponent={renderFooter}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        showsVerticalScrollIndicator={false}
      />

      <SortSheet
        visible={sortSheetVisible}
        activeKey={activeSort}
        onSelect={handleSelectSort}
        onClose={() => setSortSheetVisible(false)}
      />

      <PriceRangeSheet
        visible={priceSheetVisible}
        minValue={minPriceText}
        maxValue={maxPriceText}
        onMinChange={setMinPriceText}
        onMaxChange={setMaxPriceText}
        onApply={handleApplyPrice}
        onClear={handleClearPrice}
        onClose={() => setPriceSheetVisible(false)}
      />
    </SafeAreaView>
  );
};

// ── Styles ─────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.mainBackground,
  },
  listContent: {
    paddingBottom: spacing.xxxl,
  },
  columnWrapper: {
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.md,
  },

  // Top bar
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  wordmark: {
    fontFamily: 'Manrope-ExtraBold',
    fontSize: 26,
    letterSpacing: -0.52,
    color: colors.primary,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.cardBackground,
    alignItems: 'center',
    justifyContent: 'center',
    ...elevation.sm,
  },

  // Search
  searchWrap: {
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.lg,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardBackground,
    borderRadius: radius.xl,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.sm,
    ...elevation.sm,
  },
  searchInput: {
    flex: 1,
    ...typography.bodyMd,
    color: colors.text,
    padding: 0,
  },

  // Category chips
  chipsScroll: {
    marginBottom: spacing.xl,
  },
  chipsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.xl,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderRadius: radius.full,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.cardBackground,
    borderWidth: 1,
    borderColor: colors.outline,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    ...typography.bodyMd,
    color: colors.textVariant,
  },
  chipTextActive: {
    color: colors.onPrimary,
  },

  // Section header
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.lg,
  },
  sectionTitleWrap: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.sm,
    flexShrink: 1,
  },
  sectionTitle: {
    ...typography.headlineSm,
    color: colors.text,
  },
  sectionCount: {
    ...typography.bodySm,
    color: colors.textHint,
  },
  clearFiltersBadge: {
    backgroundColor: colors.tertiaryContainer,
    borderRadius: radius.full,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  clearFiltersText: {
    ...typography.bodyMd,
    color: colors.tertiary,
  },

  // Filter buttons row
  filterButtons: {
    flexDirection: 'row',
    gap: spacing.xs,
  },

  // Sort / Price filter pill buttons
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderRadius: radius.full,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.cardBackground,
    borderWidth: 1,
    borderColor: colors.outline,
  },
  sortButtonText: {
    ...typography.bodySm,
    color: colors.textVariant,
  },
  filterButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterButtonTextActive: {
    color: colors.onPrimary,
  },

  // Price range sheet
  priceInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  priceInputWrap: {
    flex: 1,
    gap: spacing.xs,
  },
  priceInputLabel: {
    ...typography.labelSm,
    color: colors.textHint,
  },
  priceInputField: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.sectionBackground,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.outline,
  },
  priceCurrency: {
    ...typography.bodyMd,
    color: colors.textVariant,
    marginRight: spacing.xs,
  },
  priceInput: {
    flex: 1,
    ...typography.bodyMd,
    color: colors.text,
    padding: 0,
  },
  priceInputDivider: {
    width: 16,
    height: 1,
    backgroundColor: colors.outline,
    marginTop: spacing.lg,
  },
  priceApplyButton: {
    backgroundColor: colors.primary,
    borderRadius: radius.xl,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  priceApplyText: {
    ...typography.bodyMd,
    color: colors.onPrimary,
    fontFamily: 'PublicSans-Bold',
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
  },
  sheet: {
    backgroundColor: colors.cardBackground,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxl,
    paddingHorizontal: spacing.xl,
    ...elevation.md,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: radius.full,
    backgroundColor: colors.outlineVariant,
    alignSelf: 'center',
    marginBottom: spacing.lg,
  },
  sheetTitle: {
    ...typography.headlineSm,
    color: colors.text,
    marginBottom: spacing.lg,
  },
  sheetOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.outlineVariant,
  },
  sheetOptionText: {
    ...typography.bodyLg,
    color: colors.text,
    flex: 1,
  },
  sheetOptionTextActive: {
    color: colors.primary,
  },
  sheetCheck: {
    marginLeft: 'auto',
  },
  sheetCancel: {
    alignItems: 'center',
    paddingVertical: spacing.md,
    marginTop: spacing.sm,
  },
  sheetCancelText: {
    ...typography.bodyLg,
    color: colors.tertiary,
  },

  // Loading
  loadingWrap: {
    paddingTop: spacing.xxxl,
    alignItems: 'center',
  },
  footerLoading: {
    paddingVertical: spacing.xl,
    alignItems: 'center',
  },

  // Product card
  productCard: {
    width: (Dimensions.get('window').width - spacing.xl * 2 - spacing.md) / 2,
    backgroundColor: colors.cardBackground,
    borderRadius: radius.lg,
    overflow: 'hidden',
    ...elevation.sm,
  },
  productImageWrap: {
    height: (Dimensions.get('window').width - spacing.xl * 2 - spacing.md) / 2,
    width: '100%',
  },
  productImagePlaceholder: {
    flex: 1,
    backgroundColor: colors.imageBackground,
  },
  newBadge: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    backgroundColor: colors.tertiary,
    borderRadius: radius.sm,
    paddingVertical: 2,
    paddingHorizontal: spacing.xs,
  },
  newBadgeText: {
    ...typography.labelSm,
    color: colors.onTertiary,
    fontSize: 9,
  },
  productInfo: {
    padding: spacing.md,
    gap: spacing.xs,
  },
  productCategory: {
    ...typography.labelSm,
    color: colors.textHint,
    fontSize: 9,
  },
  productName: {
    ...typography.titleSm,
    color: colors.text,
  },
  productSeller: {
    ...typography.bodySm,
    color: colors.textVariant,
  },
  productBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
  productPrice: {
    ...typography.bodyBoldLg,
    color: colors.text,
  },
  heartButton: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    width: 28,
    height: 28,
    borderRadius: radius.full,
    backgroundColor: colors.cardBackground,
    alignItems: 'center',
    justifyContent: 'center',
    ...elevation.sm,
  },
  addButton: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
    backgroundColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Empty state
  emptyState: {
    alignItems: 'center',
    paddingTop: spacing.xxxl,
    gap: spacing.md,
  },
  emptyTitle: {
    ...typography.titleLg,
    color: colors.text,
  },
  emptySubtitle: {
    ...typography.bodyMd,
    color: colors.textVariant,
  },
});

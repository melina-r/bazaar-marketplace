import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  TextInput,
  Image,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, radius, elevation, components } from '../../styles/theme';
import { StackNavigationProp } from '@react-navigation/stack';
import { ProfileStackParamList } from '../../navigation/types';
import { useSellerListingsStore } from '../../features/seller/store/useSellerListingsStore';
import { Listing, StockStatus } from '../../features/products/types';
import { LISTING_FILTERS, PRODUCT_STATUS_BADGE, ListingFilterType } from '../../features/seller/constants';

type Props = {
  navigation: StackNavigationProp<ProfileStackParamList, 'SellerListings'>;
};

function StockIndicator({ status, count }: { status: StockStatus; count?: number }) {
  if (status === 'out_of_stock') {
    return (
      <View style={styles.stockRow}>
        <Ionicons name="close-circle-outline" size={14} color={colors.tertiary} />
        <Text style={[styles.stockText, { color: colors.tertiary }]}>Out of stock</Text>
      </View>
    );
  }
  if (status === 'low_stock') {
    return (
      <View style={styles.stockRow}>
        <Ionicons name="warning-outline" size={14} color={colors.secondary} />
        <Text style={styles.stockText}>{count} left in stock</Text>
      </View>
    );
  }
  return (
    <View style={styles.stockRow}>
      <Ionicons name="checkmark-circle-outline" size={14} color={colors.textVariant} />
      <Text style={styles.stockText}>{count} in stock</Text>
    </View>
  );
}

function ListingCard({ listing, onEdit, onPress }: { listing: Listing; onEdit: () => void; onPress: () => void }) {
  const badge = PRODUCT_STATUS_BADGE[listing.status];
  const cover = listing.imageUris?.[0];
  const isBlocked = listing.status === 'blocked';

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85}>
      <View style={styles.imageWrap}>
        {cover ? (
          <Image source={{ uri: cover }} style={StyleSheet.absoluteFill} resizeMode="cover" />
        ) : (
          <View style={styles.imagePlaceholder} />
        )}
        {badge && (
          <View style={[styles.badge, { backgroundColor: badge.bg }]}>
            <Text style={[styles.badgeText, { color: badge.text }]}>{badge.label}</Text>
          </View>
        )}
      </View>

      <View style={styles.cardContent}>
        <View style={styles.cardTopRow}>
          <Text style={styles.productName} numberOfLines={2}>{listing.title}</Text>
          <TouchableOpacity style={styles.menuButton} activeOpacity={0.7}>
            <Ionicons name="ellipsis-vertical" size={18} color={colors.textVariant} />
          </TouchableOpacity>
        </View>

        <Text style={styles.price}>${listing.price.toFixed(2)}</Text>

        <View style={styles.cardBottomRow}>
          <StockIndicator status={listing.stockStatus} count={listing.stockCount} />
          <TouchableOpacity
            style={[styles.editButton, isBlocked && styles.editButtonDisabled]}
            onPress={isBlocked ? undefined : onEdit}
            activeOpacity={isBlocked ? 1 : 0.7}
          >
            <Text style={[styles.editButtonText, isBlocked && styles.editButtonTextDisabled]}>EDIT</Text>
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export const SellerListingsScreen = ({ navigation }: Props) => {
  const [activeFilter, setActiveFilter] = useState<ListingFilterType>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const listings = useSellerListingsStore((s) => s.listings);
  const isLoading = useSellerListingsStore((s) => s.isLoading);
  const fetchMyListings = useSellerListingsStore((s) => s.fetchMyListings);

  useEffect(() => {
    fetchMyListings();
  }, []);

  const filtered = listings.filter((l) => {
    const matchesFilter =
      activeFilter === 'all' ||
      l.stockStatus === activeFilter;
    const matchesSearch = l.title.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* ── Header ── */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconButton} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={26} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.pageTitle}>My Listings</Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={fetchMyListings} />}
      >
        <Text style={styles.pageSubtitle}>Manage your active inventory</Text>
        {/* ── Search Bar ── */}
        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={18} color={colors.textHint} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search your inventory..."
            placeholderTextColor={colors.textHint}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        {/* ── Filter Chips + Add button ── */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filtersRow}
          style={styles.filtersScroll}
        >
          {LISTING_FILTERS.map((f) => {
            const isActive = activeFilter === f.key;
            return (
              <TouchableOpacity
                key={f.key}
                style={[styles.chip, isActive && styles.chipActive]}
                onPress={() => setActiveFilter(f.key)}
                activeOpacity={0.7}
              >
                <Ionicons
                  name={f.icon as any}
                  size={14}
                  color={isActive ? colors.onPrimary : colors.textVariant}
                />
                <Text style={[styles.chipText, isActive && styles.chipTextActive]}>
                  {f.label}
                </Text>
              </TouchableOpacity>
            );
          })}
          <TouchableOpacity
            style={{...components.button.primaryYellow, borderRadius: radius.full, marginLeft: spacing.sm}}
            onPress={() => navigation.navigate('AddProduct')}
            activeOpacity={0.85}
          >
            <Text style={{...components.button.primaryText, fontSize: 28}}>+</Text>
          </TouchableOpacity>
        </ScrollView>

        {/* ── Listings ── */}
        <View style={styles.listingsList}>
          {filtered.map((listing) => (
            <ListingCard
              key={listing.id}
              listing={listing}
              onEdit={() => navigation.navigate('EditProduct', { listing })}
              onPress={() => navigation.navigate('SellerListingDetail', { listing })}
            />
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.mainBackground,
  },
  scroll: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxxl,
  },

  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  pageTitle: {
    ...typography.headlineSm,
    color: colors.primary,
    marginRight: spacing.lg,
  },
  pageSubtitle: {
    ...typography.bodyMd,
    textAlign: 'right',
    color: colors.textVariant,
    marginTop: spacing.xs,
    marginRight: spacing.xl + spacing.xs,
    marginBottom: spacing.lg,
  },
  iconButton: {
    padding: spacing.xs,
  },

  // Search
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardBackground,
    borderRadius: radius.xl,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.sm,
    marginBottom: spacing.lg,
    ...elevation.sm,
  },
  searchInput: {
    flex: 1,
    ...typography.bodyMd,
    color: colors.text,
    padding: 0,
  },

  // Filter chips
  filtersScroll: {
    marginBottom: spacing.xl,
  },
  filtersRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderRadius: radius.full,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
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

  // Listings list
  listingsList: {
    gap: spacing.md,
  },

  // Card
  card: {
    flexDirection: 'row',
    backgroundColor: colors.cardBackground,
    borderRadius: radius.lg,
    overflow: 'hidden',
    ...elevation.sm,
  },
  imageWrap: {
    width: 90,
    height: 90,
    flexShrink: 0,
  },
  imagePlaceholder: {
    flex: 1,
    backgroundColor: colors.imageBackground,
  },
  badge: {
    position: 'absolute',
    top: spacing.xs,
    left: spacing.xs,
    borderRadius: radius.sm,
    paddingVertical: 2,
    paddingHorizontal: spacing.xs,
  },
  badgeText: {
    ...typography.labelSm,
    fontSize: 9,
  },

  // Card content
  cardContent: {
    flex: 1,
    padding: spacing.md,
    justifyContent: 'space-between',
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  productName: {
    ...typography.titleSm,
    color: colors.text,
    flex: 1,
    marginRight: spacing.xs,
  },
  menuButton: {
    padding: spacing.xs,
    marginTop: -spacing.xs,
    marginRight: -spacing.xs,
  },
  price: {
    ...typography.bodyBoldLg,
    color: colors.text,
    marginTop: spacing.xs,
  },
  cardBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },

  // Stock indicators
  stockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  stockText: {
    ...typography.bodySm,
    color: colors.textVariant,
  },
  stockNotListed: {
    ...typography.bodySm,
    color: colors.textHint,
  },

  // Edit button
  editButton: {
    backgroundColor: colors.secondary,
    borderRadius: radius.full,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
  },
  editButtonDisabled: {
    backgroundColor: colors.outline,
  },
  editButtonText: {
    ...typography.labelMd,
    color: colors.onSecondary,
  },
  editButtonTextDisabled: {
    color: colors.textHint,
  },
});

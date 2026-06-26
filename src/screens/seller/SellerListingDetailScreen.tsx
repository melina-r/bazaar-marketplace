import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Image,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { colors, typography, spacing, radius, elevation, components } from '../../styles/theme';
import { ListingsStackParamList } from '../../navigation/types';
import { PRODUCT_STATUS_BADGE, STOCK_STATUS_BADGE } from '../../features/seller/constants';
import { Listing, ProductStatus, StockStatus } from '../../features/products/types';
import { useSellerListingsStore } from '../../features/seller/store/useSellerListingsStore';

const LOW_STOCK_THRESHOLD = 5;
const CELL_SIZE = (Dimensions.get('window').width - spacing.xl * 2 - spacing.lg) / 2;

type Props = {
  navigation: StackNavigationProp<ListingsStackParamList, 'SellerListingDetail'>;
  route: RouteProp<ListingsStackParamList, 'SellerListingDetail'>;
};

function StatusBadge({ status }: { status: ProductStatus }) {
  const badge = PRODUCT_STATUS_BADGE[status];
  return (
    <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
      <Ionicons name={badge.icon as any} size={13} color={badge.text} />
      <Text style={[styles.statusBadgeText, { color: badge.text }]}>{badge.label}</Text>
    </View>
  );
}

function StockBar({ count, status }: { count: number; status: StockStatus }) {
  if (status === 'out_of_stock') {
    return <View style={[styles.stockBar, styles.stockBarEmpty]} />;
  }
  const MAX_DISPLAY = 50;
  const fill = Math.min(count / MAX_DISPLAY, 1);
  const barColor = status === 'low_stock' ? colors.secondary : colors.primary;
  return (
    <View style={styles.stockBarTrack}>
      <View style={[styles.stockBarFill, { flex: fill, backgroundColor: barColor }]} />
      <View style={{ flex: 1 - fill }} />
    </View>
  );
}

export const SellerListingDetailScreen = ({ navigation, route }: Props) => {
  const fromParams = route.params.listing;
  const listing: Listing =
    useSellerListingsStore((s) => s.listings.find((l) => l.id === fromParams.id)) ?? fromParams;
  const { status, stockStatus, stockCount = 0 } = listing;
  const stockBadge = STOCK_STATUS_BADGE[stockStatus];

  const isListed = status === 'active';
  const stockCountColor =
    stockStatus === 'out_of_stock'
      ? colors.tertiary
      : stockStatus === 'low_stock'
      ? colors.secondary
      : colors.onPrimary;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconButton} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={26} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.pageTitle}>Listing Detail</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        {/* Product identity */}
        <View style={styles.identityCard}>
          {listing.imageUris?.[0] ? (
            <Image
              source={{ uri: listing.imageUris[0] }}
              style={styles.imagePlaceholder}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.imagePlaceholder} />
          )}
          <View style={styles.identityInfo}>
            <Text style={styles.productTitle} numberOfLines={3}>{listing.title}</Text>
            <Text style={styles.categoryLabel}>{listing.category}</Text>
            <StatusBadge status={status} />
          </View>
        </View>

        {/* Stock detail card */}
        <View style={styles.stockCard}>
          <Text style={styles.stockCardTitle}>Stock Overview</Text>

          <View style={styles.stockRow}>
            <View style={styles.stockMainBlock}>
              <Text style={[styles.stockCount, { color: stockCountColor }]}>
                {!isListed ? '—' : stockCount}
              </Text>
              <Text style={styles.stockUnit}>units available</Text>
            </View>
            <View style={styles.stockThresholdBlock}>
              <Ionicons name="alert-circle-outline" size={15} color={colors.onPrimarySubtle} />
              <Text style={styles.stockThresholdText}>Low stock at ≤{LOW_STOCK_THRESHOLD}</Text>
            </View>
          </View>

          <StockBar count={stockCount} status={stockStatus} />

          <View style={styles.stockStatusRow}>
            <View style={styles.stockStatusItem}>
              {stockBadge && <Ionicons name={stockBadge.icon as any} size={15} color={colors.onPrimaryMuted} />}
              <Text style={styles.stockStatusText}>{stockStatusDescription(status, stockStatus)}</Text>
            </View>
          </View>
        </View>

        {/* Price detail card */}
        <View style={styles.priceCard}>
          <Text style={styles.priceCardLabel}>SELLING PRICE</Text>
          <Text style={styles.priceCardValue}>${listing.price.toFixed(2)}</Text>
          <View style={styles.priceDivider} />
          <View style={styles.priceDetailGrid}>
            <View style={styles.priceDetailItem}>
              <Text style={styles.priceDetailLabel}>CATEGORY</Text>
              <Text style={styles.priceDetailValue}>{listing.category || '—'}</Text>
            </View>
            <View style={styles.priceDetailItem}>
              <Text style={styles.priceDetailLabel}>SELLER</Text>
              <Text style={styles.priceDetailValue}>{listing.seller || '—'}</Text>
            </View>
          </View>
        </View>

        {/* Description */}
        {!!listing.description && (
          <View style={styles.descriptionCard}>
            <Text style={styles.descriptionTitle}>Description</Text>
            <Text style={styles.descriptionBody}>{listing.description}</Text>
          </View>
        )}

        {/* Photos */}
        <View style={styles.photosCard}>
          <View style={styles.photosHeader}>
            <Text style={styles.photosTitle}>Images</Text>
            <Text style={styles.photosCount}>{listing.imageUris.length} image{listing.imageUris.length !== 1 ? 's' : ''}</Text>
          </View>
          {listing.imageUris.length === 0 ? (
            <View style={styles.photosEmpty}>
              <Ionicons name="image-outline" size={32} color={colors.textHint} />
              <Text style={styles.photosEmptyText}>No photos uploaded</Text>
            </View>
          ) : (
            <View style={styles.photosGrid}>
              {listing.imageUris.map((uri, i) => (
                <View key={i} style={styles.photoCell}>
                  <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
                  {i === 0 && (
                    <View style={styles.coverBadge}>
                      <Text style={styles.coverBadgeText}>COVER</Text>
                    </View>
                  )}
                </View>
              ))}
            </View>
          )}
        </View>

      </ScrollView>

      {/* Sticky footer */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={status === 'blocked' ? styles.editButtonDisabled : components.button.primaryYellow}
          onPress={status === 'blocked' ? undefined : () => navigation.navigate('EditProduct', { listing })}
          activeOpacity={status === 'blocked' ? 1 : 0.85}
        >
          <Text style={status === 'blocked' ? styles.editButtonDisabledText : components.button.primaryText}>EDIT LISTING</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

function stockStatusDescription(productStatus: ProductStatus, stockStatus: StockStatus): string {
  if (productStatus === 'paused') return 'Listing paused — not visible to buyers';
  if (productStatus === 'blocked') return 'Listing blocked — contact support';
  switch (stockStatus) {
    case 'in_stock':    return 'Sufficient stock — visible to buyers';
    case 'low_stock':   return 'Running low — restock soon';
    case 'out_of_stock': return 'No units left — hidden from buyers';
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.mainBackground,
  },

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
  iconButton: {
    padding: spacing.xs,
  },

  scroll: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxxl,
    gap: spacing.lg,
  },

  // Identity card
  identityCard: {
    flexDirection: 'row',
    backgroundColor: colors.cardBackground,
    borderRadius: radius.xl,
    overflow: 'hidden',
    ...elevation.sm,
  },
  imagePlaceholder: {
    width: 110,
    backgroundColor: colors.imageBackground,
    flexShrink: 0,
  },
  identityInfo: {
    flex: 1,
    padding: spacing.lg,
    gap: spacing.sm,
    justifyContent: 'center',
  },
  productTitle: {
    ...typography.titleLg,
    color: colors.text,
  },
  categoryLabel: {
    ...typography.labelSm,
    color: colors.primary,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    alignSelf: 'flex-start',
    borderRadius: radius.sm,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    marginTop: spacing.xs,
  },
  statusBadgeText: {
    ...typography.labelSm,
    fontSize: 10,
  },

  // Stock card (dark primary)
  stockCard: {
    backgroundColor: colors.primary,
    borderRadius: radius.xl,
    padding: spacing.xl,
  },
  stockCardTitle: {
    ...typography.headlineMd,
    color: colors.onPrimary,
    marginBottom: spacing.lg,
  },
  stockRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  stockMainBlock: {
    gap: spacing.xs,
  },
  stockCount: {
    ...typography.displaySm,
    color: colors.onPrimary,
  },
  stockUnit: {
    ...typography.bodyLg,
    color: colors.onPrimaryMuted,
  },
  stockThresholdBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  stockThresholdText: {
    ...typography.bodySm,
    color: colors.onPrimarySubtle,
  },

  // Stock bar
  stockBarTrack: {
    height: 8,
    borderRadius: radius.full,
    backgroundColor: colors.onPrimarySubtle,
    flexDirection: 'row',
    overflow: 'hidden',
    marginBottom: spacing.lg,
  },
  stockBarFill: {
    borderRadius: radius.full,
  },
  stockBar: {
    height: 8,
    borderRadius: radius.full,
    marginBottom: spacing.lg,
  },
  stockBarEmpty: {
    backgroundColor: colors.onPrimarySubtle,
  },

  stockStatusRow: {
    gap: spacing.sm,
  },
  stockStatusItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  stockStatusText: {
    ...typography.bodyMd,
    color: colors.onPrimaryMuted,
  },

  // Price card
  priceCard: {
    backgroundColor: colors.cardBackground,
    borderRadius: radius.xl,
    padding: spacing.xl,
    ...elevation.sm,
  },
  priceCardLabel: {
    ...typography.labelSm,
    color: colors.textHint,
    marginBottom: spacing.xs,
  },
  priceCardValue: {
    ...typography.displaySm,
    color: colors.primary,
  },
  priceDivider: {
    height: 1,
    backgroundColor: colors.outlineVariant,
    marginVertical: spacing.lg,
  },
  priceDetailGrid: {
    flexDirection: 'row',
  },
  priceDetailItem: {
    flex: 1,
    gap: spacing.xs,
  },
  priceDetailLabel: {
    ...typography.labelSm,
    fontSize: 9,
    color: colors.textHint,
  },
  priceDetailValue: {
    ...typography.titleMd,
    color: colors.text,
    textTransform: 'capitalize',
  },

  // Description
  descriptionCard: {
    backgroundColor: colors.cardBackground,
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.sm,
    ...elevation.sm,
  },
  descriptionTitle: {
    ...typography.titleLg,
    color: colors.text,
  },
  descriptionBody: {
    ...typography.bodyMd,
    color: colors.textVariant,
    lineHeight: 22,
  },

  // Photos
  photosCard: {
    backgroundColor: colors.cardBackground,
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.lg,
    ...elevation.sm,
  },
  photosHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  photosTitle: {
    ...typography.titleLg,
    color: colors.text,
  },
  photosCount: {
    ...typography.bodySm,
    color: colors.textHint,
  },
  photosEmpty: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xl,
  },
  photosEmptyText: {
    ...typography.bodySm,
    color: colors.textHint,
  },
  photosGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.lg,
  },
  photoCell: {
    width: CELL_SIZE,
    height: CELL_SIZE,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.imageBackground,
  },
  coverBadge: {
    position: 'absolute',
    top: spacing.xs,
    left: spacing.xs,
    backgroundColor: colors.primary,
    borderRadius: radius.sm,
    paddingVertical: 2,
    paddingHorizontal: spacing.xs,
  },
  coverBadgeText: {
    ...typography.labelSm,
    color: colors.onPrimary,
    fontSize: 9,
  },

  // Footer
  footer: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
    backgroundColor: colors.mainBackground,
  },
  editButtonDisabled: {
    ...components.button.primaryYellow,
    backgroundColor: colors.outline,
  },
  editButtonDisabledText: {
    ...components.button.primaryText,
    color: colors.textHint,
  },
});

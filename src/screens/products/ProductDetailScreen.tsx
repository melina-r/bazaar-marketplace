import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Dimensions,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { RouteProp } from '@react-navigation/native';
import { colors, typography, spacing, radius, components } from '../../styles/theme';
import { HomeStackParamList } from '../../navigation/types';
import { useProductsStore } from '../../store/useProductsStore';
import { useCartStore } from '../../features/cart/store/useCartStore';
import { Listing } from '../../features/products/types';
import { getProductById } from '../../features/products/services/productService';
import { getPublicProfile } from '../../features/profile/services/profileService';
import { PublicProfile } from '../../features/profile/types';
import { getProductReviewRating } from '../../features/reviews/services/reviewService';
import { ReviewSummaryCard } from '../../features/reviews/components/ReviewSummaryCard';
import { ProductReviewRating } from '../../features/reviews/types';
import { useWishlistStore } from '../../features/wishlist/store/useWishlistStore';
import { useGuestStore } from '../../store/useGuestStore';

const { width: SCREEN_WIDTH } = Dimensions.get('window');


type Props = {
  navigation: { goBack: () => void; navigate: (screen: string, params?: object) => void };
  route: RouteProp<HomeStackParamList, 'ProductDetail'>;
};

function StarRow({ score }: { score: number }) {
  const filled = Math.floor(score);
  const hasHalf = score - filled >= 0.5;
  const empty = 5 - filled - (hasHalf ? 1 : 0);
  return (
    <View style={styles.starRow}>
      {Array.from({ length: filled }).map((_, i) => (
        <Ionicons key={`f${i}`} name="star" size={16} color={colors.secondary} />
      ))}
      {hasHalf && <Ionicons name="star-half" size={16} color={colors.secondary} />}
      {Array.from({ length: empty }).map((_, i) => (
        <Ionicons key={`e${i}`} name="star-outline" size={16} color={colors.secondary} />
      ))}
    </View>
  );
}

export const ProductDetailScreen = ({ navigation, route }: Props) => {
  const { productId } = route.params;
  const addWishlistItem = useWishlistStore((s) => s.addItem);
  const removeWishlistItem = useWishlistStore((s) => s.removeItem);
  const isInWishlist = useWishlistStore((s) => s.isInWishlist(productId));
  const isGuest = useGuestStore((s) => s.isGuest);
  const requireAuth = useGuestStore((s) => s.requireAuth);
  const [selectedThumb, setSelectedThumb] = useState(0);
  const addItem = useCartStore((s) => s.addItem);

  // Catalog only returns one image per product; fetch the full detail to get
  // the complete imageUris array.
  const catalogProduct = useProductsStore((s) => s.products.find((p) => p.id === productId));
  const [detail, setDetail] = useState<Listing | null>(null);
  const [reviewSummary, setReviewSummary] = useState<ProductReviewRating | null>(null);
  const [seller, setSeller] = useState<PublicProfile | null>(null);

  useEffect(() => {
    let cancelled = false;
    getProductById(productId)
      .then((p) => { if (!cancelled) setDetail(p); })
      .catch(() => { /* fall back to catalog data */ });
    return () => { cancelled = true; };
  }, [productId]);

  useEffect(() => {
    let cancelled = false;
    getProductReviewRating(productId)
      .then((s) => { if (!cancelled) setReviewSummary(s); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [productId]);

  const product = detail ?? catalogProduct;
  const sellerId = product?.seller;

  useEffect(() => {
    if (!sellerId) return;
    let cancelled = false;
    getPublicProfile(sellerId)
      .then((p) => { if (!cancelled) setSeller(p); })
      .catch(() => { /* fall back to generic seller button */ });
    return () => { cancelled = true; };
  }, [sellerId]);

  const sellerName = seller
    ? [seller.firstName, seller.lastName].filter(Boolean).join(' ') || seller.username
    : '';

  const title = product?.title ?? 'Product';
  const category = product?.category ?? '';
  const price = product?.price ?? 0;
  const description = product?.description ?? '';
  const images = product?.imageUris ?? [];
  const heroImage = images[selectedThumb] ?? images[0];

  const stockCount = detail?.stockCount;
  const isOutOfStock = detail !== null && stockCount !== undefined && stockCount <= 0;
  const isLowStock = detail !== null && !isOutOfStock && stockCount !== undefined && stockCount <= 5;
  const isPaused = detail !== null && !isOutOfStock && detail.status !== 'active';
  const isUnavailable = detail !== null && (detail.status !== 'active' || isOutOfStock);

  const handleAddToCart = () => {
    addItem({ productId, quantity: 1 });
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* ── Header ── */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.pageTitle}>Product Detail</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        {/* ── Title + category + rating ── */}
        <View style={styles.titleSection}>
          <Text style={styles.productTitle}>{title}</Text>
          <View style={styles.metaRow}>
            <Text style={styles.categoryLabel}>{category}</Text>
            {reviewSummary !== null &&
              (reviewSummary.totalReviews > 0 ? (
                <TouchableOpacity
                  style={styles.ratingGroup}
                  onPress={() => navigation.navigate('Reviews', { productId })}
                  activeOpacity={0.7}
                >
                  <StarRow score={reviewSummary.averageScore} />
                  <Text style={styles.ratingScore}>
                    {reviewSummary.averageScore.toFixed(1)}
                  </Text>
                  <Text style={styles.ratingCount}>
                    ({reviewSummary.totalReviews})
                  </Text>
                </TouchableOpacity>
              ) : (
                <Text style={styles.ratingEmpty}>No reviews</Text>
              ))}
          </View>
        </View>

        {/* ── Hero image ── */}
        <View style={styles.heroWrap}>
          {heroImage ? (
            <Image source={{ uri: heroImage }} style={StyleSheet.absoluteFill} resizeMode="cover" />
          ) : (
            <View style={styles.heroPlaceholder} />
          )}
          {isOutOfStock && (
            <View style={styles.outOfStockBadge}>
              <Text style={styles.outOfStockBadgeText}>OUT OF STOCK</Text>
            </View>
          )}
          {isPaused && (
            <View style={styles.pausedBadge}>
              <Text style={styles.pausedBadgeText}>PAUSED</Text>
            </View>
          )}
          {isLowStock && (
            <View style={styles.lowStockBadge}>
              <Text style={styles.lowStockBadgeText}>LOW STOCK</Text>
            </View>
          )}
        </View>

        {/* ── Thumbnails ── */}
        {images.length > 1 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.thumbsRow}
            style={styles.thumbsScroll}
          >
            {images.map((uri, i) => (
              <TouchableOpacity
                key={`${uri}-${i}`}
                style={[styles.thumb, i === selectedThumb && styles.thumbActive]}
                onPress={() => setSelectedThumb(i)}
                activeOpacity={0.7}
              >
                <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {/* ── Price ── */}
        <View style={styles.priceRow}>
          <Text style={styles.price}>${price.toFixed(2)}</Text>
          <TouchableOpacity
            onPress={() => {
                if (isGuest) {
                  requireAuth();
                } else {
                  void (isInWishlist ? removeWishlistItem(productId) : addWishlistItem(productId));
                }
            }}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            activeOpacity={0.7}
          >
            <Ionicons
              name={isInWishlist ? 'heart' : 'heart-outline'}
              size={32}
              color={isInWishlist ? colors.tertiary : colors.textVariant}
            />
          </TouchableOpacity>
        </View>

        {/* ── Stock availability ── */}
        {stockCount !== undefined && (
          <Text style={[
            styles.stockLabel
          ]}>
            {isOutOfStock
              ? 'No stock available'
              : `${stockCount} available`}
          </Text>
        )}

        {/* ── Seller information ── */}
        <TouchableOpacity
          style={styles.sellerButton}
          activeOpacity={0.7}
          onPress={() => product?.seller && navigation.navigate('PublicProfile', { userProfileId: product.seller })}
        >
          <View style={styles.sellerIconCircle}>
            {seller?.imageUri ? (
              <Image source={{ uri: seller.imageUri }} style={styles.sellerAvatar} />
            ) : (
              <Ionicons name="storefront-outline" size={16} color={colors.primary} />
            )}
          </View>
          <Text style={styles.sellerButtonText} numberOfLines={1}>
            {sellerName || 'this seller'}
          </Text>
          <Ionicons name="chevron-forward" size={18} color={colors.textVariant} />
        </TouchableOpacity>

        {/* ── Description card ── */}
        <View style={styles.descriptionCard}>
          <Text style={styles.descriptionTitle}>Description</Text>
          <Text style={styles.descriptionBody}>{description}</Text>
        </View>

        {/* ── AI review summary ── */}
        <ReviewSummaryCard productId={productId} />

      </ScrollView>

      {/* ── Sticky footer ── */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[components.button.primaryYellow, isUnavailable && styles.buttonDisabled]}
          onPress={isUnavailable ? undefined : handleAddToCart}
          activeOpacity={isUnavailable ? 1 : 0.85}
          disabled={isUnavailable}
        >
          <Text style={components.button.primaryText}>
            {isUnavailable ? 'UNAVAILABLE' : `ADD TO CART  —  $${price.toFixed(2)}`}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.mainBackground,
  },

  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  backButton: {
    padding: spacing.xs,
  },
  pageTitle: {
    ...typography.headlineSm,
    color: colors.primary,
    marginRight: spacing.lg,
  },

  scroll: {
    paddingBottom: spacing.xxxl,
  },

  // Title section
  titleSection: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
  productTitle: {
    ...typography.headlineLg,
    color: colors.text,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  categoryLabel: {
    ...typography.labelSm,
    color: colors.primary,
  },
  ratingGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  starRow: {
    flexDirection: 'row',
    gap: 2,
  },
  ratingScore: {
    ...typography.titleSm,
    color: colors.text,
  },
  ratingCount: {
    ...typography.bodySm,
    color: colors.textVariant,
  },
  ratingEmpty: {
    ...typography.bodySm,
    color: colors.textVariant,
  },

  outOfStockBadge: {
    position: 'absolute',
    bottom: spacing.md,
    left: spacing.md,
    backgroundColor: colors.tertiary,
    borderRadius: radius.sm,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
  },
  outOfStockBadgeText: {
    ...typography.labelSm,
    color: colors.onTertiary,
  },
  pausedBadge: {
    position: 'absolute',
    bottom: spacing.md,
    left: spacing.md,
    backgroundColor: colors.textVariant,
    borderRadius: radius.sm,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
  },
  pausedBadgeText: {
    ...typography.labelSm,
    color: colors.onPrimary,
  },
  lowStockBadge: {
    position: 'absolute',
    bottom: spacing.md,
    left: spacing.md,
    backgroundColor: colors.secondary,
    borderRadius: radius.sm,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
  },
  lowStockBadgeText: {
    ...typography.labelSm,
    color: colors.onSecondary,
  },
  stockLabel: {
    ...typography.bodySm,
    color: colors.textVariant,
    paddingHorizontal: spacing.xl,
    marginTop: spacing.xs,
  },
  buttonDisabled: {
    opacity: 0.5,
  },

  // Hero image
  heroWrap: {
    width: SCREEN_WIDTH,
    height: Math.round(SCREEN_WIDTH * 0.85),
  },
  heroPlaceholder: {
    flex: 1,
    backgroundColor: colors.imageBackground,
  },

  // Thumbnails
  thumbsScroll: {
    marginTop: spacing.sm,
  },
  thumbsRow: {
    paddingHorizontal: spacing.xl,
    gap: spacing.sm,
  },
  thumb: {
    width: 72,
    height: 72,
    borderRadius: radius.lg,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  thumbActive: {
    borderColor: colors.primary,
  },
  thumbPlaceholder: {
    flex: 1,
    backgroundColor: colors.imageBackground,
  },

  // Price
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    marginTop: spacing.xl,
  },
  price: {
    ...typography.displaySm,
    color: colors.primary,
  },

  // Seller button
  sellerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: spacing.xl,
    marginTop: spacing.lg,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.cardBackground,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  sellerIconCircle: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    backgroundColor: colors.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
    overflow: 'hidden',
  },
  sellerAvatar: {
    width: '100%',
    height: '100%',
  },
  sellerButtonText: {
    ...typography.titleSm,
    flex: 1,
    color: colors.text,
  },

  // Description card
  descriptionCard: {
    marginHorizontal: spacing.xl,
    marginTop: spacing.xl,
    backgroundColor: colors.primary,
    borderRadius: radius.xl,
    padding: spacing.xl,
  },
  descriptionTitle: {
    ...typography.headlineMd,
    color: colors.onPrimary,
  },
  descriptionBody: {
    ...typography.bodyMd,
    color: colors.onPrimary,
    marginTop: spacing.sm,
    lineHeight: 22,
  },

  // Footer
  footer: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
    backgroundColor: colors.mainBackground,
  },
});
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { RouteProp } from '@react-navigation/native';
import { colors, typography, spacing } from '../../styles/theme';
import { HomeStackParamList } from '../../navigation/types';
import { PublicProfile } from '../../features/profile/types';
import { getPublicProfile, getSellerTransactionsCount } from '../../features/profile/services/profileService';
import { getProductsBySeller } from '../../features/products/services/productService';
import { Product } from '../../features/products/types';
import { getSellerReviewRating } from '../../features/reviews/services/reviewService';
import { ReviewSummaryCard } from '../../features/reviews/components/ReviewSummaryCard';
import { SellerReviewRating } from '../../features/reviews/types';

type Props = {
  navigation: {
    goBack: () => void;
    navigate: {
      (screen: 'SellerReviews', params: { sellerId: string }): void;
      (screen: 'SellerProducts', params: { sellerId: string }): void;
    };
  };
  route: RouteProp<HomeStackParamList, 'PublicProfile'>;
};

export const PublicProfileScreen = ({ navigation, route }: Props) => {
  const { userProfileId } = route.params;
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [rating, setRating] = useState<SellerReviewRating | null>(null);
  const [transactions, setTransactions] = useState<number | null>(null);
  const [products, setProducts] = useState<Product[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(false);
    setRating(null);
    setTransactions(null);
    setProducts(null);
    getPublicProfile(userProfileId)
      .then((p) => { if (!cancelled) { setProfile(p); setLoading(false); } })
      .catch(() => { if (!cancelled) { setError(true); setLoading(false); } });
    // Reputation is non-critical: load it independently so a rating failure
    // never blocks the profile from rendering.
    getSellerReviewRating(userProfileId)
      .then((r) => { if (!cancelled) setRating(r); })
      .catch(() => { /* leave rating null; card falls back to "No ratings yet" */ });
    // Transactions are non-critical too: load independently so a failure never blocks
    // the profile. The card shows a spinner while null and the count once resolved.
    getSellerTransactionsCount(userProfileId)
      .then((count) => { if (!cancelled) setTransactions(count); })
      .catch(() => { if (!cancelled) setTransactions(0); });
    // Listings load independently too: empty array on failure so the card shows 0
    // rather than blocking the profile.
    getProductsBySeller(userProfileId)
      .then((p) => { if (!cancelled) setProducts(p); })
      .catch(() => { if (!cancelled) setProducts([]); });
    return () => { cancelled = true; };
  }, [userProfileId]);

  const hasRatings = !!rating && rating.totalReviews > 0;

  const fullName = profile
    ? [profile.firstName, profile.lastName].filter(Boolean).join(' ')
    : '';

  const sinceDate = profile?.since
    ? new Date(profile.since).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : '—';

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.pageTitle}>Seller Profile</Text>
      </View>

      {loading && (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      )}

      {!loading && error && (
        <View style={styles.centered}>
          <Text style={styles.errorText}>Could not load seller profile.</Text>
        </View>
      )}

      {!loading && !error && profile && (
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.avatarWrap}>
            {profile.imageUri ? (
              <Image source={{ uri: profile.imageUri }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Ionicons name="person" size={48} color={colors.textVariant} />
              </View>
            )}
          </View>

          <Text style={styles.fullName}>{fullName || profile.username}</Text>
          <Text style={styles.username}>@{profile.username}</Text>
          {profile.description ? (
            <View style={styles.descriptionBox}>
              <Text style={styles.description}>{profile.description}</Text>
            </View>
          ) : null}

          <View style={styles.cardsColumn}>
            <View style={styles.card}>
              <Text style={styles.cardLabel}>MEMBERSHIP</Text>
              <Text style={styles.cardValue}>Since {sinceDate}</Text>
            </View>
            <View style={styles.separator} />
            <View style={styles.card}>
              <Text style={styles.cardLabel}>TRANSACTIONS</Text>
              {transactions === null ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Text style={styles.cardValue}>
                  {transactions} Sale{transactions === 1 ? '' : 's'}
                </Text>
              )}
            </View>
            <View style={styles.separator} />
            {hasRatings && rating ? (
              <TouchableOpacity
                style={styles.card}
                activeOpacity={0.7}
                onPress={() => navigation.navigate('SellerReviews', { sellerId: userProfileId })}
                accessibilityRole="button"
                accessibilityLabel={`View seller reviews, rated ${rating.averageScore.toFixed(1)} from ${rating.totalReviews} review${rating.totalReviews === 1 ? '' : 's'}`}
              >
                <Text style={styles.cardLabel}>REVIEWS</Text>
                <View style={styles.ratingRow}>
                  <Ionicons name="star" size={15} color={colors.secondary} />
                  <Text style={styles.cardValue}>
                    {rating.averageScore.toFixed(1)} · {rating.totalReviews}{' '}
                    review{rating.totalReviews === 1 ? '' : 's'}
                  </Text>
                  <Ionicons name="chevron-forward" size={15} color={colors.textVariant} />
                </View>
              </TouchableOpacity>
            ) : (
              <View style={styles.card}>
                <Text style={styles.cardLabel}>REVIEWS</Text>
                <Text style={styles.cardValue}>No reviews</Text>
              </View>
            )}
            <View style={styles.separator} />
            {products && products.length > 0 ? (
              <TouchableOpacity
                style={styles.card}
                activeOpacity={0.7}
                onPress={() => navigation.navigate('SellerProducts', { sellerId: userProfileId })}
                accessibilityRole="button"
                accessibilityLabel={`View listings, ${products.length} product${products.length === 1 ? '' : 's'}`}
              >
                <Text style={styles.cardLabel}>LISTINGS</Text>
                <View style={styles.ratingRow}>
                  <Text style={styles.cardValue}>
                    {products.length} Product{products.length === 1 ? '' : 's'}
                  </Text>
                  <Ionicons name="chevron-forward" size={15} color={colors.textVariant} />
                </View>
              </TouchableOpacity>
            ) : (
              <View style={styles.card}>
                <Text style={styles.cardLabel}>LISTINGS</Text>
                {products === null ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : (
                  <Text style={styles.cardValue}>No products</Text>
                )}
              </View>
            )}
          </View>

          {/* ── AI review summary ── */}
          <ReviewSummaryCard sellerId={userProfileId} />
        </ScrollView>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.mainBackground,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  backButton: {
    padding: spacing.xs,
  },
  pageTitle: {
    ...typography.headlineSm,
    color: colors.primary,
    marginLeft: spacing.md,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    ...typography.bodyMd,
    color: colors.textVariant,
  },
  content: {
    alignItems: 'center',
    paddingTop: spacing.xxxl,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxxl,
    gap: spacing.sm,
  },
  avatarWrap: {
    marginBottom: spacing.md,
  },
  avatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
  },
  avatarPlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.imageBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullName: {
    ...typography.headlineLg,
    color: colors.primary,
    textAlign: 'center',
  },
  username: {
    ...typography.bodyMd,
    color: colors.textVariant,
  },
  descriptionBox: {
    alignSelf: 'stretch',
    backgroundColor: colors.primaryContainer,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.primaryFixed,
    marginTop: spacing.md,
    marginHorizontal: spacing.xxl,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  description: {
    ...typography.bodyMd,
    color: colors.text,
    textAlign: 'center',
  },
  cardsColumn: {
    alignSelf: 'stretch',
    gap: spacing.sm,
    marginTop: spacing.xl,
    marginHorizontal: spacing.xxl,
  },
  separator: {
    height: 1,
  },
  card: {
    backgroundColor: colors.cardBackground,
    borderRadius: 12,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md ,
    flexDirection: 'column',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardLabel: {
    ...typography.labelMd,
    color: colors.primary,
  },
  cardValue: {
    ...typography.titleMd,
    color: colors.textVariant,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
});

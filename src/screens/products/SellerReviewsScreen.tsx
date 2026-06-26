import React, { useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  ListRenderItem,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { RouteProp } from '@react-navigation/native';
import { colors, typography, spacing, radius, elevation } from '../../styles/theme';
import { HomeStackParamList } from '../../navigation/types';
import { useSellerReviewsStore } from '../../features/reviews/store/useSellerReviewsStore';
import { ReviewSummaryCard } from '../../features/reviews/components/ReviewSummaryCard';
import { SellerReview, SellerReviewRating } from '../../features/reviews/types';

type Props = {
  navigation: { goBack: () => void };
  route: RouteProp<HomeStackParamList, 'SellerReviews'>;
};

function StarRow({ score, size = 20 }: { score: number; size?: number }) {
  const filled = Math.floor(score);
  const hasHalf = score - filled >= 0.5;
  const empty = 5 - filled - (hasHalf ? 1 : 0);
  return (
    <View style={styles.starRow}>
      {Array.from({ length: filled }).map((_, i) => (
        <Ionicons key={`f${i}`} name="star" size={size} color={colors.secondary} />
      ))}
      {hasHalf && <Ionicons name="star-half" size={size} color={colors.secondary} />}
      {Array.from({ length: empty }).map((_, i) => (
        <Ionicons key={`e${i}`} name="star-outline" size={size} color={colors.secondary} />
      ))}
    </View>
  );
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString();
}

function SummaryCard({ summary }: { summary: SellerReviewRating }) {
  return (
    <View style={styles.summaryCard}>
      <Text style={styles.scoreNumber}>{summary.averageScore.toFixed(1)}</Text>
      <StarRow score={summary.averageScore} />
      <Text style={styles.reviewCount}>
        {`Based on ${summary.totalReviews} rating${summary.totalReviews === 1 ? '' : 's'}`}
      </Text>
    </View>
  );
}

export const SellerReviewsScreen = ({ navigation, route }: Props) => {
  const { sellerId } = route.params;
  const summary = useSellerReviewsStore((s) => s.summary);
  const reviews = useSellerReviewsStore((s) => s.reviews);
  const isLoading = useSellerReviewsStore((s) => s.isLoading);
  const isLoadingMore = useSellerReviewsStore((s) => s.isLoadingMore);
  const error = useSellerReviewsStore((s) => s.error);
  const fetchReviews = useSellerReviewsStore((s) => s.fetchReviews);
  const loadMore = useSellerReviewsStore((s) => s.loadMore);

  useEffect(() => {
    fetchReviews(sellerId);
  }, [sellerId]);

  const renderItem: ListRenderItem<SellerReview> = ({ item }) => (
    <View style={styles.reviewCard}>
      <View style={styles.reviewHeader}>
        <StarRow score={item.score} size={16} />
        <Text style={styles.reviewDate}>{formatDate(item.createdAt)}</Text>
      </View>
      {item.comment ? <Text style={styles.reviewComment}>{item.comment}</Text> : null}
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* ── Header ── */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.pageTitle}>Seller Reviews</Text>
      </View>

      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : error ? (
        <View style={styles.centered}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : (
        <FlatList
          data={reviews}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          onEndReached={loadMore}
          onEndReachedThreshold={0.5}
          ListHeaderComponent={
            <>
              {summary ? <SummaryCard summary={summary} /> : null}
              <ReviewSummaryCard sellerId={sellerId} />
            </>
          }
          ListFooterComponent={
            isLoadingMore ? (
              <ActivityIndicator
                style={styles.footerSpinner}
                size="small"
                color={colors.primary}
              />
            ) : null
          }
        />
      )}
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

  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  errorText: {
    ...typography.bodyMd,
    color: colors.textVariant,
    textAlign: 'center',
  },

  // Rating summary
  summaryCard: {
    marginHorizontal: spacing.xl,
    marginTop: spacing.xl,
    marginBottom: spacing.lg,
    backgroundColor: colors.cardBackground,
    borderRadius: radius.xl,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
    ...elevation.sm,
  },
  scoreNumber: {
    ...typography.displaySm,
    color: colors.primary,
  },
  starRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  reviewCount: {
    ...typography.bodyMd,
    color: colors.textVariant,
  },

  // List
  listContent: {
    paddingBottom: spacing.xxxl,
  },
  reviewCard: {
    marginHorizontal: spacing.xl,
    marginBottom: spacing.md,
    backgroundColor: colors.cardBackground,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
    ...elevation.sm,
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  reviewDate: {
    ...typography.bodySm,
    color: colors.textVariant,
  },
  reviewComment: {
    ...typography.bodyMd,
    color: colors.text,
    lineHeight: 20,
  },
  footerSpinner: {
    marginVertical: spacing.lg,
  },
});

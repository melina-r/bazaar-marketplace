import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { RouteProp } from '@react-navigation/native';
import { colors, typography, spacing, radius, elevation, components } from '../../styles/theme';
import { HomeStackParamList } from '../../navigation/types';

type Props = {
  navigation: { goBack: () => void };
  route: RouteProp<HomeStackParamList, 'Reviews'>;
};

function StarRow({ score }: { score: number }) {
  const filled = Math.floor(score);
  const hasHalf = score - filled >= 0.5;
  const empty = 5 - filled - (hasHalf ? 1 : 0);
  return (
    <View style={styles.starRow}>
      {Array.from({ length: filled }).map((_, i) => (
        <Ionicons key={`f${i}`} name="star" size={20} color={colors.secondary} />
      ))}
      {hasHalf && <Ionicons name="star-half" size={20} color={colors.secondary} />}
      {Array.from({ length: empty }).map((_, i) => (
        <Ionicons key={`e${i}`} name="star-outline" size={20} color={colors.secondary} />
      ))}
    </View>
  );
}

export const ReviewsScreen = ({ navigation }: Props) => {
  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* ── Header ── */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.pageTitle}>Reviews</Text>
      </View>

      {/* ── Rating summary card ── */}
      <View style={styles.summaryCard}>
        <Text style={styles.scoreNumber}>4.8</Text>
        <StarRow score={4.8} />
        <Text style={styles.reviewCount}>Based on 84 reviews</Text>
      </View>

      {/* ── Empty state ── */}
      <View style={styles.emptyState}>
        <View style={styles.emptyIconWrap}>
          <Ionicons name="chatbubble-outline" size={48} color={colors.primary} />
        </View>
        <Text style={styles.emptyTitle}>No reviews yet</Text>
        <Text style={styles.emptySubtitle}>
          Be the first to share your experience with this product.
        </Text>
        <TouchableOpacity style={[components.button.primaryYellow, styles.writeButton]} activeOpacity={0.85}>
          <Text style={components.button.primaryText}>WRITE A REVIEW</Text>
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

  // Rating summary
  summaryCard: {
    marginHorizontal: spacing.xl,
    marginTop: spacing.xl,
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

  // Empty state
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xxxl,
    gap: spacing.md,
  },
  emptyIconWrap: {
    width: 88,
    height: 88,
    borderRadius: radius.full,
    backgroundColor: colors.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  emptyTitle: {
    ...typography.titleLg,
    color: colors.text,
  },
  emptySubtitle: {
    ...typography.bodyMd,
    color: colors.textVariant,
    textAlign: 'center',
    lineHeight: 22,
  },
  writeButton: {
    marginTop: spacing.md,
    alignSelf: 'stretch',
  },
});

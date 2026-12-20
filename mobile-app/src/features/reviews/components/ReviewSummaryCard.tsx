import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, radius } from '../../../styles/theme';
import { getProductReviewSummary, getSellerReviewSummary } from '../services/reviewService';

// Renders an AI-generated review summary for either a product or a seller.
// Self-contained: fetches its own data and renders nothing until a summary
// exists (i.e. the entity has enough reviews for one to be generated).
type Props = { productId?: string; sellerId?: string };

export function ReviewSummaryCard({ productId, sellerId }: Props) {
  const [summary, setSummary] = useState('');

  useEffect(() => {
    let cancelled = false;
    const request = productId
      ? getProductReviewSummary(productId)
      : sellerId
        ? getSellerReviewSummary(sellerId)
        : null;
    if (!request) return;
    request
      .then((s) => {
        if (!cancelled) setSummary(s.summary);
      })
      .catch((e) => {
        console.log('[ReviewSummaryCard] error fetching summary:', e);
      });
    return () => {
      cancelled = true;
    };
  }, [productId, sellerId]);

  if (!summary) return null;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Ionicons name="sparkles-outline" size={16} color={colors.primary} />
        <Text style={styles.title}>Summary review</Text>
      </View>
      <Text style={styles.body}>{summary}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: spacing.xl,
    marginTop: spacing.md,
    marginBottom: spacing.xl,
    backgroundColor: colors.primaryContainer,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.primaryFixed,
    padding: spacing.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  title: {
    ...typography.titleSm,
    color: colors.primary,
  },
  body: {
    ...typography.bodyMd,
    color: colors.text,
    lineHeight: 22,
  },
});

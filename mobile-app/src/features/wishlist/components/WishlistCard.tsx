import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, radius, elevation } from '../../../styles/theme';
import { WishlistItem } from '../types';

type Props = {
  item: WishlistItem;
  onPress: () => void;
  onRemove: () => void;
};

export const WishlistCard = ({ item, onPress, onRemove }: Props) => {
  if (!item) return null;
  const heroUri = item.imageUris?.[0];
  const isOutOfStock = item.stock <= 0;
  const isPaused = !isOutOfStock && item.status !== 'active';

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85}>
      <View style={styles.imageWrap}>
        {heroUri ? (
          <Image source={{ uri: heroUri }} style={styles.image} resizeMode="cover" />
        ) : (
          <View style={styles.imagePlaceholder} />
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
        <TouchableOpacity style={styles.heartButton} onPress={onRemove} activeOpacity={0.7}>
          <Ionicons name="heart" size={18} color={colors.tertiary} />
        </TouchableOpacity>
      </View>

      <View style={styles.cardContent}>
        <Text style={styles.title} numberOfLines={2}>
          {item.title}
        </Text>
        <Text style={styles.price}>${item.unitPrice.toFixed(2)}</Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: colors.cardBackground,
    borderRadius: radius.lg,
    overflow: 'hidden',
    ...elevation.sm,
  },
  imageWrap: {
    width: 102,
    height: 102,
    backgroundColor: colors.imageBackground,
    flexShrink: 0,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: colors.imageBackground,
  },
  outOfStockBadge: {
    position: 'absolute',
    bottom: spacing.xs,
    left: spacing.xs,
    backgroundColor: colors.tertiary,
    borderRadius: radius.sm,
    paddingVertical: 2,
    paddingHorizontal: spacing.xs,
  },
  outOfStockBadgeText: {
    ...typography.labelSm,
    fontSize: 9,
    color: colors.onTertiary,
  },
  pausedBadge: {
    position: 'absolute',
    bottom: spacing.xs,
    left: spacing.xs,
    backgroundColor: colors.textVariant,
    borderRadius: radius.sm,
    paddingVertical: 2,
    paddingHorizontal: spacing.xs,
  },
  pausedBadgeText: {
    ...typography.labelSm,
    fontSize: 9,
    color: colors.onPrimary,
  },
  heartButton: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    width: 30,
    height: 30,
    borderRadius: radius.full,
    backgroundColor: colors.cardBackground,
    alignItems: 'center',
    justifyContent: 'center',
    ...elevation.sm,
  },
  cardContent: {
    flex: 1,
    padding: spacing.md,
    paddingBottom: spacing.xl,
    justifyContent: 'flex-start',
    gap: spacing.xs,
  },
  title: {
    ...typography.titleSm,
    color: colors.text,
  },
  price: {
    ...typography.bodyBoldLg,
    color: colors.primary,
  },
});

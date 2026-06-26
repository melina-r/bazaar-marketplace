import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import { colors, elevation, radius, spacing, typography } from '../../../styles/theme';
import { SalesOrderItem } from '../../seller/types';

type Props = {
  item: SalesOrderItem;
  /** Optional content rendered below the price (e.g. a "Leave a review" button for buyers). */
  footerSlot?: React.ReactNode;
};

export function OrderItemCard({ item, footerSlot }: Props) {
  const price = item.price ? Number(item.price).toFixed(2) : 0;
  return (
    <View style={styles.itemCard}>
      <View style={styles.itemRow}>
        <View style={styles.itemThumbnailWrap}>
          {item.imageUri ? (
            <Image source={{ uri: item.imageUri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
          ) : (
            <View style={styles.itemThumbnailPlaceholder} />
          )}
        </View>

        <View style={styles.itemContent}>
          <Text style={styles.itemName} numberOfLines={2}>
            {item.productName}
          </Text>
          <Text style={styles.itemVariant}>
            Quantity: {item.quantity}
            {item.variant ? ` • ${item.variant}` : ''}
          </Text>
          <Text style={styles.itemPrice}>${price}</Text>
        </View>
      </View>

      {footerSlot}
    </View>
  );
}

const styles = StyleSheet.create({
  itemCard: {
    backgroundColor: colors.cardBackground,
    borderRadius: radius.xl,
    padding: spacing.lg,
    ...elevation.sm,
  },
  itemRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  itemThumbnailWrap: {
    width: 72,
    height: 72,
    borderRadius: radius.md,
    overflow: 'hidden',
    flexShrink: 0,
  },
  itemThumbnailPlaceholder: {
    flex: 1,
    backgroundColor: colors.imageBackground,
  },
  itemContent: {
    flex: 1,
    justifyContent: 'space-between',
  },
  itemName: {
    ...typography.titleSm,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  itemVariant: {
    ...typography.bodySm,
    color: colors.textVariant,
    marginBottom: spacing.sm,
  },
  itemPrice: {
    ...typography.bodyBoldLg,
    color: colors.primary,
    alignSelf: 'flex-end',
  },
});

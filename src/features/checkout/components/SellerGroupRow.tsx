import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, elevation, radius, spacing, typography } from '../../../styles/theme';
import { SellerGroup } from '../types';
import { getUsername } from '../../profile/services/profileService';


export const SellerGroupRow = ({ group, isLast }: { group: SellerGroup; isLast: boolean }) => {
  const [sellerName, setSellerName] = useState('Loading...');

  useEffect(() => {
    let isMounted = true;

    const fetchSellerName = async () => {
      try {
        const name = await getUsername(group.sellerKey);
        if (isMounted) setSellerName(name);
      } catch (error) {
        console.error(`Error fetching seller name for sellerKey ${group.sellerKey}:`, error);
        if (isMounted) setSellerName(group.sellerLabel || 'Marketplace Seller');
      }
    };

    fetchSellerName();
    return () => {
      isMounted = false;
    };
  }, [group.sellerKey]);

  return (
    <View style={[styles.sellerGroup, !isLast && styles.sellerGroupWithSpacing]}>
      <Text style={styles.sellerTitle}>Sold by: {sellerName}</Text>

      {group.items.map((item) => (
        <View key={item.id} style={styles.summaryItem}>
          <View style={styles.productThumbWrap}>
            {item.imageUris?.[0] ? (
              <Image source={{ uri: item.imageUris[0] }} style={styles.productThumb} resizeMode="cover" />
            ) : (
              <View style={styles.productThumbFallback}>
                <Ionicons name="image-outline" size={18} color={colors.textHint} />
              </View>
            )}
          </View>

          <View style={styles.summaryItemText}>
            <Text style={styles.summaryItemTitle} numberOfLines={1}>
              {item.title}
            </Text>
            <Text style={styles.summaryItemSubtitle}>Qty: {item.quantity}</Text>
          </View>

          <Text style={styles.summaryItemPrice}>${item.lineTotal.toFixed(2)}</Text>
        </View>
      ))}
    </View>
  );
};


const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.cardBackground,
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.md,
    ...elevation.sm,
  },
  sectionTitle: { ...typography.labelMd, color: colors.primary, textAlign: 'center' },
  sellerGroup: { gap: spacing.sm },
  sellerGroupWithSpacing: { marginBottom: spacing.md },
  sellerTitle: { ...typography.labelSm, color: colors.primary, marginBottom: spacing.xs },
  summaryItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.sm },
  productThumbWrap: {
    width: 48,
    height: 48,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.imageBackground,
  },
  productThumb: { width: '100%', height: '100%' },
  productThumbFallback: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  summaryItemText: { flex: 1, gap: 2 },
  summaryItemTitle: { ...typography.bodySm, color: colors.text },
  summaryItemSubtitle: { ...typography.bodySm, color: colors.textVariant },
  summaryItemPrice: { ...typography.bodyBoldLg, color: colors.text },
});
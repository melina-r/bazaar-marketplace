import { StyleSheet, Text, View } from 'react-native';
import { colors, elevation, radius, spacing, typography } from '../../../styles/theme';
import { SellerGroup } from '../types';
import { SellerGroupRow } from './SellerGroupRow';

type Props = {
  groupedItems: SellerGroup[];
};

export const CheckoutOrderSummaryCard = ({ groupedItems }: Props) => {
  return (
    <View style={styles.card}>
      <Text style={styles.sectionTitle}>Order Summary</Text>

      {groupedItems.map((group, index) => (
        <SellerGroupRow
          key={group.sellerKey}
          group={group}
          isLast={index === groupedItems.length - 1}
        />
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
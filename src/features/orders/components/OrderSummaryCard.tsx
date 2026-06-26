import {
  View,
  Text,
  StyleSheet,
} from 'react-native';
import { colors, elevation, radius, spacing, typography } from '../../../styles/theme';

export function OrderSummaryCard( { itemTotals, grandTotal }: { itemTotals: { id: number; name: string; total: number }[]; grandTotal: number }) {
    return (
        <View style={styles.summaryCard}>
            <Text style={styles.summaryTitle}>Order Summary</Text>
            <View style={styles.summaryDivider} />

            <View style={styles.ticketList}>
            {itemTotals.map((item) => (
                <View key={item.id} style={styles.ticketRow}>
                <Text style={styles.ticketItemName} numberOfLines={1}>
                    {item.name}
                </Text>
                <Text style={styles.ticketItemTotal}>${item.total.toFixed(2)}</Text>
                </View>
            ))}
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.grandTotalRow}>
            <View>
                <Text style={styles.grandTotalLabel}>GRAND TOTAL</Text>
                <Text style={styles.grandTotalValue}>${grandTotal.toFixed(2)}</Text>
            </View>
            </View>
        </View>
    )
}


const styles = StyleSheet.create({
  summaryCard: {
    backgroundColor: colors.cardBackground,
    borderRadius: radius.xl,
    padding: spacing.lg,
    ...elevation.sm,
  },
  summaryTitle: {
    ...typography.titleLg,
    color: colors.primary,
    marginBottom: spacing.sm,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  summaryLabel: {
    ...typography.bodyMd,
    color: colors.textVariant,
  },
  summaryValue: {
    ...typography.bodyMd,
    color: colors.text,
  },
  summaryValueBold: {
    ...typography.bodyBoldLg,
    color: colors.text,
  },
  ticketList: {
    gap: spacing.sm,
  },
  ticketRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.md,
  },
  ticketItemName: {
    ...typography.bodyMd,
    color: colors.text,
    flex: 1,
  },
  ticketItemTotal: {
    ...typography.bodyBoldLg,
    color: colors.text,
  },
  summaryDivider: {
    height: 1,
    backgroundColor: colors.outlineVariant,
    marginBottom: spacing.lg,
    marginTop: spacing.lg,
  },
  grandTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  grandTotalLabel: {
    ...typography.labelSm,
    color: colors.textHint,
    marginBottom: spacing.xs,
  },
  grandTotalValue: {
    ...typography.headlineMd,
    color: colors.primary,
  },
});

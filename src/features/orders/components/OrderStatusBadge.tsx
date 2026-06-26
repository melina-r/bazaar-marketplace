import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { radius, spacing, typography } from '../../../styles/theme';
import { ORDER_STATUS_BADGE, SalesOrderStatus } from '../../seller/constants';

export function OrderStatusBadge({ status }: { status: SalesOrderStatus }) {
  const normalizedStatus = (status || '').toUpperCase() as SalesOrderStatus;

  const badge = ORDER_STATUS_BADGE[normalizedStatus];

  if (!badge) {
    return (
      <View style={[styles.statusBadge, { backgroundColor: '#F4F4F5' }]}>
        <View style={[styles.statusDot, { backgroundColor: '#71717A' }]} />
        <Text style={[styles.statusText, { color: '#27272A' }]}>
          {status.toUpperCase()}
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
      <View style={[styles.statusDot, { backgroundColor: badge.dot }]} />
      <Text style={[styles.statusText, { color: badge.text }]}>{badge.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderRadius: radius.full,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: radius.full,
  },
  statusText: {
    ...typography.labelSm,
    fontSize: 10,
  },
});

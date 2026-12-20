import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image } from 'react-native';
import { colors, radius, spacing, typography } from '../../../styles/theme';
import { OrderStatusBadge } from './OrderStatusBadge';
import { SalesOrderStatus } from '../../seller/constants';
import { getUsername } from '../../profile/services/profileService';

type OrderRowData = {
  id: number | string;
  title: string;
  price: number;
  subtitle: string;
  timestamp: string;
  status: string;
  imageUri?: string;
};

type Props = {
  order: OrderRowData;
  isLast: boolean;
  onPress: () => void;
  metaLabel: string;
  metaValue?: string;
};

export function OrderRow({ order, isLast, onPress, metaLabel, metaValue }: Props) {
  const status = order.status as SalesOrderStatus;
  const [customerName, setCustomerName] = useState('Loading...');

  useEffect(() => {
    if (!metaValue) {
      setCustomerName('');
      return;
    }

    let isMounted = true;

    const fetchUsername = async () => {
      try {
        const name = await getUsername(metaValue);
        if (isMounted) setCustomerName(name);
      } catch (err) {
        console.error(`Error fetching username for ${metaValue}:`, err);
        if (isMounted) setCustomerName('');
      }
    };

    fetchUsername();
    return () => { isMounted = false; };
  }, [metaValue]);

  return (
    <TouchableOpacity
      style={[styles.orderRow, !isLast && styles.orderRowBorder]}
      onPress={onPress}
      activeOpacity={0.85}
    >
      <View style={styles.thumbnailWrap}>
        {order.imageUri ? (
          <Image source={{ uri: order.imageUri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
        ) : (
          <View style={styles.thumbnailPlaceholder} />
        )}
      </View>

      <View style={styles.orderContent}>
        <View style={styles.orderTopRow}>
          <Text style={styles.productName} numberOfLines={1}>
            {order.title}
          </Text>
          <Text style={styles.price}>${Number(order.price ?? 0).toFixed(2)}</Text>
        </View>

        {customerName ? (
          <Text style={styles.orderMeta}>
            {metaLabel}: <Text style={styles.customerNameBold}>{customerName}</Text>
          </Text>
        ) : null}

        <View style={styles.orderBottomRow}>
          <Text style={styles.timestamp}>{order.timestamp}</Text>
          <OrderStatusBadge status={status} />
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  orderRow: {
    flexDirection: 'row',
    padding: spacing.lg,
    gap: spacing.md,
  },
  orderRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.outlineVariant,
  },
  thumbnailWrap: {
    width: 64,
    height: 64,
    borderRadius: radius.md,
    overflow: 'hidden',
    flexShrink: 0,
  },
  thumbnailPlaceholder: {
    flex: 1,
    backgroundColor: colors.imageBackground,
  },
  orderContent: {
    flex: 1,
  },
  orderTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  productName: {
    ...typography.titleSm,
    color: colors.text,
    flex: 1,
  },
  price: {
    ...typography.bodyBoldLg,
    color: colors.primary,
  },
  orderMeta: {
    ...typography.bodySm,
    color: colors.textVariant,
    marginBottom: spacing.xs,
  },
  customerNameBold: {
    ...typography.bodySm,
    color: colors.text,
  },
  orderBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  timestamp: {
    ...typography.labelSm,
    color: colors.textHint,
    flex: 1,
  },
});
import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useShallow } from 'zustand/react/shallow';
import { colors, typography, spacing, radius, elevation } from '../../styles/theme';
import { OrdersStackParamList } from '../../navigation/types';
import {
  PURCHASE_ORDER_FILTERS,
  PurchaseOrderFilterType,
} from '../../features/orders/constants';
import { OrderFilterChips, OrderRow } from '../../features/orders/components';
import { useOrderStore } from '../../features/orders/store/useOrdersStore';
import { getOrderById } from '../../features/orders/services/orderService';
import { useProductImagesStore } from '../../features/products/store/useProductImagesStore';

type Props = {
  navigation: StackNavigationProp<OrdersStackParamList, 'PurchaseHistory'>;
};

export const PurchaseHistoryScreen = ({ navigation }: Props) => {
  const [activeFilter, setActiveFilter] = useState<PurchaseOrderFilterType>('all');

  const { orders, isLoading, fetchOrders } = useOrderStore(
    useShallow((s) => ({
      orders: s.orders,
      isLoading: s.isLoading,
      fetchOrders: s.fetchOrders,
    })),
  );
  const { images, ensureImages } = useProductImagesStore();
  const [productIdByOrder, setProductIdByOrder] = useState<Record<number, string>>({});

  // Refrescamos el listado cada vez que la pantalla recibe foco (al volver a ella)
  // y también cuando cambia el filtro mientras está visible.
  useFocusEffect(
    useCallback(() => {
      const backendStatus = activeFilter === 'all' ? undefined : activeFilter;

      fetchOrders({
        page: 1,
        pageSize: 20,
        status: backendStatus,
      });
    }, [activeFilter, fetchOrders]),
  );

  // El listado solo trae el resumen (sin items), así que resolvemos el primer
  // producto de cada orden vía su detalle y cacheamos su foto principal.
  useEffect(() => {
    if (orders.length === 0) {
      setProductIdByOrder({});
      return;
    }

    let active = true;
    (async () => {
      const entries = await Promise.all(
        orders.map(async (order) => {
          try {
            const detail = await getOrderById(order.id);
            return [order.id, detail.items?.[0]?.productId] as const;
          } catch {
            return [order.id, undefined] as const;
          }
        }),
      );
      if (!active) return;

      const map: Record<number, string> = {};
      for (const [id, productId] of entries) {
        if (productId) map[id] = productId;
      }
      setProductIdByOrder(map);
      await ensureImages(Object.values(map));
    })();

    return () => {
      active = false;
    };
  }, [orders]);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.pageTitle}>My Purchases</Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={() => {
              const backendStatus = activeFilter === 'all' ? undefined : activeFilter;
              void fetchOrders(
                {
                  page: 1,
                  pageSize: 20,
                  status: backendStatus,
                },
                { force: true },
              );
            }}
            tintColor={colors.primary}
          />
        }
      >
        <Text style={styles.pageSubtitle}>Track your orders and leave reviews</Text>

        <OrderFilterChips
          filters={PURCHASE_ORDER_FILTERS}
          activeKey={activeFilter}
          onChange={(key) => setActiveFilter(key as PurchaseOrderFilterType)}
        />

        <View style={styles.ordersCard}>
          {isLoading ? (
            <ActivityIndicator size="large" color={colors.primary} style={{ padding: spacing.xl }} />
          ) : orders.length === 0 ? (
            <Text style={styles.emptyText}>No orders in this category yet.</Text>
          ) : (
            orders.map((order, index) => {
            const adaptedOrderRow = {
              id: order.id,
              title: `Order #${order.id}`,
              price: order.totalAmount ? Number(order.totalAmount) : 0,
              subtitle: `Status: ${order.status.toUpperCase()}`,
              timestamp: new Date(order.createdAt).toLocaleDateString(),
              status: order.status,
              imageUri: images[productIdByOrder[order.id]],
            };

            return (
              <OrderRow
                key={order.id}
                order={adaptedOrderRow}
                isLast={index === orders.length - 1}
                onPress={() => navigation.navigate('BuyerOrderDetail', { orderId: order.id })}
                metaLabel=""
              />
            );
          })
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.mainBackground,
  },
  scroll: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxxl,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  pageTitle: {
    ...typography.headlineSm,
    color: colors.primary,
    marginRight: spacing.lg,
  },
  pageSubtitle: {
    ...typography.bodyMd,
    textAlign: 'right',
    color: colors.textVariant,
    marginTop: spacing.xs,
    marginRight: spacing.xl + spacing.xs,
    marginBottom: spacing.lg,
  },
  iconButton: {
    padding: spacing.xs,
  },
  ordersCard: {
    backgroundColor: colors.cardBackground,
    borderRadius: radius.xl,
    overflow: 'hidden',
    ...elevation.sm,
  },
  emptyText: {
    ...typography.bodyMd,
    color: colors.textVariant,
    textAlign: 'center',
    padding: spacing.xl,
  },
});

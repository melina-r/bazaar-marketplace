import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { colors, typography, spacing, radius, elevation } from '../../styles/theme';
import { StackNavigationProp } from '@react-navigation/stack';
import { useShallow } from 'zustand/react/shallow';
import { SalesStackParamList } from '../../navigation/types';
import {
  SALES_ORDER_FILTERS,
  SalesOrderFilterType,
  SalesOrderStatus,
} from '../../features/seller/constants';
import { OrderFilterChips, OrderRow } from '../../features/orders/components';
import { useAuthStore } from '../../store/useAuthStore';
import { useFulfillmentStore } from '../../features/orders/store/useSellerSalesHistoryStore';
import { getFulfillmentById } from '../../features/orders/services/fullfillmentService';
import { useProductImagesStore } from '../../features/products/store/useProductImagesStore';
import { getUsername } from '../../features/profile/services/profileService';

type Props = {
  navigation: StackNavigationProp<SalesStackParamList, 'SellerSalesHistory'>;
};

export const SellerSalesHistoryScreen = ({ navigation }: Props) => {
  const [activeFilter, setActiveFilter] = useState<SalesOrderFilterType>('all');

  const { user } = useAuthStore();
  const { fulfillments, isLoading, fetchFulfillments } = useFulfillmentStore(
    useShallow((s) => ({
      fulfillments: s.fulfillments,
      isLoading: s.isLoading,
      fetchFulfillments: s.fetchFulfillments,
    })),
  );
  const { images, ensureImages } = useProductImagesStore();
  const [productIdByFulfillment, setProductIdByFulfillment] = useState<Record<number, string>>({});

  // Refrescamos el listado cada vez que la pantalla recibe foco (al volver a ella)
  // y también cuando cambia el filtro mientras está visible.
  useFocusEffect(
    useCallback(() => {
      if (!user) return;

      const backendStatus = activeFilter === 'all' ? undefined : activeFilter;

      fetchFulfillments({
        page: 1,
        pageSize: 20,
        status: backendStatus,
      });
    }, [activeFilter, user, fetchFulfillments]),
  );

  // El listado solo trae el resumen (sin items), así que resolvemos el primer
  // producto de cada fulfillment vía su detalle y cacheamos su foto principal.
  useEffect(() => {
    if (fulfillments.length === 0) {
      setProductIdByFulfillment({});
      return;
    }

    let active = true;
    (async () => {
      const entries = await Promise.all(
        fulfillments.map(async (fulfillment) => {
          try {
            const detail = await getFulfillmentById(fulfillment.id);
            return [fulfillment.id, detail.items?.[0]?.productId] as const;
          } catch {
            return [fulfillment.id, undefined] as const;
          }
        }),
      );
      if (!active) return;

      const map: Record<number, string> = {};
      for (const [id, productId] of entries) {
        if (productId) map[id] = productId;
      }
      setProductIdByFulfillment(map);
      await ensureImages(Object.values(map));
    })();

    return () => {
      active = false;
    };
  }, [fulfillments]);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.pageTitle}>Sales History</Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={() => {
              if (!user) return;
              const backendStatus = activeFilter === 'all' ? undefined : activeFilter;
              void fetchFulfillments(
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
        <Text style={styles.pageSubtitle}>Track and fulfill customer orders</Text>

        <OrderFilterChips
          filters={SALES_ORDER_FILTERS}
          activeKey={activeFilter}
          onChange={(key) => setActiveFilter(key as SalesOrderFilterType)}
        />

        <View style={styles.ordersCard}>
          {isLoading ? (
            <ActivityIndicator size="large" color={colors.primary} style={{ padding: 20 }} />
          ) : fulfillments.length === 0 ? (
            <Text style={styles.emptyText}>No orders in this category yet.</Text>
          ) : (
            fulfillments.map((fulfillment, index) => {
              const validStatuses: SalesOrderStatus[] = ['CONFIRMED', 'PREPARING', 'SHIPPED', 'DELIVERED'];

              const badgeStatus: SalesOrderStatus = validStatuses.includes(fulfillment.status as SalesOrderStatus)
                ? (fulfillment.status as SalesOrderStatus)
                : 'CONFIRMED';

              return (
                <OrderRow
                  key={fulfillment.id}
                  order={{
                    id: fulfillment.id,
                    title: `Fulfillment #${fulfillment.id}`,
                    price: fulfillment.totalAmount,
                    subtitle: `Order #${fulfillment.orderId}`,
                    timestamp: new Date(fulfillment.createdAt).toLocaleDateString(),
                    status: badgeStatus,
                    imageUri: images[productIdByFulfillment[fulfillment.id]],
                  }}
                  metaLabel="Customer"
                  metaValue={fulfillment.buyerId} 
                  isLast={index === fulfillments.length - 1}
                  onPress={() => navigation.navigate('SellerOrderDetail', { orderId: fulfillment.id })}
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

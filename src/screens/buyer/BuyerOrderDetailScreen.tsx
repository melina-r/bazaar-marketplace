import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator, Alert, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { colors, typography, spacing, radius, elevation, components } from '../../styles/theme';
import { OrdersStackParamList } from '../../navigation/types';
import { OrderItemCard } from '../../features/orders/components';
import { getApiErrorMessage } from '../../services/api';
import {
  ReviewTarget,
  WriteReviewModal,
} from '../../features/reviews/components/WriteReviewModal';
import {
  productReviewKey,
  sellerReviewKey,
  useReviewSubmissionStore,
} from '../../features/reviews/store/useReviewSubmissionStore';
import { useOrderStore } from '../../features/orders/store/useOrdersStore';
import { useProductImagesStore } from '../../features/products/store/useProductImagesStore';
import { useSellerDisplayNames } from '../../features/profile/useSellerDisplayNames';
import { OrderItem, OrderFulfillment, OrderHistoryEvent } from '../../features/orders/types';
import { OrderSummaryCard } from '../../features/orders/components/OrderSummaryCard';
import { retryOrderCheckout } from '../../features/checkout/services/checkoutService';
import { notifyError } from '../../services/notify';

type Props = {
  navigation: StackNavigationProp<OrdersStackParamList, 'BuyerOrderDetail'>;
  route: RouteProp<OrdersStackParamList, 'BuyerOrderDetail'>;
};

type StatusMeta = { label: string; icon: React.ComponentProps<typeof Ionicons>['name'] };

// Estado a nivel orden (OrderStatus en bazaar-orders).
const ORDER_STATUS_META: Record<string, StatusMeta> = {
  PENDING: { label: 'Pending payment', icon: 'time-outline' },
  CONFIRMED: { label: 'Confirmed', icon: 'checkmark-circle-outline' },
  REJECTED: { label: 'Payment rejected', icon: 'close-circle-outline' },
  CANCELLED: { label: 'Cancelled', icon: 'close-circle-outline' },
  REFUND_IN_PROGRESS: { label: 'Refund in progress', icon: 'cash-outline' },
  REFUND_PROCESSED: { label: 'Refund processed', icon: 'cash-outline' },
  DELIVERED: { label: 'Delivered', icon: 'checkmark-done-circle-outline' },
};

// Estado por envío de cada vendedor (FulfillmentStatus en bazaar-orders).
const FULFILLMENT_STATUS_LABEL: Record<string, string> = {
  CONFIRMED: 'Confirmed',
  PREPARING: 'Preparing',
  SHIPPED: 'Shipped',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
};

function StarRow({ score, size = 16 }: { score: number; size?: number }) {
  return (
    <View style={styles.starRow}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Ionicons
          key={i}
          name={i < score ? 'star' : 'star-outline'}
          size={size}
          color={colors.secondary}
        />
      ))}
    </View>
  );
}

// Read-only display of a review the buyer already left.
function LeftReviewBlock({ score, comment }: { score: number; comment: string | null }) {
  return (
    <View style={styles.leftReview}>
      <View style={styles.leftReviewHeader}>
        <Ionicons name="checkmark-circle" size={16} color={colors.primary} />
        <Text style={styles.leftReviewLabel}>Your review</Text>
        <StarRow score={score} />
      </View>
      {comment ? <Text style={styles.leftReviewComment}>{comment}</Text> : null}
    </View>
  );
}

export const BuyerOrderDetailScreen = ({ navigation, route }: Props) => {
  const { orderId } = route.params;

  const {
    currentOrder: order,
    history,
    isLoading,
    isUpdating,
    fetchOrderById,
    fetchOrderHistory,
    confirmDelivery,
    clearCurrentOrder,
  } = useOrderStore();
  const [target, setTarget] = useState<ReviewTarget | null>(null);
  const [isRetrying, setIsRetrying] = useState(false);

  const productReviews = useReviewSubmissionStore((s) => s.productReviews);
  const sellerReviews = useReviewSubmissionStore((s) => s.sellerReviews);
  const loadReviewsForOrder = useReviewSubmissionStore((s) => s.loadForOrder);

  const productImages = useProductImagesStore((s) => s.images);
  const ensureImages = useProductImagesStore((s) => s.ensureImages);

  useEffect(() => {
    if (orderId) {
      fetchOrderById(orderId);
      fetchOrderHistory(orderId);
      // Bring in any reviews this buyer already left for the order so we can show
      // them and hide the "leave a review" action.
      loadReviewsForOrder(String(orderId));
    }
    return () => clearCurrentOrder();
  }, [orderId]);

  // Los items traen productId pero no la imagen: la resolvemos contra products.
  useEffect(() => {
    if (order?.items?.length) {
      ensureImages(order.items.map((it) => it.productId));
    }
  }, [order]);

  const sellerIds = useMemo(
    () => [...new Set(order?.items.map((it) => it.sellerId).filter(Boolean) ?? [])],
    [order?.items],
  );
  const sellerDisplayNames = useSellerDisplayNames(sellerIds);

  const sellerGroups = useMemo(() => {
    if (!order) return [];
    // Cada vendedor de la orden se corresponde con un fulfillment (su envío).
    const fulfillmentBySeller = new Map<string, OrderFulfillment>();
    order.fulfillments?.forEach((f) => fulfillmentBySeller.set(f.sellerId, f));

    const groups = new Map<
      string,
      { id: string; name: string; items: OrderItem[]; fulfillment?: OrderFulfillment }
    >();

    order.items.forEach((it) => {
      const id = it.sellerId || 'unknown';
      const name = sellerDisplayNames[id] ?? 'Seller';
      const group = groups.get(id);
      if (group) {
        group.items.push(it);
      } else {
        groups.set(id, { id, name, items: [it], fulfillment: fulfillmentBySeller.get(id) });
      }
    });
    return Array.from(groups.values());
  }, [order, sellerDisplayNames]);

  if (isLoading || !order) {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </SafeAreaView>
    );
  }

  const canReview = order.status === 'DELIVERED';
  const totalItemCount = order.items.reduce((acc, curr) => acc + curr.quantity, 0);

  const handleRetryPayment = async () => {
    setIsRetrying(true);
    try {
      const checkoutUrl = await retryOrderCheckout(order.id);
      await Linking.openURL(checkoutUrl);
    } catch (err) {
      notifyError(err, { fallback: 'Could not start payment. Please try again.' });
    } finally {
      setIsRetrying(false);
    }
  };

  const handleConfirmDelivery = (fulfillmentId: number) => {
    Alert.alert(
      'Confirm delivery',
      'Do you confirm you received this shipment?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: async () => {
            try {
              await confirmDelivery(fulfillmentId, order.id);
            } catch (err) {
              Alert.alert('Error', getApiErrorMessage(err, 'No se pudo confirmar la entrega'));
            }
          },
        },
      ],
    );
  };

  const handleProductReview = (item: OrderItem) => {
    setTarget({
      mode: 'product',
      orderId: String(order.id),
      productId: item.productId,
      name: item.title,
    });
  };

  const handleSellerReview = (sellerId: string, sellerName: string) => {
    setTarget({
      mode: 'seller',
      orderId: String(order.id),
      sellerId,
      name: sellerName,
    });
  };

  const statusMeta = ORDER_STATUS_META[order.status];
  const totalAmount = order.totalAmount ? Number(order.totalAmount).toFixed(2) : 0;
  
  const itemTotals = sellerGroups.flatMap((seller) =>
    seller.items.map((item) => ({
      id: item.id,
      name: item.title,
      total: Number(item.unitPrice) * item.quantity,
    })),
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.navigate('PurchaseHistory')} style={styles.iconButton} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={26} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.pageTitle}>Order Detail</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View style={styles.orderHeaderRow}>
          <Text style={styles.orderNumber}>Order #{order.id}</Text>
          <View style={styles.dateBadge}>
            <Text style={styles.dateBadgeText}>
              {new Date(order.createdAt).toLocaleDateString()}
            </Text>
          </View>
        </View>

        <View style={styles.statusCard}>
          <View style={styles.statusIconWrap}>
            <Ionicons name={statusMeta?.icon || 'help-circle-outline'} size={18} color={colors.onSecondary} />
          </View>
          <View style={styles.statusTextBlock}>
            <Text style={styles.statusLabel}>ORDER STATUS</Text>
            <Text style={styles.statusValue}>{statusMeta?.label || order.status}</Text>
          </View>
        </View>

        <View style={styles.infoCard}>
          <View style={styles.cardTitleRow}>
            <Ionicons name="location-outline" size={18} color={colors.primary} />
            <Text style={styles.cardTitle}>Shipping Address</Text>
          </View>
          <Text style={styles.buyerLine}>{order.shippingAddress}</Text>
        </View>

        <Text style={styles.sectionTitle}>
          {sellerGroups.length > 1 ? 'Items by seller' : 'Items'}
        </Text>
        <View style={styles.groupsList}>
          {sellerGroups.map((seller) => {
            const sellerReview = sellerReviews[sellerReviewKey(String(order.id), seller.id)];
            return (
              <View key={seller.id} style={styles.sellerCard}>
                <View style={styles.sellerCardHeader}>
                  <Ionicons name="storefront-outline" size={18} color={colors.primary} />
                  <Text style={styles.sellerCardName} numberOfLines={1}>
                    {seller.name}
                  </Text>
                  {seller.fulfillment ? (
                    <Text style={styles.fulfillmentStatus}>
                      {FULFILLMENT_STATUS_LABEL[seller.fulfillment.status] || seller.fulfillment.status}
                    </Text>
                  ) : null}
                </View>

                {seller.fulfillment?.trackingCode ? (
                  <View style={styles.trackingRow}>
                    <Ionicons name="navigate-outline" size={14} color={colors.textVariant} />
                    <Text style={styles.trackingText}>Tracking: {seller.fulfillment.trackingCode}</Text>
                  </View>
                ) : null}

                <View style={styles.sellerItems}>
                  {seller.items.map((item) => {
                    const productReview =
                      productReviews[productReviewKey(String(order.id), item.productId)];
                    return (
                      <OrderItemCard
                        key={item.id}
                        item={{
                          id: String(item.id),
                          productName: item.title,
                          price: item.unitPrice,
                          quantity: item.quantity,
                          imageUri: productImages[item.productId],
                        }}
                        footerSlot={
                          productReview ? (
                            <LeftReviewBlock
                              score={productReview.score}
                              comment={productReview.comment}
                            />
                          ) : canReview ? (
                            <TouchableOpacity
                              style={styles.reviewButton}
                              onPress={() => handleProductReview(item)}
                              activeOpacity={0.7}
                            >
                              <Ionicons name="star-outline" size={16} color={colors.primary} />
                              <Text style={styles.reviewButtonText}>Leave a review</Text>
                            </TouchableOpacity>
                          ) : undefined
                        }
                      />
                    );
                  })}
                </View>

                {seller.fulfillment?.status === 'SHIPPED' ? (
                  <>
                    <View style={styles.divider} />
                    <TouchableOpacity
                      style={[styles.sellerReviewButton, isUpdating && styles.disabledButton]}
                      onPress={() => handleConfirmDelivery(seller.fulfillment!.id)}
                      activeOpacity={0.85}
                      disabled={isUpdating}
                    >
                      <Ionicons name="checkmark-done-outline" size={18} color={colors.onSecondary} />
                      <Text style={components.button.primaryText} numberOfLines={1}>
                        CONFIRM DELIVERY
                      </Text>
                    </TouchableOpacity>
                  </>
                ) : null}

                {sellerReview ? (
                  <>
                    <View style={styles.divider} />
                    <Text style={styles.sellerReviewLabel}>Your seller review</Text>
                    <LeftReviewBlock score={sellerReview.score} comment={sellerReview.comment} />
                  </>
                ) : canReview ? (
                  <>
                    <View style={styles.divider} />
                    <TouchableOpacity
                      style={styles.sellerReviewButton}
                      onPress={() => handleSellerReview(seller.id, seller.name)}
                      activeOpacity={0.85}
                    >
                      <Ionicons name="star" size={18} color={colors.onSecondary} />
                      <Text style={components.button.primaryText} numberOfLines={1}>
                        RATE SELLER
                      </Text>
                    </TouchableOpacity>
                  </>
                ) : null}
              </View>
            );
          })}
        </View>

        <OrderSummaryCard itemTotals={itemTotals} grandTotal={Number(totalAmount)} />

        {order.status === 'PENDING' ? (
          <TouchableOpacity
            style={[styles.retryPaymentButton, isRetrying && styles.disabledButton]}
            onPress={handleRetryPayment}
            activeOpacity={0.85}
            disabled={isRetrying}
          >
            <Ionicons name="card-outline" size={18} color={colors.onSecondary} />
            <Text style={components.button.primaryText}>
              {isRetrying ? 'Processing...' : 'RETRY PAYMENT'}
            </Text>
          </TouchableOpacity>
        ) : null}

        {history.some((e) => e.level === 'fulfillment') ? (
          <>
            <Text style={styles.sectionTitle}>Status history</Text>
            <View style={styles.infoCard}>
              {history
                .filter((event: OrderHistoryEvent) => event.level === 'fulfillment')
                .map((event: OrderHistoryEvent, index) => {
                  const sellerName =
                    event.actorType === 'seller'
                      ? (sellerDisplayNames[event.actorId as string] ?? null)
                      : null;
                  return (
                    <View key={index} style={styles.historyRow}>
                      <View style={styles.historyDot} />
                      <View style={styles.historyContent}>
                        <Text style={styles.historyStatus}>
                          {FULFILLMENT_STATUS_LABEL[event.toStatus] ||
                            ORDER_STATUS_META[event.toStatus]?.label ||
                            event.toStatus}
                        </Text>
                        {sellerName ? (
                          <Text style={styles.historyMeta}>{sellerName}</Text>
                        ) : null}
                        <Text style={styles.historyMeta}>
                          {new Date(event.createdAt).toLocaleString()}
                        </Text>
                      </View>
                    </View>
                  );
                })}
            </View>
          </>
        ) : null}
      </ScrollView>

      <WriteReviewModal
        visible={target !== null}
        target={target}
        onClose={() => setTarget(null)}
      />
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
  iconButton: {
    padding: spacing.xs,
  },
  orderHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
  },
  orderNumber: {
    ...typography.headlineMd,
    color: colors.primary,
    flex: 1,
  },
  dateBadge: {
    backgroundColor: colors.sectionBackground,
    borderRadius: radius.full,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
  },
  dateBadgeText: {
    ...typography.labelSm,
    color: colors.textVariant,
  },
  statusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.cardBackground,
    borderRadius: radius.xl,
    borderLeftWidth: 4,
    borderLeftColor: colors.secondary,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    ...elevation.sm,
  },
  statusIconWrap: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: colors.secondaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusTextBlock: {
    flex: 1,
  },
  statusLabel: {
    ...typography.labelSm,
    color: colors.onSecondary,
    marginBottom: spacing.xs,
  },
  statusValue: {
    ...typography.titleLg,
    color: colors.text,
  },
  infoCard: {
    backgroundColor: colors.cardBackground,
    borderRadius: radius.xl,
    padding: spacing.lg,
    marginBottom: spacing.xl,
    ...elevation.sm,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  cardTitle: {
    ...typography.titleLg,
    color: colors.primary,
  },
  divider: {
    height: 1,
    backgroundColor: colors.outlineVariant,
    marginVertical: spacing.lg,
  },
  buyerLine: {
    ...typography.bodyMd,
    color: colors.textVariant,
    marginBottom: spacing.xs,
  },
  sectionTitle: {
    ...typography.titleLg,
    color: colors.primary,
    marginBottom: spacing.md,
  },
  groupsList: {
    gap: spacing.xl,
    marginBottom: spacing.xl,
  },
  sellerCard: {
    backgroundColor: colors.sectionBackground,
    borderRadius: radius.xl,
    padding: spacing.lg,
  },
  sellerCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  sellerCardName: {
    ...typography.titleLg,
    color: colors.text,
    flex: 1,
  },
  fulfillmentStatus: {
    ...typography.labelSm,
    color: colors.primary,
    textTransform: 'uppercase',
  },
  trackingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  trackingText: {
    ...typography.bodySm,
    color: colors.textVariant,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  historyDot: {
    width: 8,
    height: 8,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    marginTop: 6,
  },
  historyContent: {
    flex: 1,
  },
  historyStatus: {
    ...typography.bodyBoldLg,
    color: colors.text,
  },
  historyMeta: {
    ...typography.labelSm,
    color: colors.textHint,
  },
  sellerItems: {
    gap: spacing.md,
  },
  reviewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  reviewButtonText: {
    ...typography.labelLg,
    color: colors.primary,
  },
  starRow: {
    flexDirection: 'row',
    gap: 2,
  },
  leftReview: {
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.cardBackground,
    gap: spacing.xs,
  },
  leftReviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  leftReviewLabel: {
    ...typography.labelLg,
    color: colors.primary,
    flex: 1,
  },
  leftReviewComment: {
    ...typography.bodyMd,
    color: colors.text,
    lineHeight: 20,
  },
  sellerReviewLabel: {
    ...typography.labelLg,
    color: colors.primary,
    marginBottom: spacing.sm,
  },
  sellerReviewButton: {
    ...components.button.primaryYellow,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  disabledButton: {
    opacity: 0.6,
  },
  retryPaymentButton: {
    ...components.button.primaryYellow,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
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
  summaryDivider: {
    height: 1,
    backgroundColor: colors.outlineVariant,
    marginBottom: spacing.lg,
  },
  grandTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    gap: spacing.md,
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
  paymentBadge: {
    backgroundColor: colors.secondaryContainer,
    borderRadius: radius.sm,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    maxWidth: '45%',
  },
  paymentBadgeText: {
    ...typography.labelSm,
    fontSize: 9,
    color: colors.onSecondary,
    textAlign: 'center',
  },
});

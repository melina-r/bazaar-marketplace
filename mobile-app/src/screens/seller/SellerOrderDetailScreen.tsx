import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { colors, typography, spacing, radius, elevation, components } from '../../styles/theme';
import { SalesStackParamList } from '../../navigation/types';
import { SalesOrderStatus } from '../../features/seller/constants';
import { OrderItemCard } from '../../features/orders/components';
import { useAuthStore } from '../../store/useAuthStore';
import { useFulfillmentStore } from '../../features/orders/store/useSellerSalesHistoryStore';
import { useProductImagesStore } from '../../features/products/store/useProductImagesStore';
import { getApiErrorMessage } from '../../services/api';
import { OrderSummaryCard } from '../../features/orders/components/OrderSummaryCard';

type Props = {
  navigation: StackNavigationProp<SalesStackParamList, 'SellerOrderDetail'>;
  route: RouteProp<SalesStackParamList, 'SellerOrderDetail'>;
};

const STATUS_LABEL: Record<SalesOrderStatus, string> = {
  CONFIRMED: 'Confirmed',
  PREPARING: 'Preparing',
  SHIPPED: 'Shipped',
  DELIVERED: 'Delivered',
  REJECTED: 'Rejected',
};

const STATUS_ICON: Record<SalesOrderStatus, React.ComponentProps<typeof Ionicons>['name']> = {
  CONFIRMED: 'time-outline',
  PREPARING: 'cube-outline',
  SHIPPED: 'bus-outline',
  DELIVERED: 'checkmark-circle-outline',
  REJECTED: 'close-circle-outline',
};

// El vendedor solo avanza hasta SHIPPED. La entrega (SHIPPED -> DELIVERED) la
// confirma el comprador desde su detalle de orden.
const NEXT_ACTION: Partial<Record<SalesOrderStatus, { next: SalesOrderStatus; label: string }>> = {
  CONFIRMED: { next: 'PREPARING', label: 'Mark as preparing' },
  PREPARING: { next: 'SHIPPED', label: 'Mark as shipped' },
};

export const SellerOrderDetailScreen = ({ navigation, route }: Props) => {
  const { orderId } = route.params;

  const { user } = useAuthStore();
  const { currentFulfillment, isLoading, isUpdating, error, fetchFulfillmentById, clearFulfillments, prepare, ship } =
    useFulfillmentStore();

  const [status, setStatus] = useState<SalesOrderStatus>('CONFIRMED');
  const [trackingInput, setTrackingInput] = useState('');

  const productImages = useProductImagesStore((s) => s.images);
  const ensureImages = useProductImagesStore((s) => s.ensureImages);

  useEffect(() => {
    if (user && orderId) {
      fetchFulfillmentById(orderId);
    }
    return () => clearFulfillments();
  }, [orderId, user]);

  // Los items traen productId pero no la imagen: la resolvemos contra products.
  useEffect(() => {
    if (currentFulfillment?.items?.length) {
      ensureImages(currentFulfillment.items.map((it) => it.productId));
    }
  }, [currentFulfillment]);

  useEffect(() => {
    if (currentFulfillment) {
      setStatus(currentFulfillment.status as SalesOrderStatus);
    }
  }, [currentFulfillment]);

  const handleAdvance = async () => {
    if (!currentFulfillment) return;
    const action = NEXT_ACTION[status];
    if (!action) return;

    try {
      if (action.next === 'PREPARING') {
        await prepare(currentFulfillment.id);
      } else if (action.next === 'SHIPPED') {
        await ship(currentFulfillment.id, trackingInput.trim() || null);
      }
    } catch (err) {
      Alert.alert('Error', getApiErrorMessage(err, 'No se pudo actualizar el estado de la orden'));
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </SafeAreaView>
    );
  }

  if (!currentFulfillment) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconButton} activeOpacity={0.7}>
            <Ionicons name="arrow-back" size={26} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.pageTitle}>Order Detail</Text>
        </View>
        <View style={styles.errorBox}>
          <Ionicons name="alert-circle-outline" size={40} color={colors.textVariant} />
          <Text style={styles.errorText}>{error || 'No se pudo cargar la venta.'}</Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => fetchFulfillmentById(orderId)}
            activeOpacity={0.85}
          >
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const totalItemsCount = currentFulfillment.items.reduce((acc, item) => acc + item.quantity, 0);
  const itemTotals = currentFulfillment.items.map((item) => ({
    id: item.id,
    name: item.title,
    total: item.unitPrice * item.quantity,
  }));

  const grandTotal = itemTotals.reduce((acc, item) => acc + item.total, 0);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconButton} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={26} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.pageTitle}>Order Detail</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View style={styles.orderHeaderRow}>
          <Text style={styles.orderNumber}>Order #{currentFulfillment.orderId}</Text>
          <View style={styles.dateBadge}>
            <Text style={styles.dateBadgeText}>
              {new Date(currentFulfillment.createdAt).toLocaleDateString()}
            </Text>
          </View>
        </View>
        <Text style={styles.pageSubtitle}>
          Review the sales details and update the fulfillment status below.
        </Text>

        <View style={styles.statusCard}>
          <View style={styles.statusCardContent}>
            <View style={styles.statusIconWrap}>
              <Ionicons name={STATUS_ICON[status] || 'help-circle-outline'} size={18} color={colors.onSecondary} />
            </View>
            <View style={styles.statusTextBlock}>
              <Text style={styles.statusLabel}>CURRENT STATUS</Text>
              <Text style={styles.statusValue}>{STATUS_LABEL[status] || status}</Text>
            </View>
          </View>

          {/* Al enviar, el vendedor puede ingresar opcionalmente un código de seguimiento */}
          {status === 'PREPARING' ? (
            <TextInput
              style={styles.trackingInput}
              placeholder="Tracking code (optional)"
              placeholderTextColor={colors.textHint}
              value={trackingInput}
              onChangeText={setTrackingInput}
              autoCapitalize="characters"
            />
          ) : null}

          {NEXT_ACTION[status] ? (
            <TouchableOpacity
              style={[styles.updateStatusButton, isUpdating && styles.disabledButton]}
              onPress={handleAdvance}
              activeOpacity={0.85}
              disabled={isUpdating}
            >
              {isUpdating ? (
                <ActivityIndicator size="small" color={colors.onSecondary} />
              ) : (
                <>
                  <Text style={styles.updateStatusText}>{NEXT_ACTION[status]!.label}</Text>
                  <Ionicons name="arrow-forward" size={18} color={colors.onSecondary} />
                </>
              )}
            </TouchableOpacity>
          ) : status === 'SHIPPED' ? (
            <Text style={styles.statusHint}>Waiting for the buyer to confirm delivery.</Text>
          ) : status === 'DELIVERED' ? (
            <Text style={styles.statusHint}>This order was delivered.</Text>
          ) : null}
        </View>

        {currentFulfillment.trackingCode ? (
          <View style={styles.infoCard}>
            <View style={styles.cardTitleRow}>
              <Ionicons name="navigate-outline" size={18} color={colors.primary} />
              <Text style={styles.cardTitle}>Tracking Code</Text>
            </View>
            <Text style={styles.buyerName}>{currentFulfillment.trackingCode}</Text>
          </View>
        ) : null}

        <View style={styles.infoCard}>
          <View style={styles.cardTitleRow}>
            <Ionicons name="person-outline" size={18} color={colors.primary} />
            <Text style={styles.cardTitle}>Buyer Information</Text>
          </View>
          <Text style={styles.buyerName}>{currentFulfillment.buyerName}</Text>

          {/* El campo shippingAddress de la API viene como string completo */}
          <Text style={styles.buyerLine}>{currentFulfillment.shippingAddress}</Text>
        </View>

        <Text style={styles.sectionTitle}>Items Sold</Text>
        <View style={styles.itemsList}>
          {currentFulfillment.items.map((item) => (
            <OrderItemCard
              key={item.id}
              item={{
                id: String(item.id),
                productName: item.title,
                quantity: item.quantity,
                price: item.unitPrice,
                imageUri: productImages[item.productId],
              }}
            />
          ))}
        </View>

        <OrderSummaryCard itemTotals={itemTotals} grandTotal={grandTotal} />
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
  iconButton: {
    padding: spacing.xs,
  },
  orderHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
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
  pageSubtitle: {
    ...typography.bodySm,
    color: colors.textVariant,
    marginBottom: spacing.lg,
  },
  statusCard: {
    backgroundColor: colors.cardBackground,
    borderRadius: radius.xl,
    borderLeftWidth: 4,
    borderLeftColor: colors.secondary,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    ...elevation.sm,
  },
  statusCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.lg,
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
  updateStatusButton: {
    ...components.button.primaryYellow,
    flexDirection: 'row',
    gap: spacing.sm,
  },
  updateStatusText: {
    ...components.button.primaryText,
  },
  disabledButton: {
    opacity: 0.6,
  },
  trackingInput: {
    ...typography.bodyMd,
    color: colors.text,
    backgroundColor: colors.sectionBackground,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.md,
  },
  statusHint: {
    ...typography.bodySm,
    color: colors.textVariant,
    fontStyle: 'italic',
  },
  errorBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
  },
  errorText: {
    ...typography.bodyMd,
    color: colors.textVariant,
    textAlign: 'center',
  },
  retryButton: {
    ...components.button.primaryYellow,
    paddingHorizontal: spacing.xl,
  },
  retryText: {
    ...components.button.primaryText,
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
  buyerName: {
    ...typography.bodyBoldLg,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  buyerLine: {
    ...typography.bodyMd,
    color: colors.textVariant,
    marginBottom: spacing.xs,
  },
  divider: {
    height: 1,
    backgroundColor: colors.outlineVariant,
    marginVertical: spacing.lg,
  },
  emailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  buyerEmail: {
    ...typography.bodyMd,
    color: colors.primary,
  },
  sectionTitle: {
    ...typography.titleLg,
    color: colors.primary,
    marginBottom: spacing.md,
  },
  itemsList: {
    gap: spacing.md,
    marginBottom: spacing.xl,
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
  invoiceButton: {
    ...components.button.TertiaryWhite,
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  invoiceButtonText: {
    ...components.button.TertiaryText,
  },
  tipBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: colors.tertiaryContainer,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  tipText: {
    ...typography.bodySm,
    color: colors.text,
    flex: 1,
    fontStyle: 'italic',
  },
});

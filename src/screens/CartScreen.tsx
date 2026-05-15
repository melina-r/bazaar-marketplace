import React, { useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { StackNavigationProp } from '@react-navigation/stack';
import { useFocusEffect } from '@react-navigation/native';
import { colors, typography, spacing, radius, elevation, components } from '../styles/theme';
import { CartStackParamList } from '../navigation/types';
import { useCartStore } from '../features/cart/store/useCartStore';
import { CartItem } from '../features/cart/types';

type Props = {
  navigation: StackNavigationProp<CartStackParamList, 'Cart'>;
};

function CartItemRow({
  item,
  onIncrement,
  onDecrement,
  onRemove,
  onPress,
}: {
  item: CartItem;
  onIncrement: () => void;
  onDecrement: () => void;
  onRemove: () => void;
  onPress: () => void;
}) {
  const heroUri = item.imageUris?.[0];
  const isOutOfStock = item.stock <= 0;
  const isPaused = !isOutOfStock && item.status !== 'active';
  const isUnavailable = isOutOfStock || item.status !== 'active';

  return (
    <TouchableOpacity style={styles.itemRow} onPress={onPress} activeOpacity={0.85}>
      <View style={styles.itemImage}>
        {heroUri ? (
          <Image source={{ uri: heroUri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
        ) : null}
        {isOutOfStock && (
          <View style={styles.outOfStockBadge}>
            <Text style={styles.outOfStockBadgeText}>OUT OF STOCK</Text>
          </View>
        )}
        {isPaused && (
          <View style={styles.pausedBadge}>
            <Text style={styles.pausedBadgeText}>PAUSED</Text>
          </View>
        )}
      </View>

      <View style={styles.itemContent}>
        <View style={styles.itemTopRow}>
          <View style={styles.itemMeta}>
            <Text style={[styles.itemName, isUnavailable && styles.textUnavailable]} numberOfLines={2}>{item.title}</Text>
            <Text style={[styles.itemUnitPrice, isUnavailable && styles.textUnavailable]}>${item.unitPrice.toFixed(2)} each</Text>
          </View>
          <TouchableOpacity onPress={onRemove} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} activeOpacity={0.7}>
            <Ionicons name="trash-outline" size={16} color={colors.textHint} />
          </TouchableOpacity>
        </View>

        <View style={styles.itemBottomRow}>
          <Text style={[styles.itemPrice, isUnavailable && styles.textUnavailable]}>${item.lineTotal.toFixed(2)}</Text>

          <View style={[styles.qtyControl, isUnavailable && styles.qtyControlDisabled]}>
            <TouchableOpacity
              style={[styles.qtyButton, (item.quantity <= 1 || isUnavailable) && styles.qtyButtonDisabled]}
              onPress={onDecrement}
              activeOpacity={0.7}
              disabled={item.quantity <= 1 || isUnavailable}
            >
              <Ionicons name="remove" size={14} color={colors.textHint} />
            </TouchableOpacity>
            <Text style={[styles.qtyValue, isUnavailable && styles.textUnavailable]}>{item.quantity}</Text>
            <TouchableOpacity
              style={[styles.qtyButton, isUnavailable && styles.qtyButtonDisabled]}
              onPress={onIncrement}
              activeOpacity={0.7}
              disabled={isUnavailable}
            >
              <Ionicons name="add" size={14} color={isUnavailable ? colors.textHint : colors.text} />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export const CartScreen = ({ navigation }: Props) => {
  const { items, total, fetchCart, updateQuantity, removeItem, clearCart } = useCartStore();

  useFocusEffect(
    useCallback(() => {
      fetchCart();
    }, [fetchCart])
  );

  const subtotal = total;
  const shipping = subtotal > 0 ? 5.99 : 0;
  const grandTotal = subtotal + shipping;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Shopping Bag</Text>
        {items.length > 0 && (
          <TouchableOpacity onPress={clearCart} activeOpacity={0.7}>
            <Text style={styles.clearButton}>Clear all</Text>
          </TouchableOpacity>
        )}
      </View>

      {items.length === 0 ? (
        <View style={styles.emptyState}>
          <View style={styles.emptyIconWrapper}>
            <Ionicons name="cart-outline" size={56} color={colors.primary} />
          </View>
          <Text style={styles.emptyTitle}>Your cart is empty</Text>
          <Text style={styles.emptySubtitle}>Browse the marketplace and add items you love.</Text>
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
          {items.map((item) => (
            <CartItemRow
              key={item.id}
              item={item}
              onIncrement={() => updateQuantity(item.productId, item.quantity + 1)}
              onDecrement={() => updateQuantity(item.productId, Math.max(1, item.quantity - 1))}
              onRemove={() => removeItem(item.productId)}
              onPress={() => navigation.navigate('ProductDetail', { productId: item.productId })}
            />
          ))}

          <View style={styles.summaryCard}>
            <Text style={styles.summaryTitle}>Order Summary</Text>

            <View style={styles.summaryLine}>
              <Text style={styles.summaryLabel}>Subtotal</Text>
              <Text style={styles.summaryValue}>${subtotal.toFixed(2)}</Text>
            </View>
            <View style={styles.summaryLine}>
              <Text style={styles.summaryLabel}>Shipping</Text>
              <Text style={styles.summaryValue}>${shipping.toFixed(2)}</Text>
            </View>

            <View style={styles.divider} />

            <View style={styles.summaryLine}>
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={styles.totalValue}>${grandTotal.toFixed(2)}</Text>
            </View>
          </View>
        </ScrollView>
      )}

      <View style={styles.footer}>
        <TouchableOpacity
          style={[components.button.primaryYellow, items.length === 0 && styles.checkoutDisabled]}
          activeOpacity={0.85}
          disabled={items.length === 0}
        >
          <Text style={components.button.primaryText}>
            {items.length === 0 ? 'Nothing to checkout' : `Checkout    $${grandTotal.toFixed(2)}`}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.mainBackground,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.outlineVariant,
  },
  headerTitle: {
    ...typography.headlineSm,
    color: colors.primary,
  },
  clearButton: {
    ...typography.bodyBoldLg,
    color: colors.tertiary,
  },

  // Scroll
  scroll: {
    paddingTop: spacing.md,
    paddingBottom: spacing.xxxl,
    gap: spacing.xs,
  },

  // Item row
  itemRow: {
    flexDirection: 'row',
    backgroundColor: colors.cardBackground,
    marginHorizontal: spacing.xl,
    marginBottom: spacing.sm,
    borderRadius: radius.lg,
    overflow: 'hidden',
    ...elevation.sm,
  },
  itemImage: {
    width: 88,
    height: 88,
    backgroundColor: colors.imageBackground,
    flexShrink: 0,
    overflow: 'hidden',
  },
  outOfStockBadge: {
    position: 'absolute',
    bottom: spacing.xs,
    left: spacing.xs,
    backgroundColor: colors.tertiary,
    borderRadius: radius.sm,
    paddingVertical: 2,
    paddingHorizontal: spacing.xs,
  },
  outOfStockBadgeText: {
    ...typography.labelSm,
    fontSize: 9,
    color: colors.onTertiary,
  },
  pausedBadge: {
    position: 'absolute',
    bottom: spacing.xs,
    left: spacing.xs,
    backgroundColor: colors.textVariant,
    borderRadius: radius.sm,
    paddingVertical: 2,
    paddingHorizontal: spacing.xs,
  },
  pausedBadgeText: {
    ...typography.labelSm,
    fontSize: 9,
    color: colors.onPrimary,
  },
  textUnavailable: {
    color: colors.textHint,
  },
  qtyControlDisabled: {
    opacity: 0.5,
  },
  itemContent: {
    flex: 1,
    padding: spacing.md,
    justifyContent: 'space-between',
  },
  itemTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  itemMeta: {
    flex: 1,
  },
  itemName: {
    ...typography.titleSm,
    color: colors.text,
  },
  itemUnitPrice: {
    ...typography.bodySm,
    color: colors.textVariant,
    marginTop: 2,
  },
  itemBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
  },
  itemPrice: {
    ...typography.bodyBoldLg,
    color: colors.text,
  },

  // Qty control
  qtyControl: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.sectionBackground,
    borderRadius: radius.full,
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  qtyButton: {
    width: 24,
    height: 24,
    borderRadius: radius.full,
    backgroundColor: colors.cardBackground,
    alignItems: 'center',
    justifyContent: 'center',
    ...elevation.sm,
  },
  qtyButtonDisabled: {
    opacity: 0.4,
  },
  qtyValue: {
    ...typography.titleSm,
    color: colors.text,
    minWidth: 16,
    textAlign: 'center',
  },

  // Order summary card
  summaryCard: {
    marginHorizontal: spacing.xl,
    marginTop: spacing.lg,
    backgroundColor: colors.cardBackground,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.md,
    ...elevation.sm,
  },
  summaryTitle: {
    ...typography.titleMd,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  summaryLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    ...typography.bodyMd,
    color: colors.textVariant,
  },
  summaryValue: {
    ...typography.bodyMd,
    color: colors.text,
  },
  divider: {
    height: 1,
    backgroundColor: colors.outlineVariant,
    marginVertical: spacing.xs,
  },
  totalLabel: {
    ...typography.titleMd,
    color: colors.text,
  },
  totalValue: {
    ...typography.titleMd,
    color: colors.primary,
  },

  // Footer
  footer: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
  },
  checkoutDisabled: {
    opacity: 0.5,
  },

  // Empty state
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xxxl,
    gap: spacing.md,
  },
  emptyIconWrapper: {
    width: 96,
    height: 96,
    borderRadius: radius.full,
    backgroundColor: colors.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  emptyTitle: {
    ...typography.titleLg,
    color: colors.text,
    textAlign: 'center',
  },
  emptySubtitle: {
    ...typography.bodyMd,
    color: colors.textVariant,
    textAlign: 'center',
  },
});

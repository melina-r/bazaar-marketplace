import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  type GestureResponderEvent,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { colors, typography, spacing, radius, elevation } from '../../../styles/theme';
import { useCartStore } from '../store/useCartStore';
import { getCartItemAvailabilityIssue } from '../cartAvailability';
import { useGuestStore } from '../../../store/useGuestStore';

type Props = {
  productId: string;
  variant?: 'compact' | 'default';
};

export const CartQuantityControl = ({ productId, variant = 'compact' }: Props) => {
  const isGuest = useGuestStore((s) => s.isGuest);
  const requireAuth = useGuestStore((s) => s.requireAuth);
  const cartItem = useCartStore((s) => s.items.find((item) => item.productId === productId));
  const addItem = useCartStore((s) => s.addItem);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);

  const quantity = cartItem?.quantity ?? 0;
  const availabilityIssue = cartItem ? getCartItemAvailabilityIssue(cartItem) : null;
  const disableIncrement =
    !cartItem ||
    availabilityIssue === 'out_of_stock' ||
    availabilityIssue === 'paused' ||
    quantity >= cartItem.stock;

  const stopPress = (event: GestureResponderEvent, action: () => void) => {
    event.stopPropagation();
    if (isGuest) {
      requireAuth();
      return;
    }
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    action();
  };

  const isCompact = variant === 'compact';

  if (quantity === 0) {
    return (
      <TouchableOpacity
        style={[styles.addButton, isCompact && styles.addButtonCompact]}
        onPress={(event) => stopPress(event, () => void addItem({ productId, quantity: 1 }, { silent: true }))}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel="Add to cart"
      >
        <Ionicons name="add" size={isCompact ? 16 : 18} color={colors.onSecondary} />
      </TouchableOpacity>
    );
  }

  return (
    <View style={[styles.qtyControl, isCompact && styles.qtyControlCompact]}>
      <TouchableOpacity
        style={[styles.qtyButton, isCompact && styles.qtyButtonCompact]}
        onPress={(event) =>
          stopPress(event, () =>
            void (quantity <= 1
              ? removeItem(productId)
              : updateQuantity(productId, quantity - 1)),
          )
        }
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel={quantity <= 1 ? 'Remove from cart' : 'Decrease quantity'}
      >
        <Ionicons
          name={quantity <= 1 ? 'trash-outline' : 'remove'}
          size={isCompact ? 12 : 14}
          color={quantity <= 1 ? colors.tertiary : colors.text}
        />
      </TouchableOpacity>

      <Text style={[styles.qtyValue, isCompact && styles.qtyValueCompact]}>{quantity}</Text>

      <TouchableOpacity
        style={[styles.qtyButton, isCompact && styles.qtyButtonCompact, disableIncrement && styles.qtyButtonDisabled]}
        onPress={(event) =>
          stopPress(event, () => void updateQuantity(productId, quantity + 1))
        }
        activeOpacity={0.7}
        disabled={disableIncrement}
        accessibilityRole="button"
        accessibilityLabel="Increase quantity"
      >
        <Ionicons
          name="add"
          size={isCompact ? 12 : 14}
          color={disableIncrement ? colors.textHint : colors.text}
        />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  addButton: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    backgroundColor: colors.secondaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
    ...elevation.sm,
  },
  addButtonCompact: {
    width: 28,
    height: 28,
  },
  qtyControl: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.secondaryContainer,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    gap: 2,
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
  },
  qtyControlCompact: {
    paddingHorizontal: 3,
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
  qtyButtonCompact: {
    width: 22,
    height: 22,
  },
  qtyButtonDisabled: {
    opacity: 0.4,
  },
  qtyValue: {
    ...typography.titleSm,
    color: colors.text,
    minWidth: 18,
    textAlign: 'center',
  },
  qtyValueCompact: {
    fontSize: 13,
    lineHeight: 16,
    minWidth: 16,
  },
});

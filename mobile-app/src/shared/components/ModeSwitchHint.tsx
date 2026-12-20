import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, radius, elevation } from '../../styles/theme';
import { useBazaarTabBarLayout, HINT_EXTRA_GAP_SELLER } from '../../navigation/components/useBazaarTabBarLayout';
import { useAppModeSessionStore } from '../../store/useAppModeSessionStore';
import { isTourRunning } from '../../features/onboarding';

type Props = {
  variant: 'buyer' | 'seller';
};

/** Reminder for the Profile long-press gesture — reappears on each mode switch. */
export const ModeSwitchHint = ({ variant }: Props) => {
  const { hintBottom } = useBazaarTabBarLayout();
  const bottomOffset = hintBottom + (variant === 'seller' ? HINT_EXTRA_GAP_SELLER : 0);
  const visible = useAppModeSessionStore((s) => s.modeSwitchHintVisible);
  const dismiss = useAppModeSessionStore((s) => s.dismissModeSwitchHint);

  const shouldShow = visible && !isTourRunning();
  if (!shouldShow) return null;

  const message =
    variant === 'buyer'
      ? 'Hold Profile to switch to seller mode'
      : 'Hold Profile to switch back to shopping';

  return (
    <View style={[styles.container, { bottom: bottomOffset }]} pointerEvents="box-none">
      <View style={[styles.pill, variant === 'seller' && styles.pillSeller]}>
        <Ionicons
          name="finger-print-outline"
          size={14}
          color={variant === 'seller' ? colors.onPrimary : colors.primary}
        />
        <Text style={[styles.text, variant === 'seller' && styles.textSeller]}>{message}</Text>
        <TouchableOpacity
          onPress={dismiss}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityRole="button"
          accessibilityLabel="Dismiss mode switch hint"
        >
          <Ionicons
            name="close"
            size={14}
            color={variant === 'seller' ? colors.onPrimaryMuted : colors.textVariant}
          />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    alignItems: 'center',
    zIndex: 50,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.cardBackground,
    borderRadius: radius.full,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    ...elevation.sm,
  },
  pillSeller: {
    backgroundColor: colors.primary,
    borderColor: colors.onPrimarySubtle,
  },
  text: {
    ...typography.bodySm,
    color: colors.text,
    flex: 1,
  },
  textSeller: {
    color: colors.onPrimary,
  },
});

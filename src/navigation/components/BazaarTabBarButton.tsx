import React from 'react';
import type { BottomTabBarButtonProps } from '@react-navigation/bottom-tabs';
import { PlatformPressable } from '@react-navigation/elements';
import * as Haptics from 'expo-haptics';
import { isTourRunning } from '../../features/onboarding';

export const BazaarTabBarButton = ({ onPress, ...rest }: BottomTabBarButtonProps) => (
  <PlatformPressable
    {...rest}
    pressOpacity={0.72}
    onPress={(event) => {
      if (!isTourRunning()) {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      onPress?.(event);
    }}
  />
);

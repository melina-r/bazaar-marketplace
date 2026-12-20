import React, { useEffect, useRef } from 'react';
import { Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../styles/theme';
import { tabBarStyles, TAB_BAR_ICON_SIZE } from './tabBarStyles';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

type Props = {
  outlineName: IconName;
  focused: boolean;
  variant: 'buyer' | 'seller';
};

const resolveIconName = (outlineName: IconName, focused: boolean): IconName => {
  if (!focused) return outlineName;
  return outlineName.replace(/-outline$/, '') as IconName;
};

export const BazaarTabIcon = ({ outlineName, focused, variant }: Props) => {
  const scale = useRef(new Animated.Value(focused ? 1 : 0.94)).current;

  useEffect(() => {
    Animated.spring(scale, {
      toValue: focused ? 1 : 0.94,
      friction: 10,
      tension: 120,
      overshootClamping: true,
      useNativeDriver: true,
    }).start();
  }, [focused, scale]);

  const iconColor =
    variant === 'seller'
      ? focused
        ? colors.primary
        : colors.onPrimaryMuted
      : focused
        ? colors.onPrimary
        : colors.textVariant;

  return (
    <Animated.View style={[tabBarStyles.iconWrapper, { transform: [{ scale }] }]}>
      <Ionicons name={resolveIconName(outlineName, focused)} size={TAB_BAR_ICON_SIZE} color={iconColor} />
    </Animated.View>
  );
};

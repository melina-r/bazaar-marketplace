import React, { useEffect, useRef } from 'react';
import { Animated, View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography } from '../../styles/theme';
import { isTourRunning } from '../../features/onboarding';
import { tabBarStyles } from './tabBarStyles';

type Props =
  | { variant: 'cart'; count: number }
  | { variant: 'publish' };

/** Always stay lifted so the float cycle never drops onto the tab label. */
const FLOAT_BASE = -2;
const FLOAT_PEAK = -5;
const FLOAT_HALF_CYCLE_MS = 1500;

export const BazaarCentralActionIcon = (props: Props) => {
  const floatY = useRef(new Animated.Value(FLOAT_BASE)).current;
  const badgeScale = useRef(new Animated.Value(1)).current;
  const prevCount = useRef(props.variant === 'cart' ? props.count : 0);

  useEffect(() => {
    if (isTourRunning()) {
      floatY.setValue(FLOAT_BASE);
      return;
    }

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatY, {
          toValue: FLOAT_PEAK,
          duration: FLOAT_HALF_CYCLE_MS,
          useNativeDriver: true,
        }),
        Animated.timing(floatY, {
          toValue: FLOAT_BASE,
          duration: FLOAT_HALF_CYCLE_MS,
          useNativeDriver: true,
        }),
      ]),
    );

    loop.start();
    return () => loop.stop();
  }, [floatY]);

  useEffect(() => {
    if (props.variant !== 'cart') return;
    if (props.count <= 0 || props.count === prevCount.current) {
      prevCount.current = props.count;
      return;
    }

    prevCount.current = props.count;
    badgeScale.setValue(0.5);
    Animated.spring(badgeScale, {
      toValue: 1,
      friction: 4,
      tension: 220,
      useNativeDriver: true,
    }).start();
  }, [badgeScale, props]);

  return (
    <Animated.View style={[tabBarStyles.centralActionFloatWrap, { transform: [{ translateY: floatY }] }]}>
      <View style={tabBarStyles.centralActionCircle}>
        {props.variant === 'cart' ? (
          <>
            <Ionicons name="cart" size={21} color={colors.onSecondary} />
            {props.count > 0 ? (
              <Animated.View style={[tabBarStyles.cartBadge, { transform: [{ scale: badgeScale }] }]}>
                <Text style={styles.cartBadgeText}>{props.count > 99 ? '99+' : props.count}</Text>
              </Animated.View>
            ) : null}
          </>
        ) : (
          <Ionicons name="add" size={24} color={colors.onSecondary} />
        )}
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  cartBadgeText: {
    ...typography.labelSm,
    lineHeight: 13,
    color: colors.onTertiary,
  },
});

import React, { useEffect, useRef } from 'react';
import { Animated, Easing, LayoutChangeEvent, StyleSheet, View } from 'react-native';
import { colors, radius } from '../../styles/theme';
import { TAB_SELECTION_PILL_SIZE, TAB_SELECTION_PILL_TOP } from './useBazaarTabBarLayout';

const CENTER_TAB_INDEX = 2;
const SLIDE_DURATION_MS = 280;

type Props = {
  activeIndex: number;
  variant: 'buyer' | 'seller';
  tabCount: number;
};

const getTabCenterX = (index: number, width: number, tabCount: number) => {
  const tabWidth = width / tabCount;
  return index * tabWidth + tabWidth / 2 - TAB_SELECTION_PILL_SIZE / 2;
};

export const BazaarTabSelectionIndicator = ({ activeIndex, variant, tabCount }: Props) => {
  const barWidth = useRef(0);
  const hasPositioned = useRef(false);
  const translateX = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(1)).current;

  const moveToIndex = (index: number, width: number, immediate = false) => {
    if (width === 0 || index === CENTER_TAB_INDEX) return;

    const targetX = getTabCenterX(index, width, tabCount);

    if (immediate || !hasPositioned.current) {
      translateX.setValue(targetX);
      opacity.setValue(1);
      hasPositioned.current = true;
      return;
    }

    Animated.parallel([
      Animated.timing(translateX, {
        toValue: targetX,
        duration: SLIDE_DURATION_MS,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 160,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start();
  };

  const onLayout = (event: LayoutChangeEvent) => {
    const width = event.nativeEvent.layout.width;
    barWidth.current = width;

    const index = activeIndex === CENTER_TAB_INDEX ? 0 : activeIndex;
    moveToIndex(index, width, !hasPositioned.current);
  };

  useEffect(() => {
    if (activeIndex === CENTER_TAB_INDEX) {
      Animated.timing(opacity, {
        toValue: 0,
        duration: 160,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }).start();
      return;
    }

    moveToIndex(activeIndex, barWidth.current, !hasPositioned.current);
  }, [activeIndex, tabCount]);

  const backgroundColor = variant === 'seller' ? colors.onPrimary : colors.primary;

  return (
    <View style={styles.track} onLayout={onLayout} pointerEvents="none">
      <Animated.View
        style={[
          styles.pill,
          {
            backgroundColor,
            opacity,
            transform: [{ translateX }],
          },
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  track: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: TAB_SELECTION_PILL_TOP,
    height: TAB_SELECTION_PILL_SIZE,
    zIndex: 1,
  },
  pill: {
    position: 'absolute',
    top: 0,
    width: TAB_SELECTION_PILL_SIZE,
    height: TAB_SELECTION_PILL_SIZE,
    borderRadius: radius.full,
  },
});

import React, { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { BottomTabBar, BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { CommonActions } from '@react-navigation/native';
import { useAppModeStore, type AppMode } from '../../store/useAppModeStore';
import { elevation } from '../../styles/theme';
import { BazaarTabSelectionIndicator } from './BazaarTabSelectionIndicator';

type Props = BottomTabBarProps & {
  appMode: AppMode;
  primaryRoute: string;
};

export const BazaarTabBar = ({
  appMode,
  primaryRoute,
  navigation,
  state,
  descriptors,
  ...props
}: Props) => {
  useEffect(() => {
    const store = useAppModeStore.getState();
    if (!store.pendingPrimaryTabFocus || store.mode !== appMode) return;

    let cancelled = false;

    const landOnPrimaryTab = () => {
      if (cancelled) return;

      const latest = useAppModeStore.getState();
      if (!latest.pendingPrimaryTabFocus || latest.mode !== appMode) return;

      latest.consumePendingPrimaryTabFocus();
      navigation.dispatch(
        CommonActions.reset({
          index: 0,
          routes: [{ name: primaryRoute }],
        }),
      );
    };

    const frame = requestAnimationFrame(landOnPrimaryTab);

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [navigation, primaryRoute, appMode]);

  const descriptorsWithIndicator = useMemo(() => {
    return Object.fromEntries(
      Object.entries(descriptors).map(([key, descriptor]) => {
        const originalBackground = descriptor.options.tabBarBackground;

        return [
          key,
          {
            ...descriptor,
            options: {
              ...descriptor.options,
              tabBarBackground: () => (
                <>
                  {originalBackground?.()}
                  <BazaarTabSelectionIndicator
                    activeIndex={state.index}
                    variant={appMode}
                    tabCount={state.routes.length}
                  />
                </>
              ),
            },
          },
        ];
      }),
    );
  }, [appMode, descriptors, state.index, state.routes.length]);

  return (
    <View style={styles.shell} pointerEvents="box-none">
      <BottomTabBar
        {...props}
        state={state}
        navigation={navigation}
        descriptors={descriptorsWithIndicator}
        style={styles.tabBarLayer}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  shell: {
    overflow: 'visible',
    zIndex: 100,
    ...elevation.sm,
  },
  tabBarLayer: {
    backgroundColor: 'transparent',
    borderTopWidth: 0,
    borderTopColor: 'transparent',
    overflow: 'visible',
    zIndex: 1,
    elevation: 0,
    shadowOpacity: 0,
    shadowRadius: 0,
    shadowOffset: { width: 0, height: 0 },
  },
});

import React, { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useCartStore } from '../features/cart/store/useCartStore';
import { useWishlistStore } from '../features/wishlist/store/useWishlistStore';
import { useAppModeStore } from '../store/useAppModeStore';
import { BuyerTabNavigator } from './BuyerTabNavigator';
import { SellerTabNavigator } from './SellerTabNavigator';
import { CartStackNavigator } from './CartStackNavigator';
import { AddProductScreen, PublicProfileScreen } from '../screens';
import { BrandSplash } from '../shared/components';
import { AppTourProvider, TourAutoStart, isTourRunning } from '../features/onboarding';
import { useAppModeSessionStore } from '../store/useAppModeSessionStore';
import { registerDeviceToken } from '../services/deviceService';
import { AppStackParamList } from './types';
import {
  MODE_SPLASH_HOLD_MS,
  MODE_SPLASH_IN_MS,
  MODE_SPLASH_OUT_MS,
} from './modeTransitionTiming';

const Root = createNativeStackNavigator<AppStackParamList>();

// Covers the screen with the brand splash while the other mode's tab tree mounts.
const ModeTabs = () => {
  const mode = useAppModeStore((s) => s.mode);
  const [displayedMode, setDisplayedMode] = useState(mode);
  const [tabMountKey, setTabMountKey] = useState(0);
  const [splashVisible, setSplashVisible] = useState(false);
  const splashOpacity = useRef(new Animated.Value(0)).current;
  const activeTransitionRef = useRef(0);
  const prevDisplayedModeRef = useRef(mode);

  // Re-show the Profile long-press hint whenever the visible mode changes.
  useEffect(() => {
    if (prevDisplayedModeRef.current === displayedMode) return;
    prevDisplayedModeRef.current = displayedMode;
    if (!isTourRunning()) {
      useAppModeSessionStore.getState().showModeSwitchHint();
    }
  }, [displayedMode]);

  useEffect(() => {
    if (mode === displayedMode) {
      setSplashVisible(false);
      splashOpacity.setValue(0);
      return;
    }

    const transitionId = ++activeTransitionRef.current;
    const targetMode = mode;
    const shouldLandOnPrimary = useAppModeStore.getState().pendingPrimaryTabFocus;
    const isStale = () => transitionId !== activeTransitionRef.current;

    setSplashVisible(true);
    splashOpacity.setValue(0);

    Animated.timing(splashOpacity, {
      toValue: 1,
      duration: MODE_SPLASH_IN_MS,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (!finished || isStale()) return;

      if (shouldLandOnPrimary) {
        setTabMountKey((key) => key + 1);
      }
      setDisplayedMode(targetMode);

      setTimeout(() => {
        if (isStale()) return;

        Animated.timing(splashOpacity, {
          toValue: 0,
          duration: MODE_SPLASH_OUT_MS,
          useNativeDriver: true,
        }).start(({ finished: outFinished }) => {
          if (!outFinished || isStale()) return;
          setSplashVisible(false);
          splashOpacity.setValue(0);
        });
      }, MODE_SPLASH_HOLD_MS);
    });

    return () => {
      activeTransitionRef.current += 1;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- displayedMode is updated inside this effect
  }, [mode, splashOpacity]);

  const navigatorId = `${displayedMode}-${tabMountKey}`;

  return (
    <View style={styles.modeContainer}>
      <TourAutoStart displayedMode={displayedMode} />
      {displayedMode === 'seller' ? (
        <SellerTabNavigator key={navigatorId} navigatorId={navigatorId} />
      ) : (
        <BuyerTabNavigator key={navigatorId} navigatorId={navigatorId} />
      )}
      {splashVisible && (
        <Animated.View
          style={[styles.splashOverlay, { opacity: splashOpacity }]}
          pointerEvents="auto"
          accessibilityViewIsModal
        >
          <BrandSplash />
        </Animated.View>
      )}
    </View>
  );
};

export const AppNavigator = () => {
  const fetchCart = useCartStore((s) => s.fetchCart);
  const syncWishlist = useWishlistStore((s) => s.syncWishlist);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  useEffect(() => {
    syncWishlist();
  }, [syncWishlist]);

  useEffect(() => {
    registerDeviceToken().catch(() => {});
  }, []);

  return (
    <AppTourProvider>
      <Root.Navigator screenOptions={{ headerShown: false }}>
        <Root.Screen name="Tabs" component={ModeTabs} />
        <Root.Screen name="CartFlow" component={CartStackNavigator} options={{ presentation: 'modal' }} />
        <Root.Screen name="AddProduct" component={AddProductScreen} options={{ presentation: 'modal' }} />
        <Root.Screen name="PublicProfile" component={PublicProfileScreen} options={{ presentation: 'modal' }} />
      </Root.Navigator>
    </AppTourProvider>
  );
};

const styles = StyleSheet.create({
  modeContainer: {
    flex: 1,
  },
  splashOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 999,
    elevation: 999,
  },
});

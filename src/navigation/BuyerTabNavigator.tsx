import React from 'react';
import { View, StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { HomeStackNavigator } from './HomeStackNavigator';
import { WishlistStackNavigator } from './WishlistStackNavigator';
import { OrdersStackNavigator } from './OrdersStackNavigator';
import { ProfileStackNavigator } from './ProfileStackNavigator';
import { AppStackParamList, BuyerTabParamList } from './types';
import { colors } from '../styles/theme';
import { useProductsStore } from '../store/useProductsStore';
import { useCartStore } from '../features/cart/store/useCartStore';
import { useAppModeStore } from '../store/useAppModeStore';
import { BazaarTabBar } from './components/BazaarTabBar';
import { BazaarTabBarButton } from './components/BazaarTabBarButton';
import { buyerTabBarBackground } from './components/TabBarBackground';
import { BazaarTabIcon } from './components/BazaarTabIcon';
import { BazaarCentralActionIcon } from './components/BazaarCentralActionIcon';
import { BazaarTabLabel } from './components/BazaarTabLabel';
import { tabBarStyles, sharedTabBarScreenOptions, centralTabIconStyle } from './components/tabBarStyles';
import { useBazaarTabBarLayout } from './components/useBazaarTabBarLayout';
import { TourAttachStep } from './components/TourAttachStep';
import {
  TOUR_STEP_HOME,
  TOUR_STEP_WISHLIST,
  TOUR_STEP_CART,
  TOUR_STEP_ORDERS,
  TOUR_STEP_BUYER_PROFILE,
  handleProfileLongPressDuringTour,
  isTourRunning,
} from '../features/onboarding';
import { ModeSwitchHint } from '../shared/components';

const Tab = createBottomTabNavigator<BuyerTabParamList>();

const CartPlaceholder = () => null;

type Props = {
  onBlockedTabPress?: (e: { preventDefault: () => void }) => void;
  navigatorId?: string;
};

export const BuyerTabNavigator = ({ onBlockedTabPress, navigatorId = 'buyer' }: Props) => {
  const blockedListeners = onBlockedTabPress
    ? { tabPress: onBlockedTabPress }
    : undefined;
  const fetchProducts = useProductsStore((s) => s.fetchProducts);
  const cartCount = useCartStore((s) => s.items.reduce((sum, item) => sum + item.quantity, 0));
  const { tabBarStyle } = useBazaarTabBarLayout();

  return (
    <View style={styles.root}>
      <ModeSwitchHint variant="buyer" />
      <Tab.Navigator
        id={navigatorId}
        initialRouteName="HomeTab"
        tabBar={(props) => <BazaarTabBar {...props} appMode="buyer" primaryRoute="HomeTab" />}
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.textVariant,
          tabBarStyle: tabBarStyle,
          tabBarBackground: buyerTabBarBackground,
          tabBarButton: (props) => <BazaarTabBarButton {...props} />,
          tabBarLabel: (props) => <BazaarTabLabel {...props} />,
          ...sharedTabBarScreenOptions,
        }}
      >
        <Tab.Screen
          name="HomeTab"
          component={HomeStackNavigator}
          listeners={{
            tabPress: () => {
              void fetchProducts();
            },
          }}
          options={{
            tabBarIcon: ({ focused }) => (
              <TourAttachStep index={TOUR_STEP_HOME}>
                <View style={tabBarStyles.iconSlot}>
                  <BazaarTabIcon outlineName="home-outline" focused={focused} variant="buyer" />
                </View>
              </TourAttachStep>
            ),
            tabBarLabel: 'Home',
          }}
        />
        <Tab.Screen
          name="WishlistTab"
          component={WishlistStackNavigator}
          listeners={blockedListeners}
          options={{
            tabBarIcon: ({ focused }) => (
              <TourAttachStep index={TOUR_STEP_WISHLIST}>
                <View style={tabBarStyles.iconSlot}>
                  <BazaarTabIcon outlineName="heart-outline" focused={focused} variant="buyer" />
                </View>
              </TourAttachStep>
            ),
            tabBarLabel: 'Wishlist',
          }}
        />
        <Tab.Screen
          name="CartTab"
          component={CartPlaceholder}
          options={{
            tabBarIcon: () => (
              <TourAttachStep index={TOUR_STEP_CART}>
                <View style={tabBarStyles.centralIconSlot}>
                  <BazaarCentralActionIcon variant="cart" count={cartCount} />
                </View>
              </TourAttachStep>
            ),
            tabBarLabel: 'Cart',
            tabBarIconStyle: centralTabIconStyle,
            tabBarAccessibilityLabel: 'Open shopping cart',
          }}
          listeners={({ navigation }) => ({
            tabPress: (e) => {
              e.preventDefault();
              if (onBlockedTabPress) {
                onBlockedTabPress(e);
                return;
              }
              if (isTourRunning()) return;
              navigation.getParent<NativeStackNavigationProp<AppStackParamList>>()?.navigate('CartFlow');
            },
          })}
        />
        <Tab.Screen
          name="OrdersTab"
          component={OrdersStackNavigator}
          listeners={blockedListeners}
          options={{
            tabBarIcon: ({ focused }) => (
              <TourAttachStep index={TOUR_STEP_ORDERS}>
                <View style={tabBarStyles.iconSlot}>
                  <BazaarTabIcon outlineName="receipt-outline" focused={focused} variant="buyer" />
                </View>
              </TourAttachStep>
            ),
            tabBarLabel: 'Orders',
          }}
        />
        <Tab.Screen
          name="ProfileTab"
          component={ProfileStackNavigator}
          listeners={{
            ...blockedListeners,
            ...(!onBlockedTabPress && {
              tabLongPress: () => {
                if (handleProfileLongPressDuringTour()) return;
                if (isTourRunning()) return;
                useAppModeStore.getState().toggleMode({ fromProfileTab: true });
              },
            }),
          }}
          options={{
            lazy: true,
            tabBarIcon: ({ focused }) => (
              <TourAttachStep index={TOUR_STEP_BUYER_PROFILE}>
                <View style={tabBarStyles.iconSlot}>
                  <BazaarTabIcon outlineName="person-outline" focused={focused} variant="buyer" />
                </View>
              </TourAttachStep>
            ),
            tabBarLabel: 'Profile',
          }}
        />
      </Tab.Navigator>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});

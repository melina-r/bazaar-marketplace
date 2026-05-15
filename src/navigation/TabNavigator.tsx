import React from 'react';
import { View, StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { HomeStackNavigator } from './HomeStackNavigator';
import { CartStackNavigator } from './CartStackNavigator';
import { WishlistStackNavigator } from './WishlistStackNavigator';
import { ProfileStackNavigator } from './ProfileStackNavigator';
import { AppTabParamList } from './types';
import { colors } from '../styles/theme';
import { useProductsStore } from '../store/useProductsStore';

const Tab = createBottomTabNavigator<AppTabParamList>();

type TabIconProps = {
  name: React.ComponentProps<typeof Ionicons>['name'];
  focused: boolean;
  size: number;
};

const TabIcon = ({ name, focused, size }: TabIconProps) => (
  <View style={[styles.iconWrapper, focused && styles.iconWrapperActive]}>
    <Ionicons name={name} size={size} color={focused ? colors.onPrimary : colors.textVariant} />
  </View>
);

type Props = {
  cartBadge?: number;
  onBlockedTabPress?: (e: { preventDefault: () => void }) => void;
};

export const TabNavigator = ({ cartBadge, onBlockedTabPress }: Props) => {
  const blockedListeners = onBlockedTabPress
    ? { tabPress: onBlockedTabPress }
    : undefined;
  const fetchProducts = useProductsStore((s) => s.fetchProducts);

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textVariant,
        tabBarStyle: { backgroundColor: colors.mainBackground, paddingTop: 6, height: 68 },
        tabBarIconStyle: { marginBottom: 4 },
        tabBarLabelStyle: { fontSize: 13 },
      }}
    >
      <Tab.Screen
        name="HomeStack"
        component={HomeStackNavigator}
        listeners={{
          tabPress: () => {
            void fetchProducts();
          },
        }}
        options={{
          tabBarIcon: ({ focused, size }) => <TabIcon name="home-outline" focused={focused} size={size} />,
          tabBarLabel: 'Home',
        }}
      />
      <Tab.Screen
        name="CartStack"
        component={CartStackNavigator}
        listeners={blockedListeners}
        options={{
          tabBarIcon: ({ focused, size }) => <TabIcon name="cart-outline" focused={focused} size={size} />,
          tabBarLabel: 'Cart',
          tabBarBadge: cartBadge,
          tabBarBadgeStyle: { backgroundColor: colors.tertiary },
        }}
      />
      <Tab.Screen
        name="WishlistStack"
        component={WishlistStackNavigator}
        listeners={blockedListeners}
        options={{
          tabBarIcon: ({ focused, size }) => <TabIcon name="heart-outline" focused={focused} size={size} />,
          tabBarLabel: 'Wishlist',
        }}
      />
      <Tab.Screen
        name="ProfileStack"
        component={ProfileStackNavigator}
        listeners={blockedListeners}
        options={{
          tabBarIcon: ({ focused, size }) => <TabIcon name="person-outline" focused={focused} size={size} />,
          tabBarLabel: 'Profile',
        }}
      />
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  iconWrapper: {
    width: 36,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapperActive: {
    backgroundColor: colors.primary,
    borderRadius: 13,
  },
});

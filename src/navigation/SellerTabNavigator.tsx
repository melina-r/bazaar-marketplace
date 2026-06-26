import React from 'react';
import { View, StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SellerDashboardScreen } from '../screens';
import { ListingsStackNavigator } from './ListingsStackNavigator';
import { SalesStackNavigator } from './SalesStackNavigator';
import { ProfileStackNavigator } from './ProfileStackNavigator';
import { AppStackParamList, SellerTabParamList } from './types';
import { colors } from '../styles/theme';
import { useAppModeStore } from '../store/useAppModeStore';
import { BazaarTabBar } from './components/BazaarTabBar';
import { BazaarTabBarButton } from './components/BazaarTabBarButton';
import { sellerTabBarBackground } from './components/TabBarBackground';
import { BazaarTabIcon } from './components/BazaarTabIcon';
import { BazaarCentralActionIcon } from './components/BazaarCentralActionIcon';
import { BazaarTabLabel } from './components/BazaarTabLabel';
import { tabBarStyles, sharedTabBarScreenOptions, centralTabIconStyle } from './components/tabBarStyles';
import { useBazaarTabBarLayout } from './components/useBazaarTabBarLayout';
import { TourAttachStep } from './components/TourAttachStep';
import {
  TOUR_STEP_SELLER_OVERVIEW,
  TOUR_STEP_LISTINGS,
  TOUR_STEP_PUBLISH,
  TOUR_STEP_SALES,
  isTourRunning,
} from '../features/onboarding';
import { ModeSwitchHint } from '../shared/components';

const Tab = createBottomTabNavigator<SellerTabParamList>();

const PublishPlaceholder = () => null;

export const SellerTabNavigator = ({ navigatorId = 'seller' }: { navigatorId?: string }) => {
  const { tabBarStyle } = useBazaarTabBarLayout();

  return (
    <View style={styles.root}>
      <ModeSwitchHint variant="seller" />
      <Tab.Navigator
        id={navigatorId}
        initialRouteName="DashboardTab"
        tabBar={(props) => <BazaarTabBar {...props} appMode="seller" primaryRoute="DashboardTab" />}
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.onPrimary,
          tabBarInactiveTintColor: colors.onPrimaryMuted,
          tabBarStyle: tabBarStyle,
          tabBarBackground: sellerTabBarBackground,
          tabBarButton: (props) => <BazaarTabBarButton {...props} />,
          tabBarLabel: (props) => <BazaarTabLabel {...props} />,
          ...sharedTabBarScreenOptions,
        }}
      >
        <Tab.Screen
          name="DashboardTab"
          component={SellerDashboardScreen}
          options={{
            tabBarIcon: ({ focused }) => (
              <TourAttachStep index={TOUR_STEP_SELLER_OVERVIEW}>
                <View style={tabBarStyles.iconSlot}>
                  <BazaarTabIcon outlineName="grid-outline" focused={focused} variant="seller" />
                </View>
              </TourAttachStep>
            ),
            tabBarLabel: 'Overview',
          }}
        />
        <Tab.Screen
          name="ListingsTab"
          component={ListingsStackNavigator}
          options={{
            tabBarIcon: ({ focused }) => (
              <TourAttachStep index={TOUR_STEP_LISTINGS}>
                <View style={tabBarStyles.iconSlot}>
                  <BazaarTabIcon outlineName="pricetags-outline" focused={focused} variant="seller" />
                </View>
              </TourAttachStep>
            ),
            tabBarLabel: 'Listings',
          }}
        />
        <Tab.Screen
          name="PublishTab"
          component={PublishPlaceholder}
          options={{
            tabBarIcon: () => (
              <TourAttachStep index={TOUR_STEP_PUBLISH}>
                <View style={tabBarStyles.centralIconSlot}>
                  <BazaarCentralActionIcon variant="publish" />
                </View>
              </TourAttachStep>
            ),
            tabBarLabel: 'Publish',
            tabBarIconStyle: centralTabIconStyle,
          }}
          listeners={({ navigation }) => ({
            tabPress: (e) => {
              e.preventDefault();
              if (isTourRunning()) return;
              navigation.getParent<NativeStackNavigationProp<AppStackParamList>>()?.navigate('AddProduct');
            },
          })}
        />
        <Tab.Screen
          name="SalesTab"
          component={SalesStackNavigator}
          options={{
            tabBarIcon: ({ focused }) => (
              <TourAttachStep index={TOUR_STEP_SALES}>
                <View style={tabBarStyles.iconSlot}>
                  <BazaarTabIcon outlineName="cash-outline" focused={focused} variant="seller" />
                </View>
              </TourAttachStep>
            ),
            tabBarLabel: 'Sales',
          }}
        />
        <Tab.Screen
          name="AccountTab"
          component={ProfileStackNavigator}
          listeners={{
            tabLongPress: () => {
              if (isTourRunning()) return;
              useAppModeStore.getState().toggleMode({ fromProfileTab: true });
            },
          }}
          options={{
            lazy: true,
            tabBarIcon: ({ focused }) => (
              <View style={tabBarStyles.iconSlot}>
                <BazaarTabIcon outlineName="person-outline" focused={focused} variant="seller" />
              </View>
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

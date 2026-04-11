import React from 'react';
import { View, StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { HomeScreen, ProfileScreen } from '../screens';
import { AppTabParamList } from './types';
import { colors } from '../styles/theme';

const Tab = createBottomTabNavigator<AppTabParamList>();

type TabIconProps = {
  name: React.ComponentProps<typeof Ionicons>['name'];
  focused: boolean;
  size: number;
};

const TabIcon = ({ name, focused, size }: TabIconProps) => (
  <View style={[styles.iconWrapper, focused && styles.iconWrapperActive]}>
    <Ionicons
      name={name}
      size={size}
      color={focused ? colors.onPrimary : colors.textVariant}
    />
  </View>
);

export const AppNavigator = () => (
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
      name="Home"
      component={HomeScreen}
      options={{
        tabBarIcon: ({ focused, size }) => (
          <TabIcon name="home-outline" focused={focused} size={size} />
        ),
      }}
    />
    <Tab.Screen
      name="Profile"
      component={ProfileScreen}
      options={{
        tabBarIcon: ({ focused, size }) => (
          <TabIcon name="person-outline" focused={focused} size={size} />
        ),
      }}
    />
  </Tab.Navigator>
);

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

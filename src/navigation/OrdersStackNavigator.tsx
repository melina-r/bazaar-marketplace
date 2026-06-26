import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { PurchaseHistoryScreen, BuyerOrderDetailScreen } from '../screens';
import { OrdersStackParamList } from './types';

const Stack = createNativeStackNavigator<OrdersStackParamList>();

export const OrdersStackNavigator = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="PurchaseHistory" component={PurchaseHistoryScreen} />
    <Stack.Screen name="BuyerOrderDetail" component={BuyerOrderDetailScreen} />
  </Stack.Navigator>
);

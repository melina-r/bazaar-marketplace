import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SellerSalesHistoryScreen, SellerOrderDetailScreen } from '../screens';
import { SalesStackParamList } from './types';

const Stack = createNativeStackNavigator<SalesStackParamList>();

export const SalesStackNavigator = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="SellerSalesHistory" component={SellerSalesHistoryScreen} />
    <Stack.Screen name="SellerOrderDetail" component={SellerOrderDetailScreen} />
  </Stack.Navigator>
);

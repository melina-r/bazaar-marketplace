import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SellerListingsScreen, SellerListingDetailScreen, EditProductScreen } from '../screens';
import { ListingsStackParamList } from './types';

const Stack = createNativeStackNavigator<ListingsStackParamList>();

export const ListingsStackNavigator = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="SellerListings" component={SellerListingsScreen} />
    <Stack.Screen name="SellerListingDetail" component={SellerListingDetailScreen} />
    <Stack.Screen name="EditProduct" component={EditProductScreen} />
  </Stack.Navigator>
);

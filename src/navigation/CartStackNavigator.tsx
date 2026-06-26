import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import {
  CartScreen,
  CheckoutFailureScreen,
  CheckoutScreen,
  CheckoutSuccessScreen,
  ProductDetailScreen,
  PublicProfileScreen,
  ReviewsScreen,
  SellerReviewsScreen,
  SellerProductsScreen,
} from '../screens';
import { CartStackParamList } from './types';

const Stack = createNativeStackNavigator<CartStackParamList>();

export const CartStackNavigator = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="Cart" component={CartScreen} />
    <Stack.Screen name="Checkout" component={CheckoutScreen} />
    <Stack.Screen name="CheckoutSuccess" component={CheckoutSuccessScreen} />
    <Stack.Screen name="CheckoutFailure" component={CheckoutFailureScreen} />
    <Stack.Screen name="ProductDetail" component={ProductDetailScreen} />
    <Stack.Screen name="Reviews" component={ReviewsScreen} />
    <Stack.Screen name="SellerReviews" component={SellerReviewsScreen} />
    <Stack.Screen name="PublicProfile" component={PublicProfileScreen} />
    <Stack.Screen name="SellerProducts" component={SellerProductsScreen} />
  </Stack.Navigator>
);

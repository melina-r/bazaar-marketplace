import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import {
  ProductDetailScreen,
  PublicProfileScreen,
  ReviewsScreen,
  SellerReviewsScreen,
  SellerProductsScreen,
  WishlistScreen,
} from '../screens';
import { WishlistStackParamList } from './types';

const Stack = createNativeStackNavigator<WishlistStackParamList>();

export const WishlistStackNavigator = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="Wishlist" component={WishlistScreen} />
    <Stack.Screen name="ProductDetail" component={ProductDetailScreen} />
    <Stack.Screen name="Reviews" component={ReviewsScreen} />
    <Stack.Screen name="SellerReviews" component={SellerReviewsScreen} />
    <Stack.Screen name="PublicProfile" component={PublicProfileScreen} />
    <Stack.Screen name="SellerProducts" component={SellerProductsScreen} />
  </Stack.Navigator>
);

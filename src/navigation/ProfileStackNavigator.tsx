import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ProfileScreen, SettingsScreen, EditProfileScreen, EditAccountScreen, SellerDashboardScreen, SellerListingsScreen, SellerListingDetailScreen, EditProductScreen, AddProductScreen, ProductDetailScreen, PublicProfileScreen, ReviewsScreen, PinAccessVerificationScreen, ConfigurePinScreen,
} from '../screens';
import { ProfileStackParamList } from './types';

const Stack = createNativeStackNavigator<ProfileStackParamList>();

export const ProfileStackNavigator = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="Profile" component={ProfileScreen} />
    <Stack.Screen name="Settings" component={SettingsScreen} />
    <Stack.Screen name="EditProfile" component={EditProfileScreen} />
    <Stack.Screen name="EditAccount" component={EditAccountScreen} />
    <Stack.Screen name="SellerDashboard" component={SellerDashboardScreen} />
    <Stack.Screen name="SellerListings" component={SellerListingsScreen} />
    <Stack.Screen name="SellerListingDetail" component={SellerListingDetailScreen} />
    <Stack.Screen name="EditProduct" component={EditProductScreen} />
    <Stack.Screen name="AddProduct" component={AddProductScreen} />
    <Stack.Screen name="ProductDetail" component={ProductDetailScreen} />
    <Stack.Screen name="Reviews" component={ReviewsScreen} />
    <Stack.Screen name="PublicProfile" component={PublicProfileScreen} />
    <Stack.Screen name="PinAccessVerification" component={PinAccessVerificationScreen} />
    <Stack.Screen name="ConfigurePin" component={ConfigurePinScreen} />
  </Stack.Navigator>
);

import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import {
  ProfileScreen,
  EditProfileScreen,
  EditAccountScreen,
  ChangeEmailScreen,
  ChangePasswordScreen,
  PinAccessVerificationScreen,
  ConfigurePinScreen,
} from '../screens';
import { ProfileStackParamList } from './types';

const Stack = createNativeStackNavigator<ProfileStackParamList>();

export const ProfileStackNavigator = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="Profile" component={ProfileScreen} />
    <Stack.Screen name="EditProfile" component={EditProfileScreen} />
    <Stack.Screen name="EditAccount" component={EditAccountScreen} />
    <Stack.Screen name="ChangeEmail" component={ChangeEmailScreen} />
    <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
    <Stack.Screen name="PinAccessVerification" component={PinAccessVerificationScreen} />
    <Stack.Screen name="ConfigurePin" component={ConfigurePinScreen} />
  </Stack.Navigator>
);

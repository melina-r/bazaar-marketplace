import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors } from '../../styles/theme';

export const TabBarBackground = ({ color }: { color: string }) => (
  <View
    style={[
      StyleSheet.absoluteFillObject,
      {
        backgroundColor: color,
      },
    ]}
  />
);

export const buyerTabBarBackground = () => <TabBarBackground color={colors.mainBackground} />;
export const sellerTabBarBackground = () => <TabBarBackground color={colors.primary} />;

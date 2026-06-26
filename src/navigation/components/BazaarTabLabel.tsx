import React from 'react';
import { Text, StyleSheet } from 'react-native';
import { typography } from '../../styles/theme';

type Props = {
  focused: boolean;
  color: string;
  children: string;
};

export const BazaarTabLabel = ({ focused, color, children }: Props) => (
  <Text style={[styles.label, focused && styles.labelFocused, { color }]} numberOfLines={1}>
    {children}
  </Text>
);

const styles = StyleSheet.create({
  label: {
    ...typography.labelSm,
    fontSize: 10,
    lineHeight: 12,
    textTransform: 'none',
    letterSpacing: 0,
    textAlign: 'center',
  },
  labelFocused: {
    fontFamily: 'PublicSans-Medium',
  },
});

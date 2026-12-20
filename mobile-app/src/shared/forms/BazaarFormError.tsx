import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, typography, spacing, components } from '../../styles/theme';

type Props = {
  message: string;
};

/** Form-level error banner (e.g. auth failures from the server). */
export const BazaarFormError = ({ message }: Props) => (
  <View style={styles.banner} accessibilityRole="alert" accessibilityLiveRegion="polite">
    <Text style={styles.text}>{message}</Text>
  </View>
);

const styles = StyleSheet.create({
  banner: {
    ...components.error.banner,
    marginBottom: spacing.md,
  },
  text: {
    ...components.error.text,
    textAlign: 'left' as const,
  },
});

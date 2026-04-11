import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { colors, typography, radius, spacing } from '../../styles/theme';

const GOOGLE_COLORS = ['#4285F4', '#EA4335', '#FBBC05', '#34A853'];

type Props = {
  label?: string;
  onPress?: () => void;
};

export const GoogleButton = ({ label = 'Log in with Google', onPress }: Props) => (
  <TouchableOpacity style={styles.wrapper} onPress={onPress} activeOpacity={0.85}>
    <View style={styles.colorBar}>
      {GOOGLE_COLORS.map((color) => (
        <View key={color} style={[styles.colorSegment, { backgroundColor: color }]} />
      ))}
    </View>

    <View style={styles.content}>
      <Text style={styles.label}>{label}</Text>
    </View>

  </TouchableOpacity>
);

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: colors.cardBackground,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    overflow: 'hidden',
  },
  colorBar: {
    flexDirection: 'row',
    height: 3,
  },
  colorSegment: {
    flex: 1,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    gap: spacing.sm,
  },
  label: {
    ...typography.ButtonMd,
    color: colors.text,
  },
});

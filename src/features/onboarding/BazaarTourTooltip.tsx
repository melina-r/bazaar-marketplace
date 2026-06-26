import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import type { RenderProps } from 'react-native-spotlight-tour';
import { colors, typography, spacing, radius, elevation } from '../../styles/theme';
import { skipTour } from './tourController';

type Props = RenderProps & {
  title: string;
  message: string;
  hideNext?: boolean;
  hideBack?: boolean;
  nextLabel?: string;
  onNext?: () => void;
};

export const BazaarTourTooltip = ({
  title,
  message,
  hideNext,
  hideBack,
  nextLabel = 'Next',
  next,
  previous,
  isFirst,
  onNext,
}: Props) => (
  <View style={styles.card}>
    <Text style={styles.title}>{title}</Text>
    <Text style={styles.message}>{message}</Text>
    <View style={styles.actions}>
      {!hideBack && !isFirst && (
        <TouchableOpacity onPress={previous} activeOpacity={0.7} style={styles.secondaryButton}>
          <Text style={styles.secondaryText}>Back</Text>
        </TouchableOpacity>
      )}
      <TouchableOpacity onPress={skipTour} activeOpacity={0.7} style={styles.secondaryButton}>
        <Text style={styles.secondaryText}>Skip</Text>
      </TouchableOpacity>
      {!hideNext && (
        <TouchableOpacity
          onPress={onNext ?? next}
          activeOpacity={0.85}
          style={styles.primaryButton}
        >
          <Text style={styles.primaryText}>{nextLabel}</Text>
        </TouchableOpacity>
      )}
    </View>
  </View>
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.cardBackground,
    borderRadius: radius.lg,
    padding: spacing.lg,
    maxWidth: 300,
    ...elevation.md,
  },
  title: {
    ...typography.titleLg,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  message: {
    ...typography.bodyMd,
    color: colors.textVariant,
    marginBottom: spacing.lg,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  primaryButton: {
    backgroundColor: colors.secondary,
    borderRadius: radius.full,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  primaryText: {
    ...typography.titleSm,
    color: colors.onSecondary,
  },
  secondaryButton: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  secondaryText: {
    ...typography.titleSm,
    color: colors.textVariant,
  },
});

import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, radius, elevation, components } from '../../../styles/theme';

type Props = {
  onExplorePress: () => void;
};

export const WishlistEmptyState = ({ onExplorePress }: Props) => {
  return (
    <View style={styles.container}>
      <View style={styles.iconWrapper}>
        <Ionicons name="heart-outline" size={56} color={colors.primary} />
      </View>
      <Text style={styles.title}>Your wishlist is empty</Text>
      <Text style={styles.subtitle}>Explore the catalog and save the products you like most.</Text>
      <TouchableOpacity style={components.button.primaryYellow} onPress={onExplorePress} activeOpacity={0.85}>
        <Text style={components.button.primaryText}>Explore catalog</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    gap: spacing.md,
  },
  iconWrapper: {
    width: 88,
    height: 88,
    borderRadius: radius.full,
    backgroundColor: colors.cardBackground,
    alignItems: 'center',
    justifyContent: 'center',
    ...elevation.sm,
  },
  title: {
    ...typography.headlineSm,
    color: colors.text,
    textAlign: 'center',
  },
  subtitle: {
    ...typography.bodyMd,
    color: colors.textVariant,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: spacing.sm,
  },
});

import React from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, radius, elevation } from '../../styles/theme';
import { useGuestStore } from '../../store/useGuestStore';

export const GuestAuthPromptModal: React.FC = () => {
  const authRequired = useGuestStore((s) => s.authRequired);
  const clearAuthRequired = useGuestStore((s) => s.clearAuthRequired);
  const exitGuest = useGuestStore((s) => s.exitGuest);

  return (
    <Modal visible={authRequired} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.backdrop}>
        <View style={styles.container}>
          <View style={styles.iconContainer}>
            <Ionicons name="lock-closed-outline" size={60} color={colors.primary} />
          </View>
          <Text style={styles.title}>Sign in to continue</Text>
          <Text style={styles.message}>
            You need an account to access this feature.
          </Text>
          <TouchableOpacity style={styles.signUpButton} onPress={exitGuest} activeOpacity={0.85}>
            <Text style={styles.signUpText}>Sign in</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={clearAuthRequired} activeOpacity={0.7}>
            <Text style={styles.cancelText}>Continue browsing</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    backgroundColor: colors.cardBackground,
    borderRadius: radius.lg,
    padding: spacing.xl,
    alignItems: 'center',
    marginHorizontal: spacing.xl,
    gap: spacing.md,
    ...elevation.md,
  },
  iconContainer: {
    marginBottom: spacing.sm,
  },
  title: {
    ...typography.titleLg,
    color: colors.text,
    textAlign: 'center',
  },
  message: {
    ...typography.bodyMd,
    color: colors.textVariant,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  signUpButton: {
    backgroundColor: colors.secondary,
    borderRadius: radius.xl,
    paddingVertical: spacing.md,
    alignSelf: 'stretch',
    alignItems: 'center',
  },
  signUpText: {
    ...typography.labelMd,
    color: colors.onSecondary,
  },
  cancelText: {
    ...typography.bodyMd,
    color: colors.textVariant,
    marginTop: spacing.xs,
  },
});

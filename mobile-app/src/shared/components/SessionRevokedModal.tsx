import React, { useEffect } from 'react';
import { Modal, View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, radius, elevation } from '../../styles/theme';

interface Props {
  visible: boolean;
  onDismiss: () => void;
}

export const SessionRevokedModal: React.FC<Props> = ({ visible, onDismiss }) => {
  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(onDismiss, 3000);
    return () => clearTimeout(timer);
  }, [visible]);

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.backdrop}>
        <View style={styles.container}>
          <View style={styles.iconContainer}>
            <Ionicons name="time-outline" size={60} color={colors.primary} />
          </View>
          <Text style={styles.title}>Session revoked</Text>
          <Text style={styles.message}>
            Your session has been revoked. You'll be redirected.
          </Text>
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

});

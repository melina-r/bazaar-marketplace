import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TouchableWithoutFeedback,
} from 'react-native';
import { colors, typography, spacing, radius, elevation, components } from '../../../styles/theme';
import { PinCodeInput } from './PinCodeInput';

type Props = {
  visible: boolean;
  pin: string;
  pinError: string;
  submitting: boolean;
  onPinChange: (value: string) => void;
  onClose: () => void;
  onSubmit: () => void;
};

export const PinLoginModal = ({
  visible,
  pin,
  pinError,
  submitting,
  onPinChange,
  onClose,
  onSubmit,
}: Props) => {
  const isReady = pin.length === 6;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.backdrop} />
      </TouchableWithoutFeedback>

      <View style={styles.sheet}>
        <View style={styles.handle} />

        <Text style={styles.title}>Login with PIN</Text>
        <Text style={styles.subtitle}>Enter your 6-digit PIN to continue.</Text>

        <PinCodeInput
          value={pin}
          onChange={onPinChange}
          label="SECURITY PIN"
          helperText="Use the same PIN configured in account settings."
          errorText={pinError}
          autoFocus
        />

        <TouchableOpacity
          style={[components.button.primaryYellow, styles.confirmButton, !isReady && styles.disabledButton]}
          onPress={onSubmit}
          activeOpacity={0.85}
          disabled={!isReady || submitting}
        >
          <Text style={components.button.primaryText}>{submitting ? 'VERIFYING...' : 'CONTINUE'}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.cancelButton} onPress={onClose} activeOpacity={0.7}>
          <Text style={styles.cancelButtonText}>Cancel</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
  },
  sheet: {
    backgroundColor: colors.cardBackground,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxl,
    paddingHorizontal: spacing.xl,
    maxHeight: '70%',
    ...elevation.md,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: radius.full,
    backgroundColor: colors.outlineVariant,
    alignSelf: 'center',
    marginBottom: spacing.lg,
  },
  title: {
    ...typography.headlineSm,
    color: colors.primary,
    marginBottom: spacing.xs,
  },
  subtitle: {
    ...typography.bodyMd,
    color: colors.textVariant,
    marginBottom: spacing.lg,
  },
  confirmButton: {
    marginTop: spacing.lg,
  },
  disabledButton: {
    opacity: 0.6,
  },
  cancelButton: {
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  cancelButtonText: {
    ...typography.bodyLg,
    color: colors.textVariant,
  },
});

import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { ProfileStackParamList } from '../../navigation/types';
import { colors, typography, spacing, radius, elevation, components } from '../../styles/theme';
import { PinCodeInput } from '../../features/auth/components';
import { SuccessModal } from '../../shared/components';
import { useAuthStore } from '../../store/useAuthStore';

type Props = {
  navigation: StackNavigationProp<ProfileStackParamList, 'ConfigurePin'>;
  route: RouteProp<ProfileStackParamList, 'ConfigurePin'>;
};

export const ConfigurePinScreen = ({ navigation, route }: Props) => {
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [step, setStep] = useState<'menu' | 'create' | 'confirm' | 'remove'>('menu');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState<{ title: string; message: string } | null>(null);

  const savePin = useAuthStore((state) => state.savePin);
  const removePin = useAuthStore((state) => state.removePin);
  const user = useAuthStore((state) => state.user);
  const { password } = route.params;

  const currentValue = step === 'create' ? pin : confirmPin;
  const isReady = currentValue.length === 6;

  const handleStartSetup = () => {
    setPin('');
    setConfirmPin('');
    setError('');
    setStep('create');
  };

  const handleContinue = async () => {
    if (!isReady) return;

    if (step === 'create') {
      setError('');
      setStep('confirm');
      return;
    }

    if (pin !== confirmPin) {
      setError('PIN does not match. Please try again.');
      setConfirmPin('');
      return;
    }

    setSaving(true);
    setError('');

    try {
      if (!user?.email) throw new Error('User email not available.');
      await savePin(pin, user.email, password);
      setSuccessMessage({
        title: 'PIN configured',
        message: 'Your security PIN has been set up successfully.',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save PIN.');
    } finally {
      setSaving(false);
    }
  };

  const handleRemovePinConfirm = async () => {
    setSaving(true);
    setError('');

    try {
      await removePin();
      setSuccessMessage({
        title: 'PIN removed',
        message: 'Your security PIN has been removed from this account.',
      });
      console.log('alert: PIN removed successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove PIN.');
      setStep('menu');
    } finally {
      setSaving(false);
    }
  };

  const handleStartRemove = () => {
    setStep('remove');
  };

  const handleSuccessClose = () => {
    console.log('Success modal dismissed');
    setSuccessMessage(null);
    navigation.navigate('EditAccount');
  };

  // MENU STEP
  if (step === 'menu') {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton} activeOpacity={0.7}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>PIN Management</Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.card}>
            <View style={styles.optionRow}>
              <Ionicons name="key" size={20} color={colors.primary} />
              <Text style={styles.optionTitle}>Set Up PIN</Text>
            </View>
            <Text style={styles.optionSubtitle}>
              Create a 6-digit PIN for quick and secure login.
            </Text>
            <TouchableOpacity
              style={[components.button.primaryYellow, styles.optionButton]}
              onPress={handleStartSetup}
              activeOpacity={0.85}
            >
              <Text style={components.button.primaryText}>SET UP</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.card}>
            <View style={styles.optionRow}>
              <Ionicons name="trash-outline" size={20} color={colors.tertiary} />
              <Text style={[styles.optionTitle, { color: colors.tertiary }]}>Remove PIN</Text>
            </View>
            <Text style={styles.optionSubtitle}>
              Delete your security PIN from this device.
            </Text>
            <TouchableOpacity
              style={styles.removeOptionButton}
              onPress={handleStartRemove}
              activeOpacity={0.85}
            >
              <Text style={styles.removeOptionButtonText}>REMOVE</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // REMOVE CONFIRMATION STEP
  if (step === 'remove') {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => setStep('menu')} style={styles.backButton} activeOpacity={0.7}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Remove PIN</Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.card}>
            <View style={styles.confirmationIcon}>
              <Ionicons name="warning-outline" size={60} color={colors.tertiary} />
            </View>
            <Text style={styles.cardTitle}>Remove PIN?</Text>
            <Text style={styles.cardSubtitle}>
              This action will delete your security PIN. You'll need to use your email and password to log in.
            </Text>

            {error ? (
              <View style={components.error.banner}>
                <Text style={components.error.text}>{error}</Text>
              </View>
            ) : null}

            <TouchableOpacity
              style={styles.removeButton}
              onPress={handleRemovePinConfirm}
              activeOpacity={0.85}
              disabled={saving}
            >
              <Text style={styles.removeButtonText}>{saving ? 'REMOVING...' : 'REMOVE PIN'}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => setStep('menu')}
              activeOpacity={0.7}
              disabled={saving}
            >
              <Text style={styles.cancelButtonText}>CANCEL</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>

        <SuccessModal
          visible={successMessage !== null}
          title={successMessage?.title || ''}
          message={successMessage?.message || ''}
          actionLabel="Done"
          onDismiss={handleSuccessClose}
        />
      </SafeAreaView>
    );
  }

  // CREATE/CONFIRM STEP
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => setStep('menu')} style={styles.backButton} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{step === 'create' ? 'Create PIN' : 'Confirm PIN'}</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{step === 'create' ? 'Create your PIN' : 'Confirm your PIN'}</Text>
          <Text style={styles.cardSubtitle}>
            {step === 'create'
              ? 'This PIN will be used for quick login.'
              : 'Confirm your PIN to finish setup.'}
          </Text>

          <PinCodeInput
            value={currentValue}
            onChange={step === 'create' ? setPin : setConfirmPin}
            label={step === 'create' ? 'NEW PIN' : 'CONFIRM PIN'}
            helperText={step === 'create' ? 'Create a 6-digit PIN you can remember.' : 'Type the same PIN again to confirm.'}
            errorText={error}
            autoFocus
          />

          <TouchableOpacity
            style={[components.button.primaryYellow, styles.primaryButton]}
            onPress={handleContinue}
            activeOpacity={0.85}
            disabled={!isReady || saving}
          >
            <Text style={components.button.primaryText}>
              {saving ? 'SAVING...' : step === 'create' ? 'CONTINUE' : 'SAVE PIN'}
            </Text>
          </TouchableOpacity>

          {step === 'confirm' ? (
            <TouchableOpacity
              style={styles.secondaryAction}
              onPress={() => {
                setStep('create');
                setConfirmPin('');
                setError('');
              }}
              activeOpacity={0.7}
            >
              <Text style={styles.secondaryActionText}>Edit PIN</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </ScrollView>

      <SuccessModal
        visible={successMessage !== null}
        title={successMessage?.title || ''}
        message={successMessage?.message || ''}
        actionLabel="Done"
        onDismiss={handleSuccessClose}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.mainBackground,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
  },
  backButton: {
    padding: spacing.xs,
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    ...typography.headlineSm,
    color: colors.primary,
  },
  headerSpacer: {
    width: 32,
  },
  scroll: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxxl,
    gap: spacing.md,
  },
  card: {
    backgroundColor: colors.cardBackground,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    padding: spacing.xl,
    ...elevation.none,
  },
  cardTitle: {
    ...typography.titleLg,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  cardSubtitle: {
    ...typography.bodyMd,
    color: colors.textVariant,
    marginBottom: spacing.xl,
  },
  primaryButton: {
    marginTop: spacing.lg,
  },
  secondaryAction: {
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  secondaryActionText: {
    ...typography.bodyLg,
    color: colors.primary,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  optionTitle: {
    ...typography.titleMd,
    color: colors.text,
  },
  optionSubtitle: {
    ...typography.bodyMd,
    color: colors.textVariant,
    marginBottom: spacing.lg,
  },
  optionButton: {
    marginTop: spacing.lg,
  },
  removeOptionButton: {
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.tertiary,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  removeOptionButtonText: {
    ...typography.labelMd,
    color: colors.tertiary,
  },
  confirmationIcon: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  removeButton: {
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.tertiary,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  removeButtonText: {
    ...typography.labelMd,
    color: colors.tertiary,
  },
  cancelButton: {
    marginTop: spacing.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  cancelButtonText: {
    ...typography.labelMd,
    color: colors.primary,
  },
});

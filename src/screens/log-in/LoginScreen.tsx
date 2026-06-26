import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackNavigationProp } from '@react-navigation/stack';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AuthStackParamList } from '../../navigation/types';
import { colors, typography, spacing, radius, components } from '../../styles/theme';
import { BazaarTextField, BazaarFormError } from '../../shared/components';
import { loginSchema, type LoginFormValues } from '../../shared/forms';
import { PinLoginModal } from '../../features/auth/components';
import { useAuthStore } from '../../store/useAuthStore';
import { getFirebaseErrorMessage } from '../../services/firebase';

type Props = {
  navigation: StackNavigationProp<AuthStackParamList, 'Login'>;
};

export const LoginScreen = ({ navigation }: Props) => {
  const [loginError, setLoginError] = useState('');
  const [pinModalVisible, setPinModalVisible] = useState(false);
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [isPinSubmitting, setIsPinSubmitting] = useState(false);

  const login = useAuthStore((state) => state.login);
  const loginWithPin = useAuthStore((state) => state.loginWithPin);

  const {
    control,
    handleSubmit,
    watch,
    formState: { isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
      keepSignedIn: false,
    },
    mode: 'onBlur',
  });

  const emailValue = watch('email');

  const onSubmit = async ({ email, password, keepSignedIn }: LoginFormValues) => {
    setLoginError('');
    try {
      await login(email.trim(), password, keepSignedIn);
    } catch (error: unknown) {
      const localizedError = getFirebaseErrorMessage(error, 'An error occurred during login. Please try again later.');
      setLoginError(localizedError);
      console.error('Login error:', error);
    }
  };

  const handleForgotPassword = () => {
    navigation.navigate('ForgotPassword', { email: emailValue.trim() || undefined });
  };

  const handleOpenPinModal = () => {
    setPin('');
    setPinError('');
    setPinModalVisible(true);
  };

  const handleClosePinModal = () => {
    setPinModalVisible(false);
    setPin('');
    setPinError('');
  };

  const handlePinSubmit = async () => {
    if (pin.length !== 6) {
      setPinError('Enter a valid 6-digit PIN.');
      return;
    }

    setIsPinSubmitting(true);
    setPinError('');

    try {
      await loginWithPin(pin);
      handleClosePinModal();
    } catch (error: unknown) {
      const localizedError = getFirebaseErrorMessage(error, 'Could not validate PIN.');
      setPinError(localizedError);
    } finally {
      setIsPinSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.headline}>Welcome back</Text>

        <Controller
          control={control}
          name="email"
          render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
            <BazaarTextField
              label="Email Address"
              placeholder="your@email.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={error?.message}
              containerStyle={styles.field}
            />
          )}
        />

        <Controller
          control={control}
          name="password"
          render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
            <BazaarTextField
              label="Password"
              labelRight={
                <TouchableOpacity onPress={handleForgotPassword}>
                  <Text style={styles.forgot}>Forgot?</Text>
                </TouchableOpacity>
              }
              secureToggle
              autoCapitalize="none"
              autoComplete="password"
              textContentType="password"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={error?.message}
              containerStyle={styles.field}
            />
          )}
        />

        <Controller
          control={control}
          name="keepSignedIn"
          render={({ field: { onChange, value } }) => (
            <TouchableOpacity
              style={styles.checkboxRow}
              onPress={() => onChange(!value)}
              activeOpacity={0.7}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: value }}
            >
              <View style={[styles.checkbox, value && styles.checkboxChecked]} />
              <Text style={styles.checkboxLabel}>Keep signed in</Text>
            </TouchableOpacity>
          )}
        />

        {loginError ? <BazaarFormError message={loginError} /> : null}

        <TouchableOpacity
          style={[components.button.primaryYellow, styles.signInButton, isSubmitting && styles.buttonDisabled]}
          onPress={handleSubmit(onSubmit)}
          activeOpacity={0.85}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator color={colors.onSecondary} />
          ) : (
            <Text style={components.button.primaryText}>Sign in</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity style={styles.pinButton} onPress={handleOpenPinModal} activeOpacity={0.85}>
          <Text style={styles.pinButtonText}>Login with PIN</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.navigate('Register')} style={styles.registerRow}>
          <Text style={styles.registerText}>
            New to our community?{' '}
            <Text style={styles.registerLink}>Create an Account</Text>
          </Text>
        </TouchableOpacity>
      </ScrollView>

      <PinLoginModal
        visible={pinModalVisible}
        pin={pin}
        pinError={pinError}
        submitting={isPinSubmitting}
        onPinChange={setPin}
        onClose={handleClosePinModal}
        onSubmit={handlePinSubmit}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.mainBackground,
  },
  scroll: {
    padding: spacing.xl,
    paddingTop: spacing.xxl,
  },
  headline: {
    ...typography.headlineLg,
    color: colors.primary,
    marginBottom: spacing.xxl,
  },
  field: {
    marginBottom: spacing.lg,
  },
  forgot: {
    ...typography.bodyBoldLg,
    color: colors.tertiary,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.outline,
    marginRight: spacing.sm,
  },
  checkboxChecked: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  checkboxLabel: {
    ...typography.bodyLg,
    color: colors.text,
  },
  signInButton: {
    marginBottom: spacing.xl,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  pinButton: {
    marginTop: spacing.md,
    backgroundColor: colors.primary,
    borderRadius: radius.xl,
    paddingVertical: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinButtonText: {
    ...typography.ButtonMd,
    color: colors.onPrimary,
  },
  registerRow: {
    alignItems: 'center',
    marginTop: spacing.xxxl,
    marginBottom: spacing.xl,
  },
  registerText: {
    ...typography.bodyLg,
    color: colors.text,
  },
  registerLink: {
    ...typography.bodyBoldLg,
    color: colors.tertiary,
  },
});

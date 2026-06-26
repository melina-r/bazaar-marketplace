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
import { TermsModal, BazaarTextField, BazaarFormError } from '../../shared/components';
import { registerSchema, type RegisterFormValues } from '../../shared/forms';
import { useAuthStore } from '../../store/useAuthStore';
import { UsernameAlreadyTakenError } from '../../services/api';

type Props = {
  navigation: StackNavigationProp<AuthStackParamList, 'Register'>;
};

export const RegisterScreen = ({ navigation }: Props) => {
  const [showTerms, setShowTerms] = useState(false);
  const [serverError, setServerError] = useState<{ field?: keyof RegisterFormValues; message: string } | null>(null);

  const register = useAuthStore((state) => state.register);

  const {
    control,
    handleSubmit,
    setError,
    formState: { isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      username: '',
      email: '',
      password: '',
      confirmPassword: '',
      agreedToTerms: false,
    },
    mode: 'onBlur',
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null);
    try {
      await register(values.email.trim(), values.password, values.username.trim());
    } catch (error: unknown) {
      const err = error as { code?: string; message?: string };
      if (error instanceof UsernameAlreadyTakenError) {
        setError('username', { message: 'This username is already taken. Please choose a different one.' });
      } else if (err?.code === 'auth/email-already-in-use') {
        setError('email', { message: 'An account with this email already exists.' });
      } else if (err?.code === 'auth/invalid-email') {
        setError('email', { message: 'Please enter a valid email address.' });
      } else if (err?.code === 'auth/weak-password' || err?.code === 'auth/password-does-not-meet-requirements') {
        setError('password', {
          message: 'Password does not meet requirements. Please choose a stronger password.',
        });
      } else {
        setServerError({ message: 'Something went wrong. Please try again.' });
        console.error('Error in registration:', err);
      }
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.headline}>Create an Account</Text>

        <Controller
          control={control}
          name="username"
          render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
            <BazaarTextField
              label="Username"
              placeholder="@yourname"
              autoCapitalize="none"
              autoComplete="username"
              textContentType="username"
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
              secureToggle
              autoCapitalize="none"
              autoComplete="new-password"
              textContentType="newPassword"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={error?.message}
              hint="At least 6 characters with upper, lower, number and special character."
              containerStyle={styles.field}
            />
          )}
        />

        <Controller
          control={control}
          name="confirmPassword"
          render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
            <BazaarTextField
              label="Confirm Password"
              secureToggle
              autoCapitalize="none"
              autoComplete="new-password"
              textContentType="newPassword"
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
          name="agreedToTerms"
          render={({ field: { onChange, value }, fieldState: { error } }) => (
            <>
              <View style={styles.checkboxRow}>
                <TouchableOpacity
                  onPress={() => onChange(!value)}
                  activeOpacity={0.7}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: !!value }}
                >
                  <View style={[styles.checkbox, value && styles.checkboxChecked]} />
                </TouchableOpacity>
                <Text style={styles.checkboxLabel}>
                  I agree to Bazaar's{' '}
                  <Text style={styles.termsLink} onPress={() => setShowTerms(true)}>
                    Terms and Policy
                  </Text>
                </Text>
              </View>
              {error?.message && <Text style={styles.termsError}>{error.message}</Text>}
            </>
          )}
        />

        <TermsModal visible={showTerms} onClose={() => setShowTerms(false)} />

        {serverError && <BazaarFormError message={serverError.message} />}

        <TouchableOpacity
          style={[components.button.primaryYellow, styles.joinButton, isSubmitting && styles.buttonDisabled]}
          onPress={handleSubmit(onSubmit)}
          activeOpacity={0.85}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator color={colors.onSecondary} />
          ) : (
            <Text style={components.button.primaryText}>Join Bazaar</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.navigate('Login')} style={styles.loginRow}>
          <Text style={styles.loginText}>
            Already have an account?{' '}
            <Text style={styles.loginLink}>Sign in</Text>
          </Text>
        </TouchableOpacity>
      </ScrollView>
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
    textAlign: 'center',
    marginBottom: spacing.xxl,
  },
  field: {
    marginBottom: spacing.lg,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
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
    flex: 1,
  },
  termsLink: {
    ...typography.bodyBoldLg,
    color: colors.tertiary,
  },
  termsError: {
    ...typography.bodySm,
    color: colors.textError,
    marginBottom: spacing.lg,
  },
  joinButton: {
    marginBottom: spacing.xl,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  loginRow: {
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  loginText: {
    ...typography.bodyLg,
    color: colors.text,
  },
  loginLink: {
    ...typography.bodyBoldLg,
    color: colors.tertiary,
  },
});

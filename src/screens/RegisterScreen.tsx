import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackNavigationProp } from '@react-navigation/stack';
import { AuthStackParamList } from '../navigation/types';
import { colors, typography, spacing, radius, components } from '../styles/theme';
import { GoogleButton, TermsModal, LoadingSpinner } from '../shared/components';
import { useAuthStore } from '../store/useAuthStore';
import { ApiError } from '../services/api';

type Props = {
  navigation: StackNavigationProp<AuthStackParamList, 'Register'>;
};

export const RegisterScreen = ({ navigation }: Props) => {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [termsError, setTermsError] = useState(false);
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const register = useAuthStore((state) => state.register);

  const handleJoin = async () => {
    if (!agreedToTerms) {
      setTermsError(true);
      return;
    }
    if (password.length < 8 || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
      setPasswordError('Password must be at least 8 characters, include a number and an uppercase letter.');
      return;
    }
    if (password !== confirmPassword) {
      setPasswordError('Passwords do not match.');
      return;
    }
    setTermsError(false);
    setUsernameError(null);
    setEmailError(null);
    setPasswordError(null);
    setIsLoading(true);
    try {
      await register(email, password, username);
    } catch (error: any) {
      if (error instanceof ApiError && error.status === 500) {
        setUsernameError('This username is already taken. Please choose a different one.');
      } else if (error?.code === 'auth/email-already-in-use') {
        setEmailError('An account with this email already exists.');
      } else if (error?.code === 'auth/invalid-email') {
        setEmailError('Please enter a valid email address.');
      } else if (error?.code === 'auth/weak-password') {
        setPasswordError('Password must be at least 6 characters.');
      } else {
        console.error('Error in registration:', error.code, error.message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) return <LoadingSpinner />;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">

        <Text style={styles.headline}>Create an Account</Text>

        {/* Username */}
        <Text style={styles.label}>Username</Text>
        <View style={styles.inputWrapper}>
          <TextInput
            style={styles.input}
            placeholder="@yourname"
            placeholderTextColor={colors.textHint}
            autoCapitalize="none"
            value={username}
            onChangeText={(v) => { setUsername(v); setUsernameError(null); }}
          />
        </View>
        {usernameError && (
          <View style={components.error.banner}>
            <Text style={components.error.text}>{usernameError}</Text>
          </View>
        )}

        {/* Email */}
        <Text style={[styles.label, styles.labelTop]}>Email Address</Text>
        <View style={styles.inputWrapper}>
          <TextInput
            style={styles.input}
            placeholder="your@email.com"
            placeholderTextColor={colors.textHint}
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={(v) => { setEmail(v); setEmailError(null); }}
          />
        </View>

        {emailError && (
          <View style={components.error.banner}>
            <Text style={components.error.text}>{emailError}</Text>
          </View>
        )}

        {/* Password */}
        <Text style={[styles.label, styles.labelTop]}>Password</Text>
        <View style={styles.inputWrapper}>
          <TextInput
            style={styles.input}
            placeholder="••••••••"
            placeholderTextColor={colors.textHint}
            secureTextEntry={!showPassword}
            value={password}
            onChangeText={(v) => { setPassword(v); setPasswordError(null); }}
          />
          <TouchableOpacity onPress={() => setShowPassword((v) => !v)}>
            <Text style={styles.eyeToggle}>{showPassword ? 'Hide' : 'Show'}</Text>
          </TouchableOpacity>
        </View>
        {passwordError && (
          <View style={components.error.banner}>
            <Text style={components.error.text}>{passwordError}</Text>
          </View>
        )}

        {/* Confirm Password */}
        <Text style={[styles.label, styles.labelTop]}>Confirm Password</Text>
        <View style={styles.inputWrapper}>
          <TextInput
            style={styles.input}
            placeholder="••••••••"
            placeholderTextColor={colors.textHint}
            secureTextEntry={!showConfirmPassword}
            value={confirmPassword}
            onChangeText={setConfirmPassword}
          />
          <TouchableOpacity onPress={() => setShowConfirmPassword((v) => !v)}>
            <Text style={styles.eyeToggle}>{showConfirmPassword ? 'Hide' : 'Show'}</Text>
          </TouchableOpacity>
        </View>

        {/* Terms checkbox */}
        <View style={styles.checkboxRow}>
          <TouchableOpacity onPress={() => { setAgreedToTerms((v) => !v); setTermsError(false); }} activeOpacity={0.7}>
            <View style={[styles.checkbox, agreedToTerms && styles.checkboxChecked]} />
          </TouchableOpacity>
          <Text style={styles.checkboxLabel}>
            I agree to Bazaar's{' '}
            <Text style={styles.termsLink} onPress={() => setShowTerms(true)}>
              Terms and Policy
            </Text>
          </Text>
        </View>
        {termsError && (
          <View style={components.error.banner}>
            <Text style={components.error.text}>
              You must agree to the Terms and Policy to continue.
            </Text>
          </View>
        )}

        <TermsModal visible={showTerms} onClose={() => setShowTerms(false)} />

        {/* Join button */}
        <TouchableOpacity
          style={[components.button.primaryYellow, styles.joinButton]}
          onPress={handleJoin}
          activeOpacity={0.85}
        >
          <Text style={components.button.primaryText}>Join Bazaar</Text>
        </TouchableOpacity>

        {/* OR divider */}
        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>OR</Text>
          <View style={styles.dividerLine} />
        </View>

        <GoogleButton label="Sign up with Google" />

        {/* Footer */}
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

  // OR divider
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: spacing.xl,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.outlineVariant,
  },
  dividerText: {
    ...typography.labelSm,
    color: colors.textVariant,
    marginHorizontal: spacing.md,
  },

  // Labels
  label: {
    ...typography.labelMd,
    color: colors.primary,
    marginBottom: spacing.sm,
  },
  labelTop: {
    marginTop: spacing.lg,
  },

  // Inputs
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardBackground,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  input: {
    flex: 1,
    ...typography.bodyLg,
    color: colors.text,
  },
  eyeToggle: {
    ...typography.labelSm,
    color: colors.textVariant,
  },

  // Checkbox
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.lg,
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
  termsLink: {
    ...typography.bodyBoldLg,
    color: colors.tertiary,
  },

  // Buttons
  joinButton: {
    marginBottom: spacing.xl,
  },

  // Footer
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

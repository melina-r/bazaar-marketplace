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
import { GoogleButton } from '../shared/components';
import { useAuthStore } from '../store/useAuthStore';

type Props = {
  navigation: StackNavigationProp<AuthStackParamList, 'Login'>;
};

export const LoginScreen = ({ navigation }: Props) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [keepSignedIn, setKeepSignedIn] = useState(false);
  const [loginError, setLoginError] = useState('');

  const login = useAuthStore((state) => state.login);

  const handleSignIn = async () => {
    setLoginError('');
    try {
      await login(email, password, keepSignedIn);
    } catch (error: any) {
      if (error?.code === 'auth/invalid-credential') {
        setLoginError('Incorrect email or password. Please try again.');
      } else {
        console.error('Error in login:', error.code, error.message);
      }
    }
  };

  const handleForgotPassword = () => {
    navigation.navigate('ForgotPassword', { email: email.trim() || undefined });
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">

        <Text style={styles.headline}>Welcome back</Text>

        {/* Email */}
        <Text style={styles.label}>Email Address</Text>
        <View style={styles.inputWrapper}>
          <TextInput
            style={styles.input}
            placeholder="your@email.com"
            placeholderTextColor={colors.textHint}
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
          />
        </View>

        {/* Password */}
        <View style={styles.labelRow}>
          <Text style={styles.label}>Password</Text>
          <TouchableOpacity onPress={handleForgotPassword}>
            <Text style={styles.forgot}>Forgot?</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.inputWrapper}>
          <TextInput
            style={styles.input}
            placeholder="••••••••"
            placeholderTextColor={colors.textHint}
            secureTextEntry={!showPassword}
            value={password}
            onChangeText={setPassword}
          />
          <TouchableOpacity onPress={() => setShowPassword((v) => !v)}>
            <Text style={styles.eyeToggle}>{showPassword ? 'Hide' : 'Show'}</Text>
          </TouchableOpacity>
        </View>

        {/* Keep signed in */}
        <TouchableOpacity
          style={styles.checkboxRow}
          onPress={() => setKeepSignedIn((v) => !v)}
          activeOpacity={0.7}
        >
          <View style={[styles.checkbox, keepSignedIn && styles.checkboxChecked]} />
          <Text style={styles.checkboxLabel}>Keep signed in</Text>
        </TouchableOpacity>

        {/* Error banner */}
        {loginError ? (
          <View style={components.error.banner}>
            <Text style={components.error.text}>{loginError}</Text>
          </View>
        ) : null}

        {/* Sign in */}
        <TouchableOpacity
          style={[components.button.primaryYellow, styles.signInButton]}
          onPress={handleSignIn}
          activeOpacity={0.85}
        >
          <Text style={components.button.primaryText}>Sign in</Text>
        </TouchableOpacity>

        {/* Social access */}
        <Text style={styles.socialLabel}>Social Access</Text>

        <GoogleButton />

        {/* Footer */}
        <TouchableOpacity onPress={() => navigation.navigate('Register')} style={styles.registerRow}>
          <Text style={styles.registerText}>
            New to our community?{' '}
            <Text style={styles.registerLink}>Create an Account</Text>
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
    marginBottom: spacing.xxl,
  },

  // Labels
  label: {
    ...typography.labelMd,
    color: colors.primary,
    marginBottom: spacing.sm,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
    marginTop: spacing.lg,
  },
  forgot: {
    ...typography.bodyBoldLg,
    color: colors.tertiary,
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

  // Buttons
  signInButton: {
    marginBottom: spacing.xl,
  },
  socialLabel: {
    ...typography.labelSm,
    color: colors.textVariant,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },

  // Footer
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

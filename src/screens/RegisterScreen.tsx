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
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../services/firebase';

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

  const register = async (email: string, password: string) => {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      console.log("User created: ", userCredential.user.email);

      try {
        const token = await userCredential.user.getIdToken();

        const response = await fetch(`${process.env.EXPO_PUBLIC_API_URL}/profile`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ username }),
        });

        if (!response.ok) {
          const errorData = await response.json();
          console.error("Error response from server: ", errorData);
          throw new Error(`Server error: ${response.status}`);
        }

        console.log("User profile created successfully");

      } catch (error) {
        console.error("Error creating user profile: ", error);
        console.log("Deleting user due to profile creation failure: ", userCredential.user.email);
        await userCredential.user.delete();
        throw error;
      }
      
    } catch (error: any) {
      console.error("Error in registration: ", error.code, error.message);
    };
  };

  const handleJoin = async () => {
    await register(email, password);
  };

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
            onChangeText={setUsername}
          />
        </View>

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
            onChangeText={setEmail}
          />
        </View>

        {/* Password */}
        <Text style={[styles.label, styles.labelTop]}>Password</Text>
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
        <TouchableOpacity
          style={styles.checkboxRow}
          onPress={() => setAgreedToTerms((v) => !v)}
          activeOpacity={0.7}
        >
          <View style={[styles.checkbox, agreedToTerms && styles.checkboxChecked]} />
          <Text style={styles.checkboxLabel}>
            I agree to Bazaar's{' '}
            <Text style={styles.termsLink}>Terms and Policy</Text>
          </Text>
        </TouchableOpacity>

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

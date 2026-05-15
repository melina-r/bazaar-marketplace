import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { ProfileStackParamList } from '../../navigation/types';
import { colors, typography, spacing, radius, elevation, components } from '../../styles/theme';
import { useAuthStore } from '../../store/useAuthStore';

type Props = {
  navigation: StackNavigationProp<ProfileStackParamList, 'PinAccessVerification'>;
};

export const PinAccessVerificationScreen = ({ navigation }: Props) => {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const verifyPasswordForPinFlow = useAuthStore((state) => state.verifyPasswordForPinFlow);

  const handleContinue = async () => {
    if (!password.trim()) {
      setError('Enter your current password to continue.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await verifyPasswordForPinFlow(password);
      navigation.navigate('ConfigurePin', { password });
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not verify password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>PIN Security</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Verify your password</Text>
          <Text style={styles.cardSubtitle}>
            For security reasons, enter your current password before configuring or removing your PIN.
          </Text>

          <Text style={styles.fieldLabel}>CURRENT PASSWORD</Text>
          <View style={styles.inputWrapper}>
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              placeholder="••••••••"
              placeholderTextColor={colors.textHint}
              secureTextEntry={!showPassword}
            />
            <TouchableOpacity onPress={() => setShowPassword((v) => !v)}>
              <Text style={styles.eyeToggle}>{showPassword ? 'Hide' : 'Show'}</Text>
            </TouchableOpacity>
          </View>

          {error ? (
            <View style={components.error.banner}>
              <Text style={components.error.text}>{error}</Text>
            </View>
          ) : null}

          <TouchableOpacity
            style={[components.button.primaryYellow, styles.continueButton]}
            onPress={handleContinue}
            activeOpacity={0.85}
            disabled={loading}
          >
            <Text style={components.button.primaryText}>{loading ? 'VERIFYING...' : 'CONTINUE'}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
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
  fieldLabel: {
    ...typography.labelSm,
    color: colors.textHint,
    marginBottom: spacing.xs,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.mainBackground,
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
  continueButton: {
    marginTop: spacing.lg,
  },
});

import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp } from '@react-navigation/native';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AuthStackParamList } from '../../navigation/types';
import { colors, typography, spacing, elevation } from '../../styles/theme';
import { BazaarTextField } from '../../shared/components';
import { forgotPasswordSchema, type ForgotPasswordFormValues } from '../../shared/forms';
import { useAuthStore } from '../../store/useAuthStore';

type Props = {
  navigation: StackNavigationProp<AuthStackParamList, 'ForgotPassword'>;
  route: RouteProp<AuthStackParamList, 'ForgotPassword'>;
};

export const ForgotPasswordScreen = ({ navigation, route }: Props) => {
  const initialEmail = route.params?.email ?? '';
  const [statusMessage, setStatusMessage] = useState('');
  const [statusType, setStatusType] = useState<'error' | 'success' | ''>('');

  const resetPassword = useAuthStore((state) => state.resetPassword);

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: initialEmail },
    mode: 'onBlur',
  });

  const onSubmit = async ({ email }: ForgotPasswordFormValues) => {
    setStatusMessage('');
    setStatusType('');

    try {
      await resetPassword(email.trim());
      setStatusType('success');
      setStatusMessage('We sent a reset link. Check your inbox and spam folder.');
    } catch (error: unknown) {
      const err = error as { code?: string };
      if (err?.code === 'auth/invalid-email') {
        setStatusType('error');
        setStatusMessage('That email address does not look valid.');
      } else if (err?.code === 'auth/user-not-found') {
        setStatusType('error');
        setStatusMessage('We could not find an account with that email.');
      } else if (err?.code === 'auth/too-many-requests') {
        setStatusType('error');
        setStatusMessage('Too many attempts. Please try again later.');
      } else {
        console.error('Error sending recovery email:', err);
        setStatusType('error');
        setStatusMessage('We could not send the reset link right now.');
      }
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.topBar}>
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              style={styles.backButton}
              activeOpacity={0.75}
            >
              <Ionicons name="arrow-back" size={28} color={colors.primary} />
            </TouchableOpacity>

            <Text style={styles.brand}>BAZAAR</Text>
            <View style={styles.topBarSpacer} />
          </View>

          <View style={styles.heroWatermark} pointerEvents="none">
            <Text style={styles.heroWatermarkText}>BAZAAR</Text>
          </View>

          <View style={styles.card}>
            <View style={styles.iconBadge}>
              <Ionicons name="lock-open-outline" size={38} color={colors.onPrimary} />
            </View>

            <Text style={styles.title}>Forgot Password?</Text>
            <Text style={styles.subtitle}>
              Enter your email address and we&apos;ll send you a link to reset your password.
            </Text>

            <Controller
              control={control}
              name="email"
              render={({ field: { value, onChange, onBlur }, fieldState: { error } }) => (
                <BazaarTextField
                  label="EMAIL ADDRESS"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={error?.message}
                  placeholder="name@example.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  containerStyle={styles.emailField}
                />
              )}
            />

            {statusMessage ? (
              <View
                style={[
                  styles.banner,
                  statusType === 'success' ? styles.bannerSuccess : styles.bannerError,
                ]}
              >
                <Text
                  style={[
                    styles.bannerText,
                    statusType === 'success' ? styles.bannerTextSuccess : styles.bannerTextError,
                  ]}
                >
                  {statusMessage}
                </Text>
              </View>
            ) : null}

            <TouchableOpacity
              style={[styles.primaryButton, isSubmitting && styles.primaryButtonDisabled]}
              onPress={handleSubmit(onSubmit)}
              activeOpacity={0.85}
              disabled={isSubmitting}
            >
              <Text style={styles.primaryButtonText}>
                {isSubmitting ? 'SENDING...' : 'SEND RESET LINK'}
              </Text>
            </TouchableOpacity>

            <View style={styles.footerRow}>
              <Text style={styles.footerText}>Remembered your password?</Text>
              <TouchableOpacity onPress={() => navigation.navigate('Login')} activeOpacity={0.75}>
                <Text style={styles.footerLink}>Sign In</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.infoGrid}>
            <View style={styles.infoCard}>
              <View style={[styles.infoIcon, styles.infoIconCrimson]}>
                <Ionicons name="shield-checkmark" size={20} color={colors.tertiary} />
              </View>
              <Text style={styles.infoTitle}>Secure Link</Text>
              <Text style={styles.infoText}>
                Your data is encrypted and protected with industry-standard protocols.
              </Text>
            </View>

            <View style={styles.infoCard}>
              <View style={styles.infoIcon}>
                <Ionicons name="headset-outline" size={20} color={colors.primary} />
              </View>
              <Text style={styles.infoTitle}>Need Help?</Text>
              <Text style={styles.infoText}>
                Contact our 24/7 support curator for immediate assistance.
              </Text>
            </View>
          </View>

          <Text style={styles.copyright}>© 2024 BAZAAR EDITORIAL MARKETPLACE</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    backgroundColor: colors.mainBackground,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
    flexGrow: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.sm,
    marginBottom: spacing.lg,
  },
  backButton: {
    width: 48,
    height: 48,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  brand: {
    ...typography.headlineSm,
    color: colors.primary,
    letterSpacing: 0.5,
  },
  topBarSpacer: {
    width: 48,
    height: 48,
  },
  heroWatermark: {
    position: 'absolute',
    top: 48,
    left: 0,
    right: 0,
    alignItems: 'center',
    opacity: 0.05,
    pointerEvents: 'none',
  },
  heroWatermarkText: {
    fontFamily: 'Manrope-ExtraBold',
    fontSize: 120,
    lineHeight: 120,
    color: colors.primary,
    letterSpacing: -5,
  },
  card: {
    backgroundColor: colors.cardBackground,
    borderRadius: 28,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xl,
    ...elevation.sm,
  },
  iconBadge: {
    width: 84,
    height: 84,
    borderRadius: 18,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  title: {
    fontFamily: 'Manrope-ExtraBold',
    fontSize: 34,
    lineHeight: 38,
    letterSpacing: -0.7,
    color: colors.text,
    marginBottom: spacing.lg,
  },
  subtitle: {
    ...typography.bodyLg,
    color: colors.textVariant,
    marginBottom: spacing.xxxl,
    maxWidth: 330,
  },
  emailField: {
    marginBottom: spacing.xl,
  },
  banner: {
    borderRadius: 18,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    marginBottom: spacing.lg,
  },
  bannerError: {
    backgroundColor: colors.tertiaryContainer,
  },
  bannerSuccess: {
    backgroundColor: colors.primaryContainer,
  },
  bannerText: {
    ...typography.bodyMd,
    textAlign: 'center',
  },
  bannerTextError: {
    color: colors.textError,
  },
  bannerTextSuccess: {
    color: colors.primary,
  },
  primaryButton: {
    height: 74,
    borderRadius: 22,
    backgroundColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xxxl,
    ...elevation.sm,
  },
  primaryButtonDisabled: {
    opacity: 0.7,
  },
  primaryButtonText: {
    fontFamily: 'Manrope-Bold',
    fontSize: 17,
    lineHeight: 21,
    letterSpacing: 1.8,
    color: colors.onSecondary,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.lg,
  },
  footerText: {
    ...typography.bodyLg,
    color: colors.textVariant,
    flex: 1,
  },
  footerLink: {
    ...typography.headlineSm,
    color: colors.primary,
    textAlign: 'right',
    lineHeight: 28,
  },
  infoGrid: {
    flexDirection: 'row',
    gap: spacing.lg,
    marginTop: spacing.xxxl,
  },
  infoCard: {
    flex: 1,
    backgroundColor: colors.sectionBackground,
    borderRadius: 20,
    padding: spacing.lg,
    minHeight: 190,
    ...elevation.none,
  },
  infoIcon: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  infoIconCrimson: {
    borderRadius: 8,
  },
  infoTitle: {
    fontFamily: 'Manrope-SemiBold',
    fontSize: 18,
    lineHeight: 22,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  infoText: {
    ...typography.bodyMd,
    color: colors.textVariant,
    flex: 1,
  },
  copyright: {
    ...typography.labelSm,
    color: colors.textVariant,
    textAlign: 'center',
    marginTop: spacing.xxxl,
    marginBottom: spacing.xl,
    letterSpacing: 1.2,
  },
});

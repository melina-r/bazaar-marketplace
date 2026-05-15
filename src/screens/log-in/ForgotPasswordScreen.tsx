import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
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
import { AuthStackParamList } from '../../navigation/types';
import { colors, typography, spacing, radius, elevation } from '../../styles/theme';
import { useAuthStore } from '../../store/useAuthStore';

type Props = {
  navigation: StackNavigationProp<AuthStackParamList, 'ForgotPassword'>;
  route: RouteProp<AuthStackParamList, 'ForgotPassword'>;
};

export const ForgotPasswordScreen = ({ navigation, route }: Props) => {
  const initialEmail = route.params?.email ?? '';
  const [email, setEmail] = useState(initialEmail);
  const [statusMessage, setStatusMessage] = useState('');
  const [statusType, setStatusType] = useState<'error' | 'success' | ''>('');
  const [isSending, setIsSending] = useState(false);

  const resetPassword = useAuthStore((state) => state.resetPassword);

  const handleSendResetLink = async () => {
    const normalizedEmail = email.trim();

    if (!normalizedEmail) {
      setStatusType('error');
      setStatusMessage('Enter your email address first.');
      return;
    }

    setIsSending(true);
    setStatusMessage('');
    setStatusType('');

    try {
      await resetPassword(normalizedEmail);
      setStatusType('success');
      setStatusMessage('We sent a reset link. Check your inbox and spam folder.');
    } catch (error: any) {
      if (error?.code === 'auth/invalid-email') {
        setStatusType('error');
        setStatusMessage('That email address does not look valid.');
      } else if (error?.code === 'auth/user-not-found') {
        setStatusType('error');
        setStatusMessage('We could not find an account with that email.');
      } else if (error?.code === 'auth/too-many-requests') {
        setStatusType('error');
        setStatusMessage('Too many attempts. Please try again later.');
      } else {
        console.error('Error sending recovery email:', error?.code, error?.message);
        setStatusType('error');
        setStatusMessage('We could not send the reset link right now.');
      }
    } finally {
      setIsSending(false);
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

            <Text style={styles.label}>EMAIL ADDRESS</Text>
            <View style={styles.inputShell}>
              <TextInput
                style={styles.input}
                placeholder="name@example.com"
                placeholderTextColor={colors.textHint}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                value={email}
                onChangeText={setEmail}
              />
              <View style={styles.inputIconWrap}>
                <Ionicons name="mail-outline" size={22} color={colors.primary} />
              </View>
            </View>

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
              style={[styles.primaryButton, isSending && styles.primaryButtonDisabled]}
              onPress={handleSendResetLink}
              activeOpacity={0.85}
              disabled={isSending}
            >
              <Text style={styles.primaryButtonText}>
                {isSending ? 'SENDING...' : 'SEND RESET LINK'}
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

          <Text style={styles.copyright}>
            © 2024 BAZAAR EDITORIAL MARKETPLACE
          </Text>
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
  label: {
    ...typography.labelMd,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  inputShell: {
    height: 64,
    borderRadius: 22,
    backgroundColor: colors.cardBackground,
    borderWidth: 1,
    borderColor: 'rgba(25, 28, 29, 0.04)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: spacing.xl,
    paddingRight: spacing.sm,
    marginBottom: spacing.xl,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 1,
  },
  input: {
    flex: 1,
    ...typography.bodyLg,
    color: colors.text,
    paddingVertical: 0,
  },
  inputIconWrap: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 109, 119, 0.08)',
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
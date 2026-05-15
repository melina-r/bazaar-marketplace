import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  InteractionManager,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { ProfileStackParamList } from '../../navigation/types';
import { colors, typography, spacing, radius, elevation, components } from '../../styles/theme';
import { useAuthStore } from '../../store/useAuthStore';

type Props = {
  navigation: StackNavigationProp<ProfileStackParamList, 'EditAccount'>;
};

export const EditAccountScreen = ({ navigation }: Props) => {
  const user = useAuthStore((state) => state.user);
  const email = user?.email || null;

  // Email change state
  const [isChangingEmail, setIsChangingEmail] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [emailPassword, setEmailPassword] = useState('');
  const [showEmailPassword, setShowEmailPassword] = useState(false);

  // Password change state
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const emailReady = newEmail.trim() !== '' && newEmail.trim() !== email && emailPassword.length > 0;
  const passwordReady = currentPassword.length > 0 && newPassword.length > 0 && confirmPassword.length > 0;

  const handleToggleEmail = () => {
    if (isChangingEmail) {
      setNewEmail('');
      setEmailPassword('');
      setIsChangingEmail(false);
      setEmailError(null);
    } else {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setIsChangingPassword(false);
      setIsChangingEmail(true);
      setPasswordError(null);
    }
  };

  const handleTogglePassword = () => {
    if (isChangingPassword) {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setIsChangingPassword(false);
      setPasswordError(null);
    } else {
      setNewEmail('');
      setEmailPassword('');
      setIsChangingEmail(false);
      setIsChangingPassword(true);
      setEmailError(null);
    }
  };

  const changeEmail = useAuthStore((state) => state.changeEmail);
  const changePassword = useAuthStore((state) => state.changePassword);
  const logout = useAuthStore((state) => state.logout);

  const handleSaveChanges = async () => {
    if (emailReady) {
      try {
        await changeEmail(newEmail.trim(), emailPassword);
        Alert.alert('Verify your email', `A verification link was sent to ${newEmail.trim()}. Your email will update after you click it.`);
        setNewEmail('');
        setEmailPassword('');
        setIsChangingEmail(false);
        setEmailError(null);
      } catch (error: any) {
        if (error?.code === 'auth/wrong-password') {
          setEmailError('Current password is incorrect.');
        } else if (error?.code === 'auth/email-already-in-use') {
          setEmailError('That email is already in use.');
        } else {
          setEmailError(error?.message || 'Something went wrong. Please try again later.');
        }
      }
    }

    if (passwordReady) {
      if (newPassword !== confirmPassword) {
        setPasswordError('New passwords do not match.');
        return;
      }
      try {
        await changePassword(currentPassword, newPassword);
        Alert.alert('Success', 'Password updated successfully.');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setIsChangingPassword(false);
        setPasswordError(null);
      } catch (error: any) {
        if (error?.code === 'auth/wrong-password') {
          setPasswordError('Current password is incorrect.');
        } else if (error?.code === 'auth/weak-password' || error?.code === 'auth/password-does-not-meet-requirements') {
          setPasswordError('Password must be at least 6 characters long and include at least one uppercase letter, one lowercase letter, and one special character.');
        } else {
          setPasswordError(error?.message || 'Something went wrong. Please try again later.');
        }
      }
    }
  };

  const handleLogout = () => {
    Alert.alert('Log out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: () => {
        InteractionManager.runAfterInteractions(async () => {
          try {
            await logout();
          } catch (error) {
            console.error('Error signing out:', error);
          }
        });
      }},
    ]);
  };

return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.pageTitle}>Account</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.pageSubtitle}>Manage your email and password</Text>

        {/* ── Email ── */}
        <View style={styles.card}>
          <TouchableOpacity style={styles.optionRow} onPress={handleToggleEmail} activeOpacity={0.7}>
            <View style={styles.optionLeft}>
              <Ionicons name="mail-outline" size={20} color={colors.primary} />
              <Text style={styles.optionLabel}>Change Email</Text>
            </View>
            <Ionicons name={isChangingEmail ? 'chevron-up' : 'chevron-forward'} size={18} color={colors.textVariant} />
          </TouchableOpacity>

          {isChangingEmail && (
            <View style={styles.passwordForm}>
              <View style={styles.divider} />
              <Text style={styles.fieldLabel}>CURRENT EMAIL</Text>
              <Text style={styles.currentValue}>{email}</Text>

              <Text style={[styles.fieldLabel, styles.fieldLabelSpaced]}>NEW EMAIL</Text>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={styles.input}
                    value={newEmail}
                    onChangeText={(t) => { setNewEmail(t); setEmailError(null); }}
                  placeholder="new@email.com"
                  placeholderTextColor={colors.textHint}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>

              <Text style={[styles.fieldLabel, styles.fieldLabelSpaced]}>CURRENT PASSWORD</Text>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={styles.input}
                    value={emailPassword}
                    onChangeText={(t) => { setEmailPassword(t); setEmailError(null); }}
                  placeholder="••••••••"
                  placeholderTextColor={colors.textHint}
                  secureTextEntry={!showEmailPassword}
                />
                <TouchableOpacity onPress={() => setShowEmailPassword((v) => !v)}>
                  <Text style={styles.eyeToggle}>{showEmailPassword ? 'Hide' : 'Show'}</Text>
                </TouchableOpacity>
              </View>
                {emailError ? (
                  <View style={components.error.banner}>
                    <Text style={components.error.text}>{emailError}</Text>
                  </View>
                ) : null}
            </View>
          )}
        </View>

        {/* ── Change Password ── */}
        <View style={styles.card}>
          <TouchableOpacity
            style={styles.optionRow}
            onPress={handleTogglePassword}
            activeOpacity={0.7}
          >
            <View style={styles.optionLeft}>
              <Ionicons name="lock-closed-outline" size={20} color={colors.primary} />
              <Text style={styles.optionLabel}>Change Password</Text>
            </View>
            <Ionicons
              name={isChangingPassword ? 'chevron-up' : 'chevron-forward'}
              size={18}
              color={colors.textVariant}
            />
          </TouchableOpacity>

          {isChangingPassword && (
            <View style={styles.passwordForm}>
              <View style={styles.divider} />

              <Text style={styles.fieldLabel}>CURRENT PASSWORD</Text>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={styles.input}
                    value={currentPassword}
                    onChangeText={(t) => { setCurrentPassword(t); setPasswordError(null); }}
                  placeholder="••••••••"
                  placeholderTextColor={colors.textHint}
                  secureTextEntry={!showCurrent}
                />
                <TouchableOpacity onPress={() => setShowCurrent((v) => !v)}>
                  <Text style={styles.eyeToggle}>{showCurrent ? 'Hide' : 'Show'}</Text>
                </TouchableOpacity>
              </View>

              <Text style={[styles.fieldLabel, styles.fieldLabelSpaced]}>NEW PASSWORD</Text>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={styles.input}
                    value={newPassword}
                    onChangeText={(t) => { setNewPassword(t); setPasswordError(null); }}
                  placeholder="••••••••"
                  placeholderTextColor={colors.textHint}
                  secureTextEntry={!showNew}
                />
                <TouchableOpacity onPress={() => setShowNew((v) => !v)}>
                  <Text style={styles.eyeToggle}>{showNew ? 'Hide' : 'Show'}</Text>
                </TouchableOpacity>
              </View>

              <Text style={[styles.fieldLabel, styles.fieldLabelSpaced]}>CONFIRM NEW PASSWORD</Text>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={styles.input}
                    value={confirmPassword}
                    onChangeText={(t) => { setConfirmPassword(t); setPasswordError(null); }}
                  placeholder="••••••••"
                  placeholderTextColor={colors.textHint}
                  secureTextEntry={!showConfirm}
                />
                <TouchableOpacity onPress={() => setShowConfirm((v) => !v)}>
                  <Text style={styles.eyeToggle}>{showConfirm ? 'Hide' : 'Show'}</Text>
                </TouchableOpacity>
              </View>
                {passwordError ? (
                  <View style={components.error.banner}>
                    <Text style={components.error.text}>{passwordError}</Text>
                  </View>
                ) : null}
            </View>
          )}
        </View>

        {/* ── PIN Security ── */}
        <View style={styles.card}>
          <TouchableOpacity
            style={styles.optionRow}
            onPress={() => navigation.navigate('PinAccessVerification')}
            activeOpacity={0.7}
          >
            <View style={styles.optionLeft}>
              <Ionicons name="key-outline" size={20} color={colors.primary} />
              <Text style={styles.optionLabel}>Configure / Remove PIN</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textVariant} />
          </TouchableOpacity>
        </View>

        {/* ── Log out ── */}
        <View style={styles.card}>
          <TouchableOpacity style={styles.optionRow} onPress={handleLogout} activeOpacity={0.7}>
            <View style={styles.optionLeft}>
              <Ionicons name="log-out-outline" size={20} color={colors.primary} />
              <Text style={styles.optionLabel}>Log out</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textVariant} />
          </TouchableOpacity>
        </View>

{/* ── Save Changes ── */}
        {(isChangingEmail && emailReady) || (isChangingPassword && passwordReady) ? (
          <TouchableOpacity
            style={[components.button.primaryYellow, styles.saveButton]}
            onPress={() => { handleSaveChanges(); }}
            activeOpacity={0.85}
          >
            <Text style={components.button.primaryText}>SAVE CHANGES</Text>
          </TouchableOpacity>
        ) : null}

      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.mainBackground,
  },

  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  backButton: {
    padding: spacing.xs,
  },
  pageTitle: {
    ...typography.headlineSm,
    color: colors.primary,
    marginRight: spacing.lg,
  },
  pageSubtitle: {
    ...typography.bodyMd,
    textAlign: 'right',
    color: colors.textVariant,
    marginTop: spacing.xs,
    marginRight: spacing.xs,
    marginBottom: spacing.xl,
  },

  // Scroll
  scroll: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxxl,
  },

  // Email field card
  fieldCard: {
    backgroundColor: colors.cardBackground,
    ...elevation.none,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    marginBottom: spacing.md,
  },
  fieldLabel: {
    ...typography.labelMd,
    color: colors.primary,
    marginBottom: spacing.sm,
  },
  fieldLabelSpaced: {
    marginTop: spacing.lg,
  },
  currentValue: {
    ...typography.bodyMd,
    color: colors.textVariant,
    marginBottom: spacing.xs,
  },
  fieldInput: {
    ...typography.bodyLg,
    color: colors.text,
    padding: 0,
  },

  // Option cards
  card: {
    backgroundColor: colors.cardBackground,
    ...elevation.none,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    marginBottom: spacing.md,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
  },
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  optionLabel: {
    ...typography.bodyLg,
    color: colors.text,
  },

  // Password form
  passwordForm: {
    marginTop: spacing.xs,
  },
  divider: {
    height: 1,
    backgroundColor: colors.outlineVariant,
    marginVertical: spacing.md,
  },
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

  // Save
  saveButton: {
    marginTop: spacing.lg,
  },
});

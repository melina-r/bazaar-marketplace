import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { ProfileStackParamList } from '../navigation/types';
import { colors, typography, spacing, radius, elevation, components } from '../styles/theme';
import { useAuthStore } from '../store';
import { auth } from '../services/firebase';
import { signOut } from 'firebase/auth';

type Props = {
  navigation: StackNavigationProp<ProfileStackParamList, 'EditAccount'>;
};

export const EditAccountScreen = ({ navigation }: Props) => {
  const email = useAuthStore((s) => s.user?.email ?? '');
  const logout = useAuthStore((s) => s.logout);

  const [newEmail, setNewEmail] = useState(email);

  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const emailChanged = newEmail.trim() !== email && newEmail.trim() !== '';
  const passwordFilled = currentPassword.length > 0 && newPassword.length > 0 && confirmPassword.length > 0;
  const hasChanges = emailChanged || passwordFilled;

  const handleSaveChanges = () => {
    if (emailChanged) {
      // Dummy — wire up to auth when ready
    }
    if (passwordFilled) {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setIsChangingPassword(false);
    }
  };

  const handleTogglePassword = () => {
    if (isChangingPassword) {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    }
    setIsChangingPassword((v) => !v);
  };

  const handleLogout = () => {
    Alert.alert('Log out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: async () => {
        try {
          console.log('Signing out user: ', auth.currentUser?.email);
          await signOut(auth);
          console.log('User signed out');
        } catch (error) {
          console.error('Error signing out: ', error);
        }
      }},
    ]);
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete account',
      'This action is permanent and cannot be undone. All your data will be lost.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => {} },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Account</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">

        {/* ── Email ── */}
        <View style={styles.fieldCard}>
          <Text style={styles.fieldLabel}>EMAIL ADDRESS</Text>
          <TextInput
            style={styles.fieldInput}
            value={newEmail}
            onChangeText={setNewEmail}
            placeholder="your@email.com"
            placeholderTextColor={colors.textHint}
            keyboardType="email-address"
            autoCapitalize="none"
          />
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
                  onChangeText={setCurrentPassword}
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
                  onChangeText={setNewPassword}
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
                  onChangeText={setConfirmPassword}
                  placeholder="••••••••"
                  placeholderTextColor={colors.textHint}
                  secureTextEntry={!showConfirm}
                />
                <TouchableOpacity onPress={() => setShowConfirm((v) => !v)}>
                  <Text style={styles.eyeToggle}>{showConfirm ? 'Hide' : 'Show'}</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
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

        {/* ── Delete account ── */}
        <View style={[styles.card, styles.dangerCard]}>
          <TouchableOpacity style={styles.optionRow} onPress={handleDeleteAccount} activeOpacity={0.7}>
            <View style={styles.optionLeft}>
              <Ionicons name="trash-outline" size={20} color={colors.tertiary} />
              <Text style={[styles.optionLabel, styles.dangerLabel]}>Delete Account</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.tertiary} />
          </TouchableOpacity>
        </View>

        {/* ── Save Changes ── */}
        {hasChanges && (
          <TouchableOpacity
            style={[components.button.primaryYellow, styles.saveButton]}
            onPress={handleSaveChanges}
            activeOpacity={0.85}
          >
            <Text style={components.button.primaryText}>SAVE CHANGES</Text>
          </TouchableOpacity>
        )}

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
    ...typography.labelSm,
    color: colors.textHint,
    marginBottom: spacing.xs,
  },
  fieldLabelSpaced: {
    marginTop: spacing.lg,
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
  dangerCard: {
    borderColor: colors.tertiaryContainer,
    marginTop: spacing.lg,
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
  dangerLabel: {
    color: colors.tertiary,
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

  // Save
  saveButton: {
    marginTop: spacing.lg,
  },
});

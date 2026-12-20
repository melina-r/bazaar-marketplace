import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ProfileStackParamList } from '../../navigation/types';
import { colors, typography, spacing, radius, elevation, components } from '../../styles/theme';
import { useAuthStore } from '../../store/useAuthStore';
import { BazaarTextField, BazaarFormError } from '../../shared/components';
import { changePasswordSchema, type ChangePasswordFormValues } from '../../shared/forms';

type Props = {
  navigation: StackNavigationProp<ProfileStackParamList, 'ChangePassword'>;
};

export const ChangePasswordScreen = ({ navigation }: Props) => {
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const changePassword = useAuthStore((state) => state.changePassword);

  const form = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
    mode: 'onBlur',
  });

  const values = form.watch();
  const ready =
    values.currentPassword.length > 0 &&
    values.newPassword.length > 0 &&
    values.confirmPassword.length > 0;

  const onSubmit = async (v: ChangePasswordFormValues) => {
    setPasswordError(null);

    try {
      await changePassword(v.currentPassword, v.newPassword);
      Alert.alert('Success', 'Password updated successfully.');
      form.reset();
      navigation.goBack();
    } catch (error: unknown) {
      const err = error as { code?: string; message?: string };
      if (err?.code === 'auth/wrong-password') {
        setPasswordError('Current password is incorrect.');
      } else if (err?.code === 'auth/weak-password' || err?.code === 'auth/password-does-not-meet-requirements') {
        setPasswordError(
          'Password must be at least 6 characters long and include at least one uppercase letter, one lowercase letter, one number, and one special character.',
        );
      } else {
        setPasswordError(err?.message || 'Something went wrong. Please try again later.');
      }
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.pageTitle}>Change Password</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.pageSubtitle}>Keep your account secure</Text>

        <View style={styles.card}>
          <Controller
            control={form.control}
            name="currentPassword"
            render={({ field: { value, onChange, onBlur }, fieldState: { error } }) => (
              <BazaarTextField
                label="CURRENT PASSWORD"
                value={value}
                onChangeText={(text) => {
                  onChange(text);
                  setPasswordError(null);
                }}
                onBlur={onBlur}
                error={error?.message}
                secureToggle
              />
            )}
          />

          <Controller
            control={form.control}
            name="newPassword"
            render={({ field: { value, onChange, onBlur }, fieldState: { error } }) => (
              <BazaarTextField
                label="NEW PASSWORD"
                value={value}
                onChangeText={(text) => {
                  onChange(text);
                  setPasswordError(null);
                }}
                onBlur={onBlur}
                error={error?.message}
                secureToggle
                containerStyle={styles.fieldSpaced}
              />
            )}
          />

          <Controller
            control={form.control}
            name="confirmPassword"
            render={({ field: { value, onChange, onBlur }, fieldState: { error } }) => (
              <BazaarTextField
                label="CONFIRM NEW PASSWORD"
                value={value}
                onChangeText={(text) => {
                  onChange(text);
                  setPasswordError(null);
                }}
                onBlur={onBlur}
                error={error?.message}
                secureToggle
                containerStyle={styles.fieldSpaced}
              />
            )}
          />

          {passwordError ? <BazaarFormError message={passwordError} /> : null}
        </View>

        <TouchableOpacity
          style={[components.button.primaryYellow, styles.saveButton, !ready && styles.saveButtonDisabled]}
          onPress={() => void form.handleSubmit(onSubmit)()}
          activeOpacity={0.85}
          disabled={!ready}
        >
          <Text style={components.button.primaryText}>SAVE PASSWORD</Text>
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
  scroll: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxxl,
  },
  card: {
    backgroundColor: colors.cardBackground,
    ...elevation.none,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: radius.lg,
    padding: spacing.xl,
  },
  fieldSpaced: {
    marginTop: spacing.lg,
  },
  saveButton: {
    marginTop: spacing.lg,
  },
  saveButtonDisabled: {
    opacity: 0.5,
  },
});


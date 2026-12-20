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
import { changeEmailSchema, type ChangeEmailFormValues } from '../../shared/forms';

type Props = {
  navigation: StackNavigationProp<ProfileStackParamList, 'ChangeEmail'>;
};

export const ChangeEmailScreen = ({ navigation }: Props) => {
  const user = useAuthStore((state) => state.user);
  const email = user?.email || null;

  const [emailError, setEmailError] = useState<string | null>(null);
  const changeEmail = useAuthStore((state) => state.changeEmail);

  const form = useForm<ChangeEmailFormValues>({
    resolver: zodResolver(changeEmailSchema),
    defaultValues: { newEmail: '', currentPassword: '' },
    mode: 'onBlur',
  });

  const values = form.watch();
  const ready =
    values.newEmail.trim() !== '' &&
    values.newEmail.trim() !== email &&
    values.currentPassword.length > 0;

  const onSubmit = async (v: ChangeEmailFormValues) => {
    if (v.newEmail.trim() === email) {
      setEmailError('New email must be different from your current email.');
      return;
    }

    setEmailError(null);

    try {
      await changeEmail(v.newEmail.trim(), v.currentPassword);
      Alert.alert(
        'Verify your email',
        `A verification link was sent to ${v.newEmail.trim()}. Your email will update after you click it.`,
      );
      form.reset();
      navigation.goBack();
    } catch (error: unknown) {
      const err = error as { code?: string; message?: string };
      if (err?.code === 'auth/wrong-password') {
        setEmailError('Current password is incorrect.');
      } else if (err?.code === 'auth/email-already-in-use') {
        setEmailError('That email is already in use.');
      } else {
        setEmailError(err?.message || 'Something went wrong. Please try again later.');
      }
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.pageTitle}>Change Email</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.pageSubtitle}>Update the email used to sign in</Text>

        <View style={styles.card}>
          <Text style={styles.fieldLabel}>CURRENT EMAIL</Text>
          <Text style={styles.currentValue}>{email}</Text>

          <Controller
            control={form.control}
            name="newEmail"
            render={({ field: { value, onChange, onBlur }, fieldState: { error } }) => (
              <BazaarTextField
                label="NEW EMAIL"
                value={value}
                onChangeText={(text) => {
                  onChange(text);
                  setEmailError(null);
                }}
                onBlur={onBlur}
                error={error?.message}
                placeholder="new@email.com"
                keyboardType="email-address"
                autoCapitalize="none"
                containerStyle={styles.fieldSpaced}
              />
            )}
          />

          <Controller
            control={form.control}
            name="currentPassword"
            render={({ field: { value, onChange, onBlur }, fieldState: { error } }) => (
              <BazaarTextField
                label="CURRENT PASSWORD"
                value={value}
                onChangeText={(text) => {
                  onChange(text);
                  setEmailError(null);
                }}
                onBlur={onBlur}
                error={error?.message}
                secureToggle
                containerStyle={styles.fieldSpaced}
              />
            )}
          />

          {emailError ? <BazaarFormError message={emailError} /> : null}
        </View>

        <TouchableOpacity
          style={[components.button.primaryYellow, styles.saveButton, !ready && styles.saveButtonDisabled]}
          onPress={() => void form.handleSubmit(onSubmit)()}
          activeOpacity={0.85}
          disabled={!ready}
        >
          <Text style={components.button.primaryText}>SAVE EMAIL</Text>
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
  fieldLabel: {
    ...typography.labelMd,
    color: colors.primary,
    marginBottom: spacing.sm,
  },
  currentValue: {
    ...typography.bodyMd,
    color: colors.textVariant,
    marginBottom: spacing.xs,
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


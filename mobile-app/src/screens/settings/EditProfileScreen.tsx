import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Image,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ProfileStackParamList } from '../../navigation/types';
import { colors, typography, spacing, radius, elevation, components } from '../../styles/theme';
import { useProfileStore } from '../../features/profile/store/useProfileStore';
import {
  LoadingSpinner,
  ImagePickerSheet,
  BazaarTextField,
  BazaarFormError,
} from '../../shared/components';
import { editProfileSchema, formatIdentityInput, type EditProfileFormValues } from '../../shared/forms';

type Props = {
  navigation: StackNavigationProp<ProfileStackParamList, 'EditProfile'>;
};

const MIME_BY_EXT: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  heic: 'image/heic',
  heif: 'image/heif',
  gif: 'image/gif',
};

const inferImageMeta = (uri: string): { name: string; type: string } => {
  const ext = (uri.split('?')[0].split('.').pop() || 'jpg').toLowerCase();
  return {
    name: `profile.${ext}`,
    type: MIME_BY_EXT[ext] ?? 'image/jpeg',
  };
};

export const EditProfileScreen = ({ navigation }: Props) => {
  const { profile, isLoading, updateProfile } = useProfileStore();

  const [selectedImageUri, setSelectedImageUri] = useState<string | null>(null);
  const [imageLoadError, setImageLoadError] = useState(false);
  const [showImagePicker, setShowImagePicker] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    reset,
    watch,
    formState: { isSubmitting },
  } = useForm<EditProfileFormValues>({
    resolver: zodResolver(editProfileSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      location: '',
      dni: '',
      description: '',
    },
    mode: 'onBlur',
  });

  useEffect(() => {
    if (profile) {
      reset({
        firstName: profile.firstName ?? '',
        lastName: profile.lastName ?? '',
        location: profile.location ?? '',
        dni: profile.dni ?? '',
        description: profile.description ?? '',
      });
    }
  }, [profile, reset]);

  const firstName = watch('firstName');
  const lastName = watch('lastName');
  const initials = [firstName?.[0], lastName?.[0]].filter(Boolean).join('').toUpperCase();
  const serverImageUri = profile?.imageUri
    ? `${profile.imageUri}?v=${profile.updatedAt}`
    : null;
  const displayImageUri = selectedImageUri ?? serverImageUri ?? null;
  const showImage = !!displayImageUri && !imageLoadError;

  const handleImageSelected = (uri: string) => {
    setImageLoadError(false);
    setSaveError(null);
    setSelectedImageUri(uri);
  };

  const onSubmit = async (values: EditProfileFormValues) => {
    setSaveError(null);
    try {
      const params = {
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        location: values.location.trim(),
        dni: values.dni.trim(),
        description: values.description.trim(),
        ...(selectedImageUri ? { image: { uri: selectedImageUri, ...inferImageMeta(selectedImageUri) } } : {}),
      };
      await updateProfile(params);
      navigation.goBack();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not save changes.');
    }
  };

  if (isLoading) {
    return <LoadingSpinner />;
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.pageTitle}>Edit Profile</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.pageSubtitle}>Update your name, photo and location</Text>

        <View style={styles.avatarSection}>
          <TouchableOpacity onPress={() => setShowImagePicker(true)} activeOpacity={0.8}>
            <View style={styles.avatarCard}>
              <View style={styles.avatarCircle}>
                {showImage ? (
                  <Image
                    source={{ uri: displayImageUri! }}
                    style={styles.avatarImage}
                    onError={() => setImageLoadError(true)}
                  />
                ) : initials ? (
                  <Text style={styles.avatarInitials}>{initials}</Text>
                ) : (
                  <Ionicons name="person" size={40} color={colors.primary} />
                )}
              </View>
              <View style={styles.avatarBadge}>
                <Ionicons name="camera" size={13} color={colors.onPrimary} />
              </View>
            </View>
          </TouchableOpacity>
        </View>

        <ImagePickerSheet
          visible={showImagePicker}
          onClose={() => setShowImagePicker(false)}
          onImageSelected={handleImageSelected}
        />

        <Controller
          control={control}
          name="firstName"
          render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
            <BazaarTextField
              label="First Name"
              placeholder="Your first name"
              autoCapitalize="words"
              autoComplete="given-name"
              textContentType="givenName"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={error?.message}
              containerStyle={styles.field}
            />
          )}
        />

        <Controller
          control={control}
          name="lastName"
          render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
            <BazaarTextField
              label="Last Name"
              placeholder="Your last name"
              autoCapitalize="words"
              autoComplete="family-name"
              textContentType="familyName"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={error?.message}
              containerStyle={styles.field}
            />
          )}
        />

        <Controller
          control={control}
          name="location"
          render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
            <BazaarTextField
              label="Location"
              placeholder="City, Country"
              autoCapitalize="words"
              autoComplete="postal-address-locality"
              textContentType="addressCity"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={error?.message}
              containerStyle={styles.field}
            />
          )}
        />

        <Controller
          control={control}
          name="dni"
          render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
            <BazaarTextField
              label="ID / DNI"
              placeholder="7–8 digit DNI or passport"
              autoCapitalize="characters"
              autoCorrect={false}
              value={value}
              onChangeText={(text) => onChange(formatIdentityInput(text))}
              onBlur={onBlur}
              error={error?.message}
              hint="National ID: 7–8 digits. Passport: 6–20 letters/numbers."
              containerStyle={styles.field}
            />
          )}
        />

        <Controller
          control={control}
          name="description"
          render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
            <BazaarTextField
              label="About you"
              placeholder="Tell buyers about you and what you sell"
              multiline
              numberOfLines={4}
              maxLength={500}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={error?.message}
              hint="Shown on your public seller profile."
              containerStyle={styles.field}
            />
          )}
        />

        {saveError && <BazaarFormError message={saveError} />}

        <TouchableOpacity
          style={[components.button.primaryYellow, styles.saveButton, isSubmitting && styles.buttonDisabled]}
          onPress={handleSubmit(onSubmit)}
          activeOpacity={0.85}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator color={colors.onSecondary} />
          ) : (
            <Text style={components.button.primaryText}>SAVE CHANGES</Text>
          )}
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
  avatarSection: {
    alignItems: 'center',
    marginBottom: spacing.xxl,
  },
  avatarCard: {
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: colors.cardBackground,
    alignItems: 'center',
    justifyContent: 'center',
    ...elevation.sm,
  },
  avatarCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.cardBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImage: {
    width: 96,
    height: 96,
    borderRadius: 48,
  },
  avatarInitials: {
    ...typography.headlineMd,
    color: colors.primary,
  },
  avatarBadge: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 28,
    height: 28,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...elevation.sm,
  },
  scroll: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxxl,
  },
  field: {
    marginBottom: spacing.lg,
  },
  saveButton: {
    marginTop: spacing.md,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
});

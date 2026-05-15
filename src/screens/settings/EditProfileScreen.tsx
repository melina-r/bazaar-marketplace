import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { ProfileStackParamList } from '../../navigation/types';
import { colors, typography, spacing, radius, elevation, components } from '../../styles/theme';
import { useProfileStore } from '../../features/profile/store/useProfileStore';
import { LoadingSpinner, ImagePickerSheet } from '../../shared/components';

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

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [location, setLocation] = useState('');
  const [dni, setDni] = useState('');
  const [selectedImageUri, setSelectedImageUri] = useState<string | null>(null);
  const [imageLoadError, setImageLoadError] = useState(false);
  const [showImagePicker, setShowImagePicker] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ firstName?: string; lastName?: string; dni?: string }>({});

  useEffect(() => {
    if (profile) {
      setFirstName(profile.firstName ?? '');
      setLastName(profile.lastName ?? '');
      setLocation(profile.location ?? '');
      setDni(profile.dni ?? '');
    }
  }, [profile]);

  const initials = [firstName[0], lastName[0]].filter(Boolean).join('').toUpperCase();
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

  const validate = () => {
    const errors: { firstName?: string; lastName?: string; dni?: string } = {};
    const nameRegex = /^[a-zA-ZÀ-ÿ\s]+$/;
    const dniRegex = /^[a-zA-Z0-9]+$/;
    if (firstName && !nameRegex.test(firstName)) errors.firstName = 'Only letters and spaces allowed.';
    if (lastName && !nameRegex.test(lastName)) errors.lastName = 'Only letters and spaces allowed.';
    if (dni && !dniRegex.test(dni)) errors.dni = 'Only letters and numbers allowed.';
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setIsSaving(true);
    setSaveError(null);
    try {
      const params = {
        firstName,
        lastName,
        location,
        dni,
        ...(selectedImageUri ? { image: { uri: selectedImageUri, ...inferImageMeta(selectedImageUri) } } : {}),
      };
      await updateProfile(params);
      navigation.goBack();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not save changes.');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return <LoadingSpinner />;
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.pageTitle}>Edit Profile</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.pageSubtitle}>Update your name, photo and location</Text>
        {/* Avatar */}
        <View style={styles.avatarSection}>
          <TouchableOpacity
            onPress={() => setShowImagePicker(true)}
            activeOpacity={0.8}
          >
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

        {/* First Name */}
        <Text style={styles.label}>First Name</Text>
        <View style={styles.inputWrapper}>
          <TextInput
            style={styles.input}
            value={firstName}
            onChangeText={(v) => { setFirstName(v); setFieldErrors((e) => ({ ...e, firstName: undefined })); }}
            placeholder="Your first name"
            placeholderTextColor={colors.textHint}
          />
        </View>
        {fieldErrors.firstName && (
          <View style={components.error.banner}>
            <Text style={components.error.text}>{fieldErrors.firstName}</Text>
          </View>
        )}

        {/* Last Name */}
        <Text style={[styles.label, styles.labelSpaced]}>Last Name</Text>
        <View style={styles.inputWrapper}>
          <TextInput
            style={styles.input}
            value={lastName}
            onChangeText={(v) => { setLastName(v); setFieldErrors((e) => ({ ...e, lastName: undefined })); }}
            placeholder="Your last name"
            placeholderTextColor={colors.textHint}
          />
        </View>
        {fieldErrors.lastName && (
          <View style={components.error.banner}>
            <Text style={components.error.text}>{fieldErrors.lastName}</Text>
          </View>
        )}

        {/* Location */}
        <Text style={[styles.label, styles.labelSpaced]}>Location</Text>
        <View style={styles.inputWrapper}>
          <TextInput
            style={styles.input}
            value={location}
            onChangeText={setLocation}
            placeholder="City, Country"
            placeholderTextColor={colors.textHint}
          />
        </View>

        {/* DNI */}
        <Text style={[styles.label, styles.labelSpaced]}>ID / DNI</Text>
        <View style={styles.inputWrapper}>
          <TextInput
            style={styles.input}
            value={dni}
            onChangeText={(v) => { setDni(v); setFieldErrors((e) => ({ ...e, dni: undefined })); }}
            placeholder="Passport or national ID"
            placeholderTextColor={colors.textHint}
          />
        </View>
        {fieldErrors.dni && (
          <View style={components.error.banner}>
            <Text style={components.error.text}>{fieldErrors.dni}</Text>
          </View>
        )}

        {/* Save */}
        {saveError && (
          <View style={components.error.banner}>
            <Text style={components.error.text}>{saveError}</Text>
          </View>
        )}
        <TouchableOpacity
          style={[components.button.primaryYellow, styles.saveButton]}
          onPress={handleSave}
          activeOpacity={0.85}
          disabled={isSaving}
        >
          <Text style={components.button.primaryText}>{isSaving ? 'SAVING...' : 'SAVE CHANGES'}</Text>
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

  // Avatar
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
  updateLabel: {
    ...typography.labelSm,
    color: colors.primary,
    marginTop: spacing.sm,
    letterSpacing: 1.2,
  },

  // Scroll
  scroll: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxxl,
  },

  // Fields
  label: {
    ...typography.labelMd,
    color: colors.primary,
    marginBottom: spacing.sm,
  },
  labelSpaced: {
    marginTop: spacing.lg,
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
  // Save
  saveButton: {
    marginTop: spacing.xl,
  },
});

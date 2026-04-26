import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Image,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { ProfileStackParamList } from '../navigation/types';
import { colors, typography, spacing, radius, elevation, components } from '../styles/theme';
import { useProfileStore } from '../features/profile/store/useProfileStore';
import { LoadingSpinner, ImagePickerSheet } from '../shared/components';
import { uploadProfileImage } from '../features/profile/services/profileImageService';

type Props = {
  navigation: StackNavigationProp<ProfileStackParamList, 'EditProfile'>;
};

export const EditProfileScreen = ({ navigation }: Props) => {
  const { profile, isLoading, updateProfile } = useProfileStore();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [location, setLocation] = useState('');
  const [dni, setDni] = useState('');
  const [selectedImageUri, setSelectedImageUri] = useState<string | null>(null);
  const [imageLoadError, setImageLoadError] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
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
  const displayImageUri = selectedImageUri ?? profile?.imageUri ?? null;
  const showImage = !!displayImageUri && !imageLoadError;

  const handleImageSelected = async (uri: string) => {
    setIsUploadingImage(true);
    setImageLoadError(false);
    setSaveError(null);
    try {
      const uploadedUrl = await uploadProfileImage(uri);
      setSelectedImageUri(uploadedUrl);
    } catch (err) {
      console.error('[Profile] image upload failed:', err);
      setSaveError('Could not upload photo. Please try again.');
    } finally {
      setIsUploadingImage(false);
    }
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
      const params = { firstName, lastName, location, dni, ...(selectedImageUri ? { imageUri: selectedImageUri } : {}) };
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
        <Text style={styles.headerTitle}>Edit Profile</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {/* Avatar */}
        <View style={styles.avatarSection}>
          <TouchableOpacity
            onPress={() => setShowImagePicker(true)}
            activeOpacity={0.8}
            disabled={isUploadingImage}
          >
            <View style={styles.avatarCard}>
              <View style={styles.avatarCircle}>
                {isUploadingImage ? (
                  <ActivityIndicator size="large" color={colors.primary} />
                ) : showImage ? (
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
        <View style={styles.fieldCard}>
          <Text style={styles.fieldLabel}>FIRST NAME</Text>
          <TextInput
            style={styles.fieldInput}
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
        <View style={styles.fieldCard}>
          <Text style={styles.fieldLabel}>LAST NAME</Text>
          <TextInput
            style={styles.fieldInput}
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
        <View style={styles.fieldCard}>
          <Text style={styles.fieldLabel}>LOCATION</Text>
          <TextInput
            style={styles.fieldInput}
            value={location}
            onChangeText={setLocation}
            placeholder="City, Country"
            placeholderTextColor={colors.textHint}
          />
        </View>

        {/* DNI */}
        <View style={styles.fieldCard}>
          <Text style={styles.fieldLabel}>ID / DNI</Text>
          <TextInput
            style={styles.fieldInput}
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

  // Field cards — one per field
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
  fieldInput: {
    ...typography.bodyLg,
    color: colors.text,
    padding: 0,
  },
  // Save
  saveButton: {
    marginTop: spacing.xl,
  },
});

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { ProfileStackParamList } from '../navigation/types';
import { colors, typography, spacing, radius, elevation, components } from '../styles/theme';
import { useProfile } from '../features/profile/hooks/useProfile';
import { LoadingSpinner } from '../shared/components';

type Props = {
  navigation: StackNavigationProp<ProfileStackParamList, 'EditProfile'>;
};

export const EditProfileScreen = ({ navigation }: Props) => {
  const { profile, isLoading } = useProfile();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [location, setLocation] = useState('');

  useEffect(() => {
    if (profile) {
      setFirstName(profile.firstName ?? '');
      setLastName(profile.lastName ?? '');
      setLocation(profile.location ?? '');
    }
  }, [profile]);

  const initials = [firstName[0], lastName[0]].filter(Boolean).join('').toUpperCase();

  const handleSave = () => {
    navigation.goBack();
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
          <View style={styles.avatarCard}>
            <View style={styles.avatarCircle}>
              {initials ? (
                <Text style={styles.avatarInitials}>{initials}</Text>
              ) : (
                <Ionicons name="person" size={40} color={colors.primary} />
              )}
            </View>
            <View style={styles.avatarBadge}>
              <Ionicons name="camera" size={13} color={colors.onPrimary} />
            </View>
          </View>
        </View>

        {/* First Name */}
        <View style={styles.fieldCard}>
          <Text style={styles.fieldLabel}>FIRST NAME</Text>
          <TextInput
            style={styles.fieldInput}
            value={firstName}
            onChangeText={setFirstName}
            placeholder="Your first name"
            placeholderTextColor={colors.textHint}
          />
        </View>

        {/* Last Name */}
        <View style={styles.fieldCard}>
          <Text style={styles.fieldLabel}>LAST NAME</Text>
          <TextInput
            style={styles.fieldInput}
            value={lastName}
            onChangeText={setLastName}
            placeholder="Your last name"
            placeholderTextColor={colors.textHint}
          />
        </View>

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

        {/* Save */}
        <TouchableOpacity
          style={[components.button.primaryYellow, styles.saveButton]}
          onPress={handleSave}
          activeOpacity={0.85}
        >
          <Text style={components.button.primaryText}>SAVE CHANGES</Text>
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

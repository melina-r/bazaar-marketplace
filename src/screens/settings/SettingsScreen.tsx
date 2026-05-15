import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { ProfileStackParamList } from '../../navigation/types';
import { colors, typography, spacing, radius, elevation } from '../../styles/theme';
import { useAuthStore } from '../../store/useAuthStore';
import { useProfileStore } from '../../features/profile/store/useProfileStore';

type Props = {
  navigation: StackNavigationProp<ProfileStackParamList, 'Settings'>;
};

export const SettingsScreen = ({ navigation }: Props) => {
  const user = useAuthStore((state) => state.user);
  const email = user?.email || null;
  const profile = useProfileStore((state) => state.profile);

  const name = [profile?.firstName, profile?.lastName].filter(Boolean).join(' ') || '—';
  const initials = [profile?.firstName?.[0], profile?.lastName?.[0]].filter(Boolean).join('').toUpperCase();
  const [imageLoadError, setImageLoadError] = useState(false);
  const showImage = !!profile?.imageUri && !imageLoadError;

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.pageTitle}>Settings</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.pageSubtitle}>Update your profile and preferences</Text>

        {/* ── Information ── */}
        <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('EditProfile')} activeOpacity={0.7}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Information</Text>
            <Ionicons name="person-outline" size={20} color={colors.primary} />
          </View>
          <View style={styles.divider} />
          <View style={styles.profileRow}>
            <View style={styles.avatar}>
              {showImage ? (
                <Image
                  source={{ uri: `${profile!.imageUri}?v=${profile!.updatedAt}` }}
                  style={styles.avatarImage}
                  onError={() => setImageLoadError(true)}
                />
              ) : initials ? (
                <Text style={styles.avatarInitials}>{initials}</Text>
              ) : (
                <Ionicons name="person" size={20} color={colors.primary} />
              )}
            </View>
            <Text style={styles.profileName} numberOfLines={1}>
              {name}
            </Text>
          </View>
        </TouchableOpacity>

        {/* ── Account ── */}
        <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('EditAccount')} activeOpacity={0.7}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Account</Text>
            <Ionicons name="lock-closed-outline" size={20} color={colors.primary} />
          </View>
          <View style={styles.divider} />
          <Text style={styles.fieldLabel}>EMAIL ADDRESS</Text>
          <Text style={styles.fieldValue} numberOfLines={1}>{email || '—'}</Text>
        </TouchableOpacity>

        {/* ── Payments ── */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.unavailableCardTitle}>Payments</Text>
            <Ionicons name="wallet-outline" size={20} color={colors.textHint} />
          </View>
        </View>

        {/* ── Shipping ── */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.unavailableCardTitle}>Shipping</Text>
            <Ionicons name="car-outline" size={20} color={colors.textHint} />
          </View>
        </View>

        {/* ── Preferences ── */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.unavailableCardTitle}>Preferences</Text>
            <Ionicons name="settings-outline" size={20} color={colors.textHint} />
          </View>
        </View>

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

  // Cards
  card: {
    backgroundColor: colors.cardBackground,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.outlineVariant,
    ...elevation.none,
    padding: spacing.lg,
    marginBottom: spacing.sm,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: {
    ...typography.titleLg,
    color: colors.text,
  },
  unavailableCardTitle: {
    ...typography.titleLg,
    color: colors.textHint,
  },
  cardAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  divider: {
    height: 1,
    backgroundColor: colors.outlineVariant,
    marginVertical: spacing.md,
  },

  // Profile detail
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  avatarInitials: {
    ...typography.bodySm,
    color: colors.primary,
    fontFamily: 'Manrope-SemiBold',
  },
  profileName: {
    ...typography.bodyLg,
    color: colors.text,
    flex: 1,
  },

  // Account detail
  fieldLabel: {
    ...typography.labelSm,
    color: colors.textHint,
    marginBottom: spacing.xs,
  },
  fieldValue: {
    ...typography.bodyLg,
    color: colors.text,
  },
});

import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { ProfileStackParamList } from '../navigation/types';
import { colors, typography, spacing, radius, elevation } from '../styles/theme';
import { useAuthStore } from '../store';
import { auth } from '../services/firebase';
import { signOut } from 'firebase/auth';

type Props = {
  navigation: StackNavigationProp<ProfileStackParamList, 'Settings'>;
};

const DUMMY_NAME = 'Julianne Doe';
const DUMMY_INITIALS = 'JD';

export const SettingsScreen = ({ navigation }: Props) => {
  const email = useAuthStore((s) => s.user?.email ?? '');
  const handleLogout = async () => {
    // TODO: Add confirmation dialog before logging out
    try {
      console.log('Signing out user: ', auth.currentUser?.email);
      await signOut(auth);
      console.log('User signed out');
    } catch (error) {
      console.error('Error signing out: ', error);
    }
  };
    

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.pageTitle}>Settings</Text>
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
              <Text style={styles.avatarInitials}>{DUMMY_INITIALS}</Text>
            </View>
            <Text style={styles.profileName} numberOfLines={1}>
              {DUMMY_NAME}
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

        {/* ── LogOut ── */}
        <TouchableOpacity style={styles.card} onPress={() => handleLogout()} activeOpacity={0.7}>
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.unavailableCardTitle}>Log Out</Text>
              <Ionicons name="log-out-outline" size={20} color={colors.textHint} />
            </View>
          </View>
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
    paddingVertical: spacing.md,
  },
  backButton: {
    padding: spacing.xs,
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    ...typography.titleMd,
    color: colors.primary,
    letterSpacing: 2,
  },
  headerSpacer: {
    width: 32,
  },

  // Scroll
  scroll: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxxl,
  },
  pageTitle: {
    ...typography.headlineMd,
    color: colors.primary,
    marginBottom: spacing.xs,
  },
  pageSubtitle: {
    ...typography.bodyMd,
    color: colors.textVariant,
    marginBottom: spacing.xl,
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

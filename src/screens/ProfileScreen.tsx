import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { StackNavigationProp } from '@react-navigation/stack';
import { colors, typography, spacing, radius, elevation } from '../styles/theme';
import { ProfileStackParamList } from '../navigation/types';
import { auth } from '../services/firebase';
import { signOut } from 'firebase/auth';
import { api } from '../services/api';

type Props = {
  navigation: StackNavigationProp<ProfileStackParamList, 'Profile'>;
};

type MenuItem = {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  iconBg: string;
  iconColor: string;
  label: string;
  subtitle: string;
  onPress: () => void;
};

export const ProfileScreen = ({ navigation }: Props) => {
  const userId = auth.currentUser?.uid;
  const userData = api.get(`/profile/${userId}`);

  // TODO: check format of userData response and extract name, username, etc.
  const DUMMY_NAME = 'Julianne Doe'; // Replace with userData.name
  const DUMMY_HANDLE = 'julianne.doe'; // Replace with userData.username
  const DUMMY_INITIALS = 'JD'; // Replace with logic to extract initials from userData.name

  const menuItems: MenuItem[] = [
    {
      icon: 'bag',
      iconBg: colors.primaryContainer,
      iconColor: colors.primary,
      label: 'My Orders',
      subtitle: '0 Active Shipments',
      onPress: () => {},
    },
    {
      icon: 'heart',
      iconBg: colors.tertiaryContainer,
      iconColor: colors.tertiary,
      label: 'Wishlist',
      subtitle: 'All items saved',
      onPress: () => {},
    },
    {
      icon: 'star',
      iconBg: colors.secondaryContainer,
      iconColor: colors.secondary,
      label: 'Reviews',
      subtitle: 'Top 0% Reviewer',
      onPress: () => {},
    },
    {
      icon: 'settings',
      iconBg: colors.primaryContainer,
      iconColor: colors.primary,
      label: 'Settings',
      subtitle: 'Account & Privacy',
      onPress: () => navigation.navigate('Settings'),
    },
    {
      icon: 'storefront',
      iconBg: colors.tertiaryContainer,
      iconColor: colors.tertiary,
      label: 'Seller Dashboard',
      subtitle: 'Stock and sales configuration',
      onPress: () => {},
    },
  ];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} style={styles.scroll}>

        {/* ── Hero ── */}
        <View style={styles.hero}>
          <View style={styles.avatarCard}>
            <View style={styles.avatarCircle}>
              <Text style={styles.avatarInitials}>{DUMMY_INITIALS}</Text>
            </View>
          </View>

          <Text style={styles.heroName}>{DUMMY_NAME}</Text>
          <Text style={styles.heroHandle}>@{DUMMY_HANDLE}</Text>
        </View>

        <View style={styles.content}>

          {/* ── Menu items ── */}
          {menuItems.map((item) => (
            <TouchableOpacity
              key={item.label}
              style={styles.menuItem}
              onPress={item.onPress}
              activeOpacity={0.7}
            >
              <View style={[styles.menuIconContainer, { backgroundColor: item.iconBg }]}>
                <Ionicons name={item.icon} size={20} color={item.iconColor} />
              </View>
              <View style={styles.menuText}>
                <Text style={styles.menuLabel}>{item.label}</Text>
                <Text style={styles.menuSubtitle}>{item.subtitle}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textHint} />
            </TouchableOpacity>
          ))}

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
  scroll: {
    backgroundColor: colors.primary,
  },

  // Hero
  hero: {
    backgroundColor: colors.primary,
    alignItems: 'center',
    paddingBottom: spacing.xxxl,
    paddingTop: spacing.xxxl,
  },
  avatarCard: {
    width: 103,
    height: 103,
    borderRadius: 56,
    backgroundColor: colors.cardBackground,
    alignItems: 'center',
    justifyContent: 'center',
    ...elevation.md,
    marginBottom: spacing.md,
  },
  avatarCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.onPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    ...typography.headlineSm,
    color: colors.primary,
  },
  heroName: {
    ...typography.headlineSm,
    color: colors.onPrimary,
    marginBottom: spacing.xs,
  },
  heroHandle: {
    ...typography.bodyMd,
    color: colors.primaryFixed,
  },

  // Content area (white)
  content: {
    backgroundColor: colors.mainBackground,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xxxl,
    minHeight: 555,
  },

  // Menu items
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardBackground,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.sm,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    ...elevation.none,
  },
  menuIconContainer: {
    width: 40,
    height: 40,
    borderRadius: radius.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuText: {
    flex: 1,
  },
  menuLabel: {
    ...typography.titleMd,
    color: colors.text,
  },
  menuSubtitle: {
    ...typography.bodyMd,
    color: colors.textVariant,
    marginTop: 2,
  },

});

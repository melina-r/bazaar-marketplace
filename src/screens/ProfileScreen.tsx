import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { StackNavigationProp } from '@react-navigation/stack';
import { colors, typography, spacing, radius, elevation, components } from '../styles/theme';
import { ProfileStackParamList } from '../navigation/types';
import { useProfileStore } from '../features/profile/store/useProfileStore';
import { LoadingSpinner } from '../shared/components';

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

const getInitials = (firstName: string, lastName: string) => {
  return [firstName[0], lastName[0]].filter(Boolean).join('').toUpperCase() || '?';
};

export const ProfileScreen = ({ navigation }: Props) => {
  const { profile, isLoading, error, fetchProfile } = useProfileStore();
  const [imageLoadError, setImageLoadError] = useState(false);

  useEffect(() => {
    fetchProfile();
  }, []);

  useEffect(() => {
    setImageLoadError(false);
  }, [profile?.imageUri]);

  if (isLoading) {
    return <LoadingSpinner />;
  }

  const name = [profile?.firstName, profile?.lastName].filter(Boolean).join(' ').trim() || 'Unknown User';
  const handle = profile?.username?.trim() || '';
  const initials = getInitials(profile?.firstName ?? '', profile?.lastName ?? '');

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
      onPress: () => navigation.getParent()?.navigate('WishlistStack' as never),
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
      onPress: () => navigation.navigate('SellerDashboard'),
    },
  ];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} style={styles.scroll}>
        {error ? (
          <View style={components.error.banner}>
            <Text style={components.error.text}>{error}</Text>
          </View>
        ) : null}

        {/* ── Hero ── */}
        <View style={styles.hero}>
          <View style={styles.avatarCard}>
            <View style={styles.avatarCircle}>
              {profile?.imageUri && !imageLoadError ? (
                <Image
                  source={{ uri: `${profile.imageUri}?v=${profile.updatedAt}` }}
                  style={styles.avatarImage}
                  onError={() => setImageLoadError(true)}
                />
              ) : (
                <Text style={styles.avatarInitials}>{initials}</Text>
              )}
            </View>
          </View>

          <Text style={styles.heroName}>{name}</Text>
          {handle ? <Text style={styles.heroHandle}>@{handle}</Text> : null}
        </View>

        <View style={styles.content}>

          {/* ── User info ── */}
          {profile?.location ? (
            <View style={styles.infoRow}>
              <Ionicons name="location-outline" size={16} color={colors.textVariant} />
              <Text style={styles.infoText}>{profile.location}</Text>
            </View>
          ) : null}
          {profile?.dni ? (
            <View style={styles.infoRow}>
              <Ionicons name="card-outline" size={16} color={colors.textVariant} />
              <Text style={styles.infoText}>DNI: {profile.dni}</Text>
            </View>
          ) : null}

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
  avatarImage: {
    width: 96,
    height: 96,
    borderRadius: 48,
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
  heroEmail: {
    ...typography.bodySm,
    color: colors.primaryFixed,
    marginTop: spacing.xs,
    opacity: 0.8,
  },

  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  infoText: {
    ...typography.bodyMd,
    color: colors.textVariant,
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

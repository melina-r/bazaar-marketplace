import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Image,
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { StackNavigationProp } from '@react-navigation/stack';
import { colors, typography, spacing, radius, elevation, components } from '../styles/theme';
import { ProfileStackParamList } from '../navigation/types';
import { useProfileStore } from '../features/profile/store/useProfileStore';
import { useAuthStore } from '../store/useAuthStore';
import { useAppModeStore } from '../store/useAppModeStore';
import { useConfirmLogout } from '../features/auth/useConfirmLogout';
import { useNotificationPreferences } from '../features/notifications/useNotificationPreferences';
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
  const email = useAuthStore((state) => state.user?.email);
  const requestTourReplay = useAppModeStore((s) => s.requestTourReplay);
  const confirmLogout = useConfirmLogout();
  
  const { enabled: notificationsEnabled, toggle: toggleNotifications } = useNotificationPreferences();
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
  const hasPersonalDetails = Boolean(profile?.location || profile?.dni);

  const menuItems: MenuItem[] = [
    {
      icon: 'person-outline',
      iconBg: colors.primaryContainer,
      iconColor: colors.primary,
      label: 'Personal information',
      subtitle: 'Name, photo, location and ID',
      onPress: () => navigation.navigate('EditProfile'),
    },
    {
      icon: 'lock-closed-outline',
      iconBg: colors.secondaryContainer,
      iconColor: colors.secondary,
      label: 'Account & security',
      subtitle: email ?? 'Email and password',
      onPress: () => navigation.navigate('EditAccount'),
    },
    {
      icon: 'compass-outline',
      iconBg: colors.tertiaryContainer,
      iconColor: colors.tertiary,
      label: 'App tour',
      subtitle: 'Replay the buyer + seller walkthrough',
      onPress: requestTourReplay,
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
          {hasPersonalDetails ? (
            <View style={styles.detailsCard}>
              {profile?.location ? (
                <View style={[styles.detailBlock, profile?.dni ? styles.detailBlockWithDivider : null]}>
                  <View style={styles.detailIconBox}>
                    <Ionicons name="location-outline" size={18} color={colors.primary} />
                  </View>
                  <View style={styles.detailText}>
                    <Text style={styles.detailLabel}>Location</Text>
                    <Text style={styles.detailValue} numberOfLines={2}>
                      {profile.location}
                    </Text>
                  </View>
                </View>
              ) : null}
              {profile?.dni ? (
                <View style={styles.detailBlock}>
                  <View style={styles.detailIconBox}>
                    <Ionicons name="card-outline" size={18} color={colors.primary} />
                  </View>
                  <View style={styles.detailText}>
                    <Text style={styles.detailLabel}>National ID</Text>
                    <Text style={styles.detailValue}>{profile.dni}</Text>
                  </View>
                </View>
              ) : null}
            </View>
          ) : null}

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
                <Text style={styles.menuSubtitle} numberOfLines={1}>
                  {item.subtitle}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textHint} />
            </TouchableOpacity>
          ))}

          <View style={styles.menuItem}>
            <View style={[styles.menuIconContainer, { backgroundColor: colors.primaryContainer }]}>
              <Ionicons name="notifications-outline" size={20} color={colors.primary} />
            </View>
            <View style={styles.menuText}>
              <Text style={styles.menuLabel}>Notifications</Text>
              <Text style={styles.menuSubtitle} numberOfLines={1}>
                Order updates and alerts
              </Text>
            </View>
            <Switch
              value={notificationsEnabled}
              onValueChange={toggleNotifications}
              trackColor={{ false: colors.outlineVariant, true: colors.primary }}
              thumbColor={colors.cardBackground}
            />
          </View>

          <View style={styles.logoutSection}>
            <View style={styles.menuSeparator} />

            <TouchableOpacity
              style={styles.logoutButton}
              onPress={confirmLogout}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Log out"
            >
              <Ionicons name="log-out-outline" size={18} color={colors.tertiary} />
              <Text style={styles.logoutButtonText}>Log out</Text>
            </TouchableOpacity>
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
  scroll: {
    backgroundColor: colors.primary,
  },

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

  content: {
    backgroundColor: colors.mainBackground,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xxxl,
    minHeight: 555,
  },

  detailsCard: {
    flexDirection: 'row',
    backgroundColor: colors.cardBackground,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    marginBottom: spacing.lg,
    overflow: 'hidden',
  },
  detailBlock: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    padding: spacing.lg,
  },
  detailBlockWithDivider: {
    borderRightWidth: 1,
    borderRightColor: colors.outlineVariant,
  },
  detailIconBox: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    backgroundColor: colors.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailText: {
    flex: 1,
  },
  detailLabel: {
    ...typography.labelSm,
    color: colors.textHint,
    marginBottom: 2,
  },
  detailValue: {
    ...typography.titleMd,
    color: colors.text,
  },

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

  menuSeparator: {
    height: 1,
    backgroundColor: colors.outlineVariant,
    marginBottom: spacing.lg,
  },
  logoutSection: {
    marginTop: spacing.sm,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.tertiary,
    backgroundColor: colors.tertiaryContainer,
  },
  logoutButtonText: {
    ...typography.labelMd,
    color: colors.tertiary,
  },
});

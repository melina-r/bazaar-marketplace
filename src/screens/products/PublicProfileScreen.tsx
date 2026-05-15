import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { RouteProp } from '@react-navigation/native';
import { colors, typography, spacing } from '../../styles/theme';
import { HomeStackParamList } from '../../navigation/types';
import { PublicProfile } from '../../features/profile/types';
import { getPublicProfile } from '../../features/profile/services/profileService';

type Props = {
  navigation: { goBack: () => void };
  route: RouteProp<HomeStackParamList, 'PublicProfile'>;
};

export const PublicProfileScreen = ({ navigation, route }: Props) => {
  const { userProfileId } = route.params;
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(false);
    getPublicProfile(userProfileId)
      .then((p) => { if (!cancelled) { setProfile(p); setLoading(false); } })
      .catch(() => { if (!cancelled) { setError(true); setLoading(false); } });
    return () => { cancelled = true; };
  }, [userProfileId]);

  const fullName = profile
    ? [profile.firstName, profile.lastName].filter(Boolean).join(' ')
    : '';

  const sinceDate = profile?.since
    ? new Date(profile.since).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : '—';

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.pageTitle}>Seller Profile</Text>
      </View>

      {loading && (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      )}

      {!loading && error && (
        <View style={styles.centered}>
          <Text style={styles.errorText}>Could not load seller profile.</Text>
        </View>
      )}

      {!loading && !error && profile && (
        <View style={styles.content}>
          <View style={styles.avatarWrap}>
            {profile.imageUri ? (
              <Image source={{ uri: profile.imageUri }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Ionicons name="person" size={48} color={colors.textVariant} />
              </View>
            )}
          </View>

          <Text style={styles.fullName}>{fullName || profile.username}</Text>
          <Text style={styles.username}>@{profile.username}</Text>

          <View style={styles.cardsColumn}>
            <View style={styles.card}>
              <Text style={styles.cardLabel}>MEMBERSHIP</Text>
              <Text style={styles.cardValue}>Since {sinceDate}</Text>
            </View>
            <View style={styles.separator} />
            <View style={styles.card}>
              <Text style={styles.cardLabel}>TRANSACTIONS</Text>
              <Text style={styles.cardValue}>1.2k Sales</Text>
            </View>
            <View style={styles.separator} />
            <TouchableOpacity style={styles.card} activeOpacity={0.7}>
              <Text style={styles.cardLabel}>REVIEWS</Text>
              <View style={styles.ratingRow}>
                <Ionicons name="star" size={15} color={colors.secondary} />
                <Text style={styles.cardValue}>4.9 Raiting</Text>
              </View>
            </TouchableOpacity>
            <View style={styles.separator} />
            <TouchableOpacity style={styles.card} activeOpacity={0.7}>
              <Text style={styles.cardLabel}>LISTINGS</Text>
              <Text style={styles.cardValue}>18 Products</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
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
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  backButton: {
    padding: spacing.xs,
  },
  pageTitle: {
    ...typography.headlineSm,
    color: colors.primary,
    marginLeft: spacing.md,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    ...typography.bodyMd,
    color: colors.textVariant,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    paddingTop: spacing.xxxl,
    paddingHorizontal: spacing.xl,
    gap: spacing.sm,
  },
  avatarWrap: {
    marginBottom: spacing.md,
  },
  avatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
  },
  avatarPlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.imageBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullName: {
    ...typography.headlineLg,
    color: colors.primary,
    textAlign: 'center',
  },
  username: {
    ...typography.bodyMd,
    color: colors.textVariant,
  },
  cardsColumn: {
    alignSelf: 'stretch',
    gap: spacing.sm,
    marginTop: spacing.xl,
    marginHorizontal: spacing.xxl,
  },
  separator: {
    height: 1,
  },
  card: {
    backgroundColor: colors.cardBackground,
    borderRadius: 12,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md ,
    flexDirection: 'column',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardLabel: {
    ...typography.labelMd,
    color: colors.primary,
  },
  cardValue: {
    ...typography.titleMd,
    color: colors.textVariant,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
});

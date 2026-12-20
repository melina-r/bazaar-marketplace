import React, { useEffect } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { colors, typography, spacing, radius, elevation } from '../../styles/theme';
import { AppStackParamList, SellerTabParamList } from '../../navigation/types';
import { useSellerListingsStore } from '../../features/seller/store/useSellerListingsStore';
import { useProfileStore } from '../../features/profile/store/useProfileStore';
import { useFulfillmentStore } from '../../features/orders/store/useSellerSalesHistoryStore';

type Props = {
  navigation: BottomTabNavigationProp<SellerTabParamList, 'DashboardTab'>;
};

export const SellerDashboardScreen = ({ navigation }: Props) => {
  const listings = useSellerListingsStore((s) => s.listings);
  const isLoading = useSellerListingsStore((s) => s.isLoading);
  const fetchMyListings = useSellerListingsStore((s) => s.fetchMyListings);

  const totalOrders = useFulfillmentStore((s) => s.totalOrders);
  const pendingOrders = useFulfillmentStore((s) => s.pendingOrders);
  const revenue = useFulfillmentStore((s) => s.revenue);
  const fetchFulfillments = useFulfillmentStore((s) => s.fetchFulfillments);

  const profileId = useProfileStore((s) => s.id);
  const profile = useProfileStore((s) => s.profile);
  const fetchProfile = useProfileStore((s) => s.fetchProfile);

  useEffect(() => {
    fetchMyListings();
    fetchFulfillments({ pageSize: 200 });
    if (!profile) fetchProfile();
  }, []);

  const fullName = profile
    ? [profile.firstName, profile.lastName].filter(Boolean).join(' ')
    : '';
const activeListings = listings.filter((l) => l.status === 'active').length;
  const outOfStock = listings.filter((l) => l.stockStatus === 'out_of_stock').length;
  const pausedListings = listings.filter((l) => l.status === 'paused').length;
  const blockedListings = listings.filter((l) => l.status === 'blocked').length;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={() => {
              void fetchMyListings({ force: true });
              void fetchFulfillments({ pageSize: 200 }, { force: true });
            }}
            tintColor={colors.primary}
          />
        }
      >

        {/* ── Header ── */}
        <View style={styles.header}>
          <View style={styles.modePill}>
            <Ionicons name="storefront" size={12} color={colors.onPrimary} />
            <Text style={styles.modePillText}>Seller mode</Text>
          </View>
          <Text style={styles.pageTitle}>Store Overview</Text>
        </View>
        <Text style={styles.pageSubtitle}>Your store at a glance</Text>

        {/* ── Stats row: orders + sales side by side ── */}
        <View style={styles.statsRow}>
          {/* Orders card */}
          <View style={[styles.statCard, styles.ordersCard]}>
            <View style={styles.statCardHeader}>
              <View style={styles.statIconWrap}>
                <Ionicons name="bag-outline" size={18} color={colors.onTertiary} />
              </View>
              <Text style={styles.statLabelOnTertiary}>ORDERS</Text>
            </View>
            <Text style={styles.statValueOnTertiary}>{totalOrders}</Text>
            <Text style={styles.statSubOnTertiary}>{pendingOrders} pending ship</Text>
          </View>

          {/* Sales card */}
          <View style={[styles.statCard, styles.salesCard]}>
            <View style={styles.statCardHeader}>
              <View style={styles.statIconWrap}>
                <Ionicons name="cash-outline" size={18} color={colors.primaryFixed} />
              </View>
              <Text style={styles.statLabelOnPrimary}>SALES</Text>
            </View>
            <Text style={styles.statValueOnPrimary}>${revenue.toFixed(2)}</Text>
            <Text style={styles.statSubOnPrimary}>confirmed sales</Text>
          </View>
        </View>

        {/* Listings card (full width) */}
        <View style={styles.listingsCard}>
          <View style={styles.listingsInner}>
            {/* Left: listed products */}
            <View style={styles.listingsLeft}>
              <View style={styles.listingsCardHeader}>
                <Ionicons name="archive" size={16} color={colors.onSecondary} />
                <Text style={styles.listingsCardTitle}>PRODUCTS</Text>
              </View>
              <Text style={styles.listingsValue}>{activeListings}</Text>
              <Text style={styles.listingsSubLabel}>listed</Text>
            </View>

            <View style={styles.listingsSummarySeparator} />

            {/* Right: unlisted breakdown */}
            <View style={styles.listingsRight}>
              <View style={styles.listingsStatusRow}>
                <Text style={styles.listingsStatusCount}>{outOfStock}</Text>
                <Text style={styles.listingsStatusLabel}>out of stock</Text>
              </View>
              <View style={styles.listingsStatusRow}>
                <Text style={styles.listingsStatusCount}>{pausedListings}</Text>
                <Text style={styles.listingsStatusLabel}>paused</Text>
              </View>
              <View style={styles.listingsStatusRow}>
                <Text style={styles.listingsStatusCount}>{blockedListings}</Text>
                <Text style={styles.listingsStatusLabel}>blocked</Text>
              </View>
            </View>
          </View>
        </View>

        {/* ── Public Profile ── */}
        <Text style={styles.sectionTitle}>Public Profile</Text>

        <View style={styles.profileCard}>
          <View style={styles.profileRow}>
            {profile?.imageUri ? (
              <Image source={{ uri: profile.imageUri }} style={styles.profileAvatar} />
            ) : (
              <View style={styles.profileAvatarPlaceholder}>
                <Ionicons name="person" size={32} color={colors.textVariant} />
              </View>
            )}
            <View style={styles.profileInfo}>
              <Text style={styles.profileName} numberOfLines={1}>
                {fullName || profile?.username || '—'}
              </Text>
              {profile?.username ? (
                <Text style={styles.profileUsername}>@{profile.username}</Text>
              ) : null}
            </View>
          </View>

          <View style={styles.profileDivider} />

          <View style={styles.profileActions}>
            <TouchableOpacity
              style={[styles.profileActionBtn, styles.profileActionBtnOutline]}
              activeOpacity={0.7}
              onPress={() =>
                profileId &&
                navigation
                  .getParent<NativeStackNavigationProp<AppStackParamList>>()
                  ?.navigate('PublicProfile', { userProfileId: String(profileId) })
              }
            >
              <Ionicons name="eye-outline" size={16} color={colors.primary} />
              <Text style={styles.profileActionBtnOutlineText}>Preview</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.profileActionBtn, styles.profileActionBtnFilled]}
              activeOpacity={0.7}
              onPress={() => navigation.navigate('AccountTab', { screen: 'EditProfile' })}
            >
              <Ionicons name="pencil-outline" size={16} color={colors.onPrimary} />
              <Text style={styles.profileActionBtnFilledText}>Edit</Text>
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
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxxl,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.md,
  },
  modePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.primary,
    borderRadius: radius.full,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
  },
  modePillText: {
    ...typography.labelSm,
    color: colors.onPrimary,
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
  backButton: {
    padding: spacing.xs,
  },
  avatarCircle: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Stats
  statsRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  statCard: {
    flex: 1,
    borderRadius: radius.xl,
    padding: spacing.lg,
    ...elevation.sm,
  },
  ordersCard: {
    backgroundColor: colors.tertiary,
  },
  salesCard: {
    backgroundColor: colors.primary,
  },
  listingsCard: {
    backgroundColor: colors.secondary,
    borderRadius: radius.xl,
    padding: spacing.lg,
    marginBottom: spacing.xl,
    ...elevation.sm,
  },
  statCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  statIconWrap: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statLabelOnPrimary: {
    ...typography.labelSm,
    color: colors.onPrimary,
  },
  statLabelOnSecondary: {
    ...typography.labelSm,
    color: colors.onSecondary,
  },
  statLabelOnTertiary: {
    ...typography.labelSm,
    color: colors.onTertiary,
  },
  statValueOnPrimary: {
    ...typography.headlineMd,
    color: colors.onPrimary,
    marginBottom: spacing.xs,
  },
  statValueOnTertiary: {
    ...typography.headlineMd,
    color: colors.onTertiary,
    marginBottom: spacing.xs,
  },
  statSubOnPrimary: {
    ...typography.bodySm,
    color: colors.primaryFixed,
  },
  statSubOnSecondary: {
    ...typography.bodySm,
    color: colors.onSecondary,
    opacity: 0.8,
  },
  statSubOnTertiary: {
    ...typography.bodySm,
    color: colors.onTertiary,
  },
  listingsCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.xs,
  },
  listingsInner: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  listingsLeft: {
    flex: 1,
    paddingRight: spacing.lg,
  },
  listingsRight: {
    flex: 1,
    paddingLeft: spacing.lg,
    gap: spacing.sm,
  },
  listingsCardTitle: {
    ...typography.labelSm,
    color: colors.onSecondary,
    marginBottom: spacing.xs,
  },
  listingsValue: {
    ...typography.displaySm,
    color: colors.onSecondary,
    marginBottom: 2,
  },
  listingsSubLabel: {
    ...typography.bodySm,
    color: colors.onSecondary,
    opacity: 0.75,
  },
  listingsSummarySeparator: {
    width: 1,
    alignSelf: 'stretch',
    backgroundColor: colors.onSecondary,
    opacity: 0.2,
  },
  listingsStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  listingsStatusCount: {
    ...typography.titleSm,
    color: colors.onSecondary,
    minWidth: 24,
    textAlign: 'right',
  },
  listingsStatusLabel: {
    ...typography.bodySm,
    color: colors.onSecondary,
    opacity: 0.8,
  },

  // Public Profile
  sectionTitle: {
    ...typography.headlineSm,
    color: colors.text,
    marginBottom: spacing.lg,
  },
  profileCard: {
    backgroundColor: colors.cardBackground,
    borderRadius: radius.xl,
    padding: spacing.lg,
    ...elevation.sm,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  profileAvatar: {
    width: 64,
    height: 64,
    borderRadius: radius.full,
    flexShrink: 0,
  },
  profileAvatarPlaceholder: {
    width: 64,
    height: 64,
    borderRadius: radius.full,
    backgroundColor: colors.imageBackground,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  profileInfo: {
    flex: 1,
    gap: spacing.xs,
  },
  profileName: {
    ...typography.titleMd,
    color: colors.text,
  },
  profileUsername: {
    ...typography.bodySm,
    color: colors.textVariant,
  },
  profileSince: {
    ...typography.labelSm,
    color: colors.textHint,
  },
  profileDivider: {
    height: 1,
    backgroundColor: colors.outline,
    marginVertical: spacing.md,
  },
  profileActions: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  profileActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
  },
  profileActionBtnOutline: {
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  profileActionBtnFilled: {
    backgroundColor: colors.primary,
  },
  profileActionBtnOutlineText: {
    ...typography.titleSm,
    color: colors.primary,
  },
  profileActionBtnFilledText: {
    ...typography.titleSm,
    color: colors.onPrimary,
  },
});

import React, { useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, radius, elevation } from '../../styles/theme';
import { StackNavigationProp } from '@react-navigation/stack';
import { ProfileStackParamList } from '../../navigation/types';
import { useSellerListingsStore } from '../../features/seller/store/useSellerListingsStore';

type Props = {
  navigation: StackNavigationProp<ProfileStackParamList, 'SellerDashboard'>;
};

// TODO: Pending backend integration, these are all hardcoded for now
const ACTIVITY_ITEMS = [
  {
    icon: 'cart' as const,
    iconBg: colors.primaryContainer,
    iconColor: colors.primary,
    title: 'New order received!',
    subtitle: 'Order #9421 for 2x Bamboo Bowls',
    time: '2 MINS AGO',
    titleColor: colors.text,
  },
  {
    icon: 'star' as const,
    iconBg: colors.secondaryContainer,
    iconColor: colors.secondary,
    title: 'New 5-star review',
    subtitle: '"Love the quality of the mug!" - Sarah',
    time: '1 HOUR AGO',
    titleColor: colors.text,
  },
  {
    icon: 'warning' as const,
    iconBg: colors.tertiaryContainer,
    iconColor: colors.tertiary,
    title: 'Low stock alert',
    subtitle: 'Hand-woven Coasters: only 2 left',
    time: '4 HOURS AGO',
    titleColor: colors.tertiary,
  },
];

export const SellerDashboardScreen = ({ navigation }: Props) => {
  const listings = useSellerListingsStore((s) => s.listings);
  const fetchMyListings = useSellerListingsStore((s) => s.fetchMyListings);

  useEffect(() => {
    fetchMyListings();
  }, []);

  const totalListings = listings.length;
  const awaitingStock = listings.filter((l) => l.stockStatus === 'out_of_stock').length;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        {/* ── Header ── */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton} activeOpacity={0.7}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.pageTitle}>Store Overview</Text>
        </View>
        <Text style={styles.pageSubtitle}>Your store at a glance</Text>

        {/* ── Stats row ── */}
        <View style={styles.statsRow}>
          {/* Sales card */}
          <View style={[styles.statCard, styles.salesCard]}>
            <View style={styles.statCardHeader}>
              <View style={styles.salesIconWrap}>
                <Ionicons name="cash-outline" size={18} color={colors.primaryFixed} />
              </View>
              <Text style={styles.statLabelOnPrimary}>SALES</Text>
            </View>
            <Text style={styles.statValueOnPrimary}>$4,280</Text>
            <Text style={styles.statSubOnPrimary}>+12% this week</Text>
          </View>

          {/* Listings card */}
          <TouchableOpacity
            style={[styles.statCard, styles.listingsCard]}
            onPress={() => navigation.navigate('SellerListings')}
            activeOpacity={0.8}
          >
            <View style={styles.statCardHeader}>
              <View style={styles.listingsIconWrap}>
                <Ionicons name="archive" size={18} color={colors.onSecondary} />
              </View>
              <Text style={styles.statLabelOnSecondary}>LISTINGS</Text>
            </View>
            <Text style={styles.statValueOnSecondary}>{totalListings}</Text>
            <Text style={styles.statSubOnSecondary}>
              {awaitingStock > 0 ? `${awaitingStock} awaiting stock` : 'All stocked up'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Orders card (full width) */}
        <View style={styles.ordersCard}>
          <View style={styles.ordersCardHeader}>
            <View style={styles.ordersIconWrap}>
              <Ionicons name="bag" size={18} color={colors.tertiaryContainer} />
            </View>
            <Text style={styles.statLabelOnTertiary}>ORDERS</Text>
          </View>
          <Text style={styles.ordersValue}>156</Text>
          <Text style={styles.statSubOnTertiary}>8 pending ship</Text>
        </View>

        {/* ── Recent Activity ── */}
        <Text style={styles.sectionTitle}>Recent Activity</Text>

        {ACTIVITY_ITEMS.map((item) => (
          <View key={item.title} style={styles.activityItem}>
            <View style={[styles.activityIcon, { backgroundColor: item.iconBg }]}>
              <Ionicons name={item.icon} size={18} color={item.iconColor} />
            </View>
            <View style={styles.activityContent}>
              <Text style={[styles.activityTitle, { color: item.titleColor }]}>{item.title}</Text>
              <Text style={styles.activitySubtitle}>{item.subtitle}</Text>
              <Text style={styles.activityTime}>{item.time}</Text>
            </View>
          </View>
        ))}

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
    justifyContent: 'space-between',
    paddingTop: spacing.md,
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
  salesCard: {
    backgroundColor: colors.primary,
  },
  listingsCard: {
    backgroundColor: colors.secondary,
  },
  statCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  salesIconWrap: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listingsIconWrap: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ordersIconWrap: {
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
  statValueOnSecondary: {
    ...typography.headlineMd,
    color: colors.onSecondary,
    marginBottom: spacing.xs,
  },
  statSubOnPrimary: {
    ...typography.bodySm,
    color: colors.primaryFixed,
  },
  statSubOnSecondary: {
    ...typography.bodySm,
    color: colors.onSecondary,
  },
  statSubOnTertiary: {
    ...typography.bodySm,
    color: colors.onTertiary,
  },

  // Orders card
  ordersCard: {
    backgroundColor: colors.tertiary,
    borderRadius: radius.xl,
    padding: spacing.lg,
    marginBottom: spacing.xl,
    ...elevation.sm,
  },
  ordersCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  ordersValue: {
    ...typography.displaySm,
    color: colors.onTertiary,
    marginBottom: spacing.xs,
  },

  // Recent Activity
  sectionTitle: {
    ...typography.headlineSm,
    color: colors.text,
    marginBottom: spacing.lg,
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  activityIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  activityContent: {
    flex: 1,
  },
  activityTitle: {
    ...typography.titleSm,
    marginBottom: 2,
  },
  activitySubtitle: {
    ...typography.bodySm,
    color: colors.textVariant,
    marginBottom: spacing.xs,
  },
  activityTime: {
    ...typography.labelSm,
    color: colors.textHint,
  },
});

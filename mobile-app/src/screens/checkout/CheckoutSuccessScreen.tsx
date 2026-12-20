import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { NavigatorScreenParams } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppStackParamList, BuyerTabParamList, CartStackParamList } from '../../navigation/types';
import { colors, components, elevation, radius, spacing, typography } from '../../styles/theme';

// Closes the cart modal and lands on the catalog.
const goToHome = (navigation: StackNavigationProp<CartStackParamList, 'CheckoutSuccess' | 'CheckoutFailure'>) => {
  navigation
    .getParent<NativeStackNavigationProp<AppStackParamList>>()
    ?.navigate('Tabs', { screen: 'HomeTab', params: { screen: 'Home' } });
};

// Closes the cart modal and opens the buyer order detail.
const goToOrder = (
  navigation: StackNavigationProp<CartStackParamList, 'CheckoutSuccess' | 'CheckoutFailure'>,
  orderId: number,
) => {
  navigation
    .getParent<NativeStackNavigationProp<AppStackParamList>>()
    ?.navigate('Tabs', {
      screen: 'OrdersTab',
      params: { screen: 'BuyerOrderDetail', params: { orderId } },
    } as NavigatorScreenParams<BuyerTabParamList>);
};

const ResultTopBar = ({
  onPrimaryAction,
  primaryIcon,
}: {
  onPrimaryAction: () => void;
  primaryIcon: React.ComponentProps<typeof Ionicons>['name'];
}) => (
  <View style={styles.topBar}>
    <Text style={styles.brand}>Bazaar</Text>
    <TouchableOpacity onPress={onPrimaryAction} activeOpacity={0.75} style={styles.topBarAction}>
      <Ionicons name={primaryIcon} size={20} color={colors.text} />
    </TouchableOpacity>
  </View>
);

const SupportCard = ({
  title,
  message,
  icon,
}: {
  title: string;
  message: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
}) => (
  <View style={styles.supportCard}>
    <View style={styles.supportIconWrap}>
      <Ionicons name={icon} size={22} color={colors.primary} />
    </View>
    <View style={styles.supportTextWrap}>
      <Text style={styles.supportTitle}>{title}</Text>
      <Text style={styles.supportMessage}>{message}</Text>
    </View>
  </View>
);

const ResultWatermark = () => (
  <View style={styles.watermark} pointerEvents="none">
    <Text style={styles.watermarkText}>BAZAAR</Text>
  </View>
);

export const CheckoutSuccessScreen = ({ navigation, route }: { navigation: StackNavigationProp<CartStackParamList, 'CheckoutSuccess' | 'CheckoutFailure'>; route: any; }) => {
  const orderId: number | undefined = route.params?.orderId;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ResultTopBar onPrimaryAction={() => goToHome(navigation)} primaryIcon="home-outline" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <ResultWatermark />

        <View style={styles.heroIconShell}>
          <View style={styles.heroIconRing}>
            <Ionicons name="checkmark" size={72} color={colors.onPrimary} />
          </View>
        </View>

        <View style={styles.heroCopy}>
          <Text style={styles.successTitle}>Payment successful!</Text>
          <Text style={styles.bodyCopy}>
            Thank you for your purchase. Your order is being processed by our artisan partners.
          </Text>
        </View>

        <View style={styles.cardAccentLine} />

        <View style={styles.resultCard}>
          <View style={styles.badgeWrap}>
            <Text style={styles.badgeText}>Confirmed</Text>
          </View>

          <Text style={styles.cardLabel}>Order number</Text>
          <Text style={styles.orderNumber}>{orderId != null ? `#${orderId}` : '—'}</Text>

        </View>

        <TouchableOpacity
          style={[components.button.primaryYellow, styles.primaryButton]}
          onPress={() => orderId != null ? goToOrder(navigation, orderId) : goToHome(navigation)}
          activeOpacity={0.85}
        >
          <Text style={components.button.primaryText}>VIEW ORDER</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryAction}
          onPress={() => goToHome(navigation)}
          activeOpacity={0.75}
        >
          <Text style={styles.secondaryActionText}>CONTINUE SHOPPING</Text>
          <Ionicons name="arrow-forward" size={22} color={colors.primary} />
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.mainBackground,
  },
  scrollContent: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxxl,
    alignItems: 'center',
    gap: spacing.lg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
  },
  brand: {
    ...typography.headlineSm,
    color: colors.primary,
  },
  topBarAction: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  watermark: {
    position: 'absolute',
    top: 56,
    left: 0,
    right: 0,
    alignItems: 'center',
    opacity: 0.04,
  },
  watermarkText: {
    fontFamily: 'Manrope-ExtraBold',
    fontSize: 112,
    lineHeight: 112,
    letterSpacing: -4,
    color: colors.primary,
  },
  heroIconShell: {
    marginTop: spacing.xxl,
    marginBottom: spacing.sm,
  },
  heroIconRing: {
    width: 144,
    height: 144,
    borderRadius: 72,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...elevation.md,
  },
  heroIconRingFailure: {
    backgroundColor: colors.cardBackground,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  heroCopy: {
    alignItems: 'center',
    gap: spacing.md,
    maxWidth: 340,
  },
  successTitle: {
    ...typography.headlineMd,
    color: colors.primary,
    textAlign: 'center',
  },
  failureTitle: {
    ...typography.headlineMd,
    color: colors.text,
    textAlign: 'center',
  },
  bodyCopy: {
    ...typography.bodyLg,
    color: colors.textVariant,
    textAlign: 'center',
  },
  cardAccentLine: {
    width: 120,
    height: 4,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  resultCard: {
    width: '100%',
    backgroundColor: colors.cardBackground,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xl,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderBottomWidth: 4,
    borderBottomColor: colors.primary,
    ...elevation.sm,
  },
  badgeWrap: {
    position: 'absolute',
    top: -12,
    right: spacing.lg,
    backgroundColor: colors.tertiary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  badgeText: {
    ...typography.labelMd,
    color: colors.onTertiary,
  },
  cardLabel: {
    ...typography.labelSm,
    color: colors.textVariant,
  },
  orderNumber: {
    fontFamily: 'Manrope-ExtraBold',
    fontSize: 28,
    lineHeight: 32,
    letterSpacing: -0.56,
    color: colors.text,
    marginTop: spacing.xs,
  },
  primaryButton: {
    width: '100%',
    marginTop: spacing.lg,
  },
  secondaryAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  secondaryActionText: {
    ...typography.titleMd,
    color: colors.primary,
    letterSpacing: 1,
  },
  supportCard: {
    width: '100%',
    backgroundColor: colors.sectionBackground,
    borderRadius: radius.xl,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    ...elevation.none,
  },
  supportIconWrap: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: colors.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  supportTextWrap: {
    flex: 1,
    gap: 4,
  },
  supportTitle: {
    ...typography.titleMd,
    color: colors.text,
  },
  supportMessage: {
    ...typography.bodySm,
    color: colors.textVariant,
  },
  referenceText: {
    ...typography.labelSm,
    color: colors.textHint,
    letterSpacing: 0.4,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
});

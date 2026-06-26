import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { NavigatorScreenParams } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppStackParamList, BuyerTabParamList, CartStackParamList } from '../../navigation/types';
import { colors, components, elevation, radius, spacing, typography } from '../../styles/theme';

const goToOrder = (
  navigation: StackNavigationProp<CartStackParamList, 'CheckoutFailure' | 'CheckoutSuccess'>,
  orderId: number,
) => {
  navigation
    .getParent<NativeStackNavigationProp<AppStackParamList>>()
    ?.navigate('Tabs', {
      screen: 'OrdersTab',
      params: { screen: 'BuyerOrderDetail', params: { orderId } },
    } as NavigatorScreenParams<BuyerTabParamList>);
};

const ResultTopBar = ({ onPrimaryAction }: { onPrimaryAction: () => void }) => (
  <View style={styles.topBar}>
    <Text style={styles.brand}>Bazaar</Text>
    <TouchableOpacity onPress={onPrimaryAction} activeOpacity={0.75} style={styles.topBarAction}>
      <Ionicons name="cart-outline" size={20} color={colors.text} />
    </TouchableOpacity>
  </View>
);

const ResultWatermark = () => (
  <View style={styles.watermark} pointerEvents="none">
    <Text style={styles.watermarkText}>BAZAAR</Text>
  </View>
);

const InfoRow = ({
  icon,
  title,
  message,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  title: string;
  message: string;
}) => (
  <View style={styles.infoRow}>
    <View style={styles.infoIconWrap}>
      <Ionicons name={icon} size={20} color={colors.primary} />
    </View>
    <View style={styles.infoText}>
      <Text style={styles.infoTitle}>{title}</Text>
      <Text style={styles.infoMessage}>{message}</Text>
    </View>
  </View>
);

export const CheckoutFailureScreen = ({ navigation, route }: { navigation: StackNavigationProp<CartStackParamList, 'CheckoutFailure' | 'CheckoutSuccess'>; route: any; }) => {
  const orderId: number | undefined = route.params?.orderId;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ResultTopBar onPrimaryAction={() => navigation.navigate('Cart')} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <ResultWatermark />

        <View style={styles.heroIconShell}>
          <View style={[styles.heroIconRing, styles.heroIconRingFailure]}>
            <Ionicons name="close" size={72} color={colors.tertiary} />
          </View>
        </View>

        <View style={styles.heroCopy}>
          <Text style={styles.title}>Payment not completed</Text>
          <Text style={styles.bodyCopy}>
            Your order was created but the payment process was interrupted or cancelled.
          </Text>
        </View>

        <View style={styles.cardAccentLine} />

        <View style={styles.infoCard}>
          <View style={styles.orderIdRow}>
            <Text style={styles.orderIdLabel}>Order number</Text>
            <Text style={styles.orderIdValue}>{orderId != null ? `#${orderId}` : '—'}</Text>
          </View>

          <View style={styles.cardDivider} />

          <InfoRow
            icon="card-outline"
            title="No charges were made"
            message="Your payment method was not charged. You won't see any pending transaction."
          />
          <View style={styles.infoSeparator} />
          <InfoRow
            icon="refresh-outline"
            title="Your order is pending payment"
            message="You can view the order and retry the payment."
          />
          <View style={styles.infoSeparator} />
          <InfoRow
            icon="alarm-outline"
            title="Auto-cancels in 30 minutes"
            message="If no payment is received, the order will be automatically cancelled."
          />
          <View style={styles.infoSeparator} />
        </View>

        <TouchableOpacity
          style={[components.button.primaryYellow, styles.primaryButton]}
          onPress={() => orderId != null ? goToOrder(navigation, orderId) : navigation.navigate('Cart')}
          activeOpacity={0.85}
        >
          <Text style={components.button.primaryText}>VIEW ORDER</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryAction}
          onPress={() => navigation.navigate('Cart')}
          activeOpacity={0.75}
        >
          <Ionicons name="arrow-back" size={22} color={colors.primary} />
          <Text style={styles.secondaryActionText}>BACK TO CART</Text>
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
  title: {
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
    backgroundColor: colors.outlineVariant,
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  infoCard: {
    width: '100%',
    backgroundColor: colors.cardBackground,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xl,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderBottomWidth: 4,
    borderBottomColor: colors.outlineVariant,
    ...elevation.sm,
    gap: spacing.md,
  },
  orderIdRow: {
    gap: spacing.xs,
  },
  orderIdLabel: {
    ...typography.labelSm,
    color: colors.textVariant,
  },
  orderIdValue: {
    fontFamily: 'Manrope-ExtraBold',
    fontSize: 28,
    lineHeight: 32,
    letterSpacing: -0.56,
    color: colors.text,
  },
  cardDivider: {
    height: 1,
    backgroundColor: colors.outlineVariant,
    marginVertical: spacing.xs,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  infoIconWrap: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  infoText: {
    flex: 1,
    gap: 2,
  },
  infoTitle: {
    ...typography.titleSm,
    color: colors.text,
  },
  infoMessage: {
    ...typography.bodySm,
    color: colors.textVariant,
  },
  infoSeparator: {
    height: 1,
    backgroundColor: colors.outlineVariant,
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
});

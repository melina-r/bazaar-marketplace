import React, { useCallback, useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CartStackParamList } from '../navigation/types';
import { colors, components, elevation, radius, spacing, typography } from '../styles/theme';
import { useCartStore } from '../features/cart/store/useCartStore';
import { CartItem } from '../features/cart/types';
import { getCheckoutBlockedMessage, hasCheckoutBlockedItems } from '../features/cart/cartAvailability';
import { createCheckout } from '../features/checkout/services/checkoutService';
import { CheckoutOrderSummaryCard, CheckoutShippingAddressCard } from '../features/checkout/components';
import { notifyError } from '../services/notify';
import { BazaarTextField, BazaarFormError } from '../shared/components';
import {
  checkoutAddressSchema,
  buildShippingAddress,
  buildAddressValidationQuery,
  type CheckoutAddressFormValues,
} from '../shared/forms';
import { AddressSuggestion, CartItemWithSeller, SellerGroup } from '../features/checkout/types';

type Props = {
  navigation: StackNavigationProp<CartStackParamList, 'Checkout'>;
};

const unknownSellerKey = '__unknown_seller__';

const resolveSellerLabel = (item: CartItemWithSeller): string => {
  return item.sellerName || item.seller || item.vendor || item.sellerId || 'Marketplace seller';
};

const buildSellerGroups = (rawItems: CartItem[]): SellerGroup[] => {
  const groups = new Map<string, SellerGroup>();

  rawItems.forEach((cartItem) => {
    const item = cartItem as CartItemWithSeller;
    const sellerLabel = resolveSellerLabel(item);
    const sellerKey = item.sellerId || item.sellerName || item.seller || item.vendor || unknownSellerKey;

    if (!groups.has(sellerKey)) {
      groups.set(sellerKey, { sellerKey, sellerLabel, items: [] });
    }

    groups.get(sellerKey)?.items.push(item);
  });

  return Array.from(groups.values());
};

export const CheckoutScreen = ({ navigation }: Props) => {
  const { items, total, fetchCart } = useCartStore();

  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedSuggestionLabel, setSelectedSuggestionLabel] = useState<string | null>(null);

  const { control, handleSubmit, setValue } = useForm<CheckoutAddressFormValues>({
    resolver: zodResolver(checkoutAddressSchema),
    defaultValues: {
      street: '',
      streetNumber: '',
      apartment: '',
      city: '',
      stateName: '',
      zipCode: '',
      couponCode: '',
    },
    mode: 'onBlur',
  });

  useFocusEffect(
    useCallback(() => {
      fetchCart();
    }, [fetchCart]),
  );

  const subtotal = total;
  const grandTotal = subtotal; 
  const groupedItems = buildSellerGroups(items);
  const checkoutBlocked = hasCheckoutBlockedItems(items);
  const checkoutBlockedMessage = getCheckoutBlockedMessage(items);
  const canConfirmPayment = items.length > 0 && !checkoutBlocked && !isSubmitting;

  const onSubmit = async (values: CheckoutAddressFormValues) => {
    if (hasCheckoutBlockedItems(items)) {
      setSubmitError(getCheckoutBlockedMessage(items) ?? 'Some items in your cart are unavailable.');
      return;
    }

    const validationQuery = encodeURIComponent(buildAddressValidationQuery(values));

    try {
      const response = await fetch(`https://photon.komoot.io/api/?q=${validationQuery}&limit=1`);
      const data: { features?: Array<unknown> } = await response.json();

      if (!data.features || data.features.length === 0) {
        setSubmitError('Please select a valid address suggestion or refine the shipping address.');
        return;
      }
    } catch {
      setSubmitError('Could not validate the shipping address. Please try again.');
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const checkoutUrl = await createCheckout({ shippingAddress: buildShippingAddress(values) });
      await Linking.openURL(checkoutUrl);
    } catch (err) {
      notifyError(err, { fallback: 'Could not start checkout. Please try again.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const fetchSuggestions = async (text: string) => {
    setValue('street', text, { shouldValidate: true });
    setSelectedSuggestionLabel(null);

    if (text.length > 3) {
      try {
        const response = await fetch(
          `https://photon.komoot.io/api/?q=${encodeURIComponent(text)}&limit=5`,
        );
        const data = await response.json();
        setSuggestions((data.features || []) as AddressSuggestion[]);
        setShowSuggestions(true);
      } catch (e) {
        console.error('Error fetching suggestions', e);
      }
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
    }
  };

  const handleSelectSuggestion = (item: AddressSuggestion) => {
    const p = item.properties;

    const streetLabel = p.street || p.name || '';
    const numberLabel = p.housenumber || '';
    setValue('street', streetLabel, { shouldValidate: true });
    setValue('streetNumber', numberLabel, { shouldValidate: true });
    setValue('city', p.city || '', { shouldValidate: true });
    setValue('stateName', p.state || '', { shouldValidate: true });
    setValue('zipCode', p.postcode || '', { shouldValidate: true });
    setSelectedSuggestionLabel(
      [streetLabel, numberLabel ? `No. ${numberLabel}` : null, p.city, p.state].filter(Boolean).join(', '),
    );

    setSuggestions([]);
    setShowSuggestions(false);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.pageTitle}>Checkout</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <CheckoutShippingAddressCard
          control={control}
          suggestions={suggestions}
          showSuggestions={showSuggestions}
          selectedSuggestionLabel={selectedSuggestionLabel}
          onStreetChange={fetchSuggestions}
          onSelectSuggestion={handleSelectSuggestion}
        />

        <CheckoutOrderSummaryCard groupedItems={groupedItems} />

        <View style={styles.divider} />

        <View style={styles.totalRow}>
          <View>
            <Text style={styles.totalLabel}>Final total</Text>
            <Text style={styles.totalValue}>${grandTotal.toFixed(2)}</Text>
          </View>
          <Text style={styles.secureLabel}>Secure transaction</Text>
        </View>

        {submitError ? <BazaarFormError message={submitError} /> : null}
        {checkoutBlockedMessage && !submitError ? (
          <BazaarFormError message={checkoutBlockedMessage} />
        ) : null}

        <TouchableOpacity
          style={[
            components.button.primaryYellow,
            styles.confirmButton,
            !canConfirmPayment && styles.confirmDisabled,
          ]}
          activeOpacity={0.85}
          disabled={!canConfirmPayment}
          onPress={handleSubmit(onSubmit)}
        >
          <Text style={components.button.primaryText}>
            {checkoutBlocked
              ? 'UNAVAILABLE ITEMS IN CART'
              : isSubmitting
              ? 'Processing...'
              : 'CONFIRM AND PAY'}
          </Text>
        </TouchableOpacity>

        <Text style={styles.termsText}>
          By clicking "CONFIRM AND PAY", you agree to Bazaar's Terms of Service and Privacy Policy.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
};

export default CheckoutScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.mainBackground },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
  },
  backButton: { width: 36, height: 36, alignItems: 'flex-start', justifyContent: 'center' },
  pageTitle: { ...typography.headlineLg, color: colors.primary },
  headerSpacer: { width: 36 },
  scroll: { paddingHorizontal: spacing.xl, paddingBottom: spacing.xxxl, gap: spacing.lg },
  surfaceCard: {
    backgroundColor: colors.cardBackground,
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.md,
    ...elevation.sm,
  },
  couponRow: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  couponField: { flex: 1 },
  couponButton: {
    minWidth: 112,
    minHeight: 56,
    borderRadius: radius.xl,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    marginTop: 0,
  },
  couponButtonDisabled: { opacity: 0.7 },
  couponButtonText: { ...typography.labelMd, color: colors.onPrimary },
  divider: { height: 1, backgroundColor: colors.outlineVariant, marginVertical: spacing.md },
  summaryLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  summaryLabel: { ...typography.bodyMd, color: colors.textVariant },
  summaryValue: { ...typography.bodyMd, color: colors.text },
  freeValue: { ...typography.labelMd, color: colors.primary },
  discountValue: { ...typography.bodyMd, color: colors.tertiary },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  totalLabel: { ...typography.labelMd, color: colors.primary },
  totalValue: { ...typography.headlineMd, color: colors.text },
  secureLabel: { ...typography.specialBody, color: colors.textVariant, fontSize: 14 },
  confirmButton: { marginTop: spacing.sm },
  confirmDisabled: { opacity: 0.55 },
  termsText: {
    ...typography.bodySm,
    color: colors.textVariant,
    textAlign: 'center',
    paddingHorizontal: spacing.md,
    marginTop: spacing.md,
  },
});

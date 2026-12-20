import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Control, Controller } from 'react-hook-form';
import { colors, elevation, radius, spacing, typography } from '../../../styles/theme';
import { BazaarTextField } from '../../../shared/components';
import { type CheckoutAddressFormValues } from '../../../shared/forms';
import { AddressSuggestion } from '../types';

type Props = {
  control: Control<CheckoutAddressFormValues>;
  suggestions: AddressSuggestion[];
  showSuggestions: boolean;
  selectedSuggestionLabel: string | null;
  onStreetChange: (value: string) => void;
  onSelectSuggestion: (item: AddressSuggestion) => void;
};

export const CheckoutShippingAddressCard = ({
  control,
  suggestions,
  showSuggestions,
  selectedSuggestionLabel,
  onStreetChange,
  onSelectSuggestion,
}: Props) => {
  return (
    <View style={styles.card}>
      <Text style={styles.sectionTitle}>Shipping Address</Text>

      <View style={styles.streetFieldWrap}>
        <Controller
          control={control}
          name="street"
          render={({ field: { value, onBlur }, fieldState: { error } }) => (
            <BazaarTextField
              value={value}
              onChangeText={onStreetChange}
              onBlur={onBlur}
              error={error?.message}
              placeholder="Street"
              accessibilityLabel="Street"
            />
          )}
        />

        <Controller
          control={control}
          name="streetNumber"
          render={({ field: { value, onChange, onBlur }, fieldState: { error } }) => (
            <BazaarTextField
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={error?.message}
              placeholder="Street number / Height"
              keyboardType="number-pad"
              accessibilityLabel="Street number"
            />
          )}
        />

        {selectedSuggestionLabel ? (
          <Text style={styles.validationNote}>Validated: {selectedSuggestionLabel}</Text>
        ) : (
          <Text style={styles.validationHint}>Start typing and pick a suggestion to validate the address.</Text>
        )}

        {showSuggestions && suggestions.length > 0 && (
          <View style={styles.suggestionsContainer}>
            {suggestions.map((item, index) => {
              const streetLabel = item.properties.street || item.properties.name || 'Address';
              const numberLabel = item.properties.housenumber ? `, ${item.properties.housenumber}` : '';

              return (
                <TouchableOpacity
                  key={`${streetLabel}-${index}`}
                  style={styles.suggestionItem}
                  onPress={() => onSelectSuggestion(item)}
                  activeOpacity={0.75}
                >
                  <View style={styles.suggestionDot} />
                  <View style={styles.suggestionTextWrap}>
                    <Text style={styles.suggestionText} numberOfLines={1}>
                      {streetLabel}{numberLabel}
                    </Text>
                    <Text style={styles.suggestionSubText} numberOfLines={1}>
                      {[item.properties.city, item.properties.state, item.properties.postcode].filter(Boolean).join(', ')}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={colors.textHint} />
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>

      <Controller
        control={control}
        name="apartment"
        render={({ field: { value, onChange, onBlur } }) => (
          <BazaarTextField
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            placeholder="Apartment / Suite (Optional)"
            accessibilityLabel="Apartment or suite"
          />
        )}
      />

      <Controller
        control={control}
        name="city"
        render={({ field: { value, onChange, onBlur }, fieldState: { error } }) => (
          <BazaarTextField
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            error={error?.message}
            placeholder="City"
            accessibilityLabel="City"
          />
        )}
      />

      <View style={styles.row}>
        <Controller
          control={control}
          name="stateName"
          render={({ field: { value, onChange, onBlur }, fieldState: { error } }) => (
            <BazaarTextField
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={error?.message}
              placeholder="State"
              accessibilityLabel="State"
              containerStyle={styles.flexItem}
            />
          )}
        />

        <View style={styles.gap} />

        <Controller
          control={control}
          name="zipCode"
          render={({ field: { value, onChange, onBlur }, fieldState: { error } }) => (
            <BazaarTextField
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={error?.message}
              placeholder="ZIP Code"
              keyboardType="number-pad"
              accessibilityLabel="ZIP code"
              containerStyle={styles.flexItem}
            />
          )}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.cardBackground,
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.md,
    ...elevation.sm,
  },
  sectionTitle: { ...typography.labelMd, color: colors.primary },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  flexItem: { flex: 1 },
  gap: { width: spacing.md },
  streetFieldWrap: { gap: spacing.sm, position: 'relative', zIndex: 10 },
  validationHint: { ...typography.bodySm, color: colors.textVariant, marginTop: -spacing.xs },
  validationNote: { ...typography.bodySm, color: colors.primary, marginTop: -spacing.xs },
  suggestionsContainer: {
    backgroundColor: colors.cardBackground,
    borderRadius: radius.lg,
    marginTop: spacing.xs,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    ...elevation.sm,
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.outlineVariant,
  },
  suggestionDot: {
    width: 8,
    height: 8,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
  },
  suggestionTextWrap: { flex: 1, gap: 2 },
  suggestionText: { ...typography.bodyMd, color: colors.text },
  suggestionSubText: { ...typography.bodySm, color: colors.textVariant },
});

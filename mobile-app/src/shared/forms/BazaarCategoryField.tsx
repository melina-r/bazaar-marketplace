import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, radius } from '../../styles/theme';
import { PRODUCT_CATEGORIES } from '../../features/products/constants';

type Props = {
  label?: string;
  value: string;
  onChange: (key: string) => void;
  error?: string;
  containerStyle?: object;
};

export const BazaarCategoryField = ({
  label = 'Category',
  value,
  onChange,
  error,
  containerStyle,
}: Props) => {
  const [expanded, setExpanded] = useState(false);
  const hasError = !!error;

  const displayLabel = value
    ? value.charAt(0).toUpperCase() + value.slice(1)
    : 'Select a category';

  return (
    <View style={[styles.root, containerStyle]}>
      <Text style={styles.label}>{label}</Text>

      <TouchableOpacity
        style={[styles.trigger, hasError && styles.triggerError, expanded && styles.triggerFocused]}
        onPress={() => setExpanded((v) => !v)}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={label}
      >
        <Text style={[styles.triggerText, !value && styles.placeholder]}>{displayLabel}</Text>
        <Ionicons
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={18}
          color={colors.textVariant}
        />
      </TouchableOpacity>

      {expanded && (
        <View style={styles.dropdown}>
          {PRODUCT_CATEGORIES.map((cat) => {
            const active = cat.key === value;
            return (
              <TouchableOpacity
                key={cat.key}
                style={[styles.option, active && styles.optionActive]}
                onPress={() => {
                  onChange(cat.key);
                  setExpanded(false);
                }}
                activeOpacity={0.7}
              >
                <Text style={[styles.optionText, active && styles.optionTextActive]}>
                  {cat.key.charAt(0).toUpperCase() + cat.key.slice(1)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {hasError && (
        <Text style={styles.error} accessibilityRole="alert" accessibilityLiveRegion="polite">
          {error}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    width: '100%',
  },
  label: {
    ...typography.labelMd,
    color: colors.primary,
    marginBottom: spacing.sm,
  },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    backgroundColor: colors.cardBackground,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  triggerFocused: {
    borderColor: colors.primary,
    borderWidth: 2,
    paddingHorizontal: spacing.lg - 1,
  },
  triggerError: {
    borderColor: colors.textError,
  },
  triggerText: {
    flex: 1,
    ...typography.bodyLg,
    color: colors.text,
  },
  placeholder: {
    color: colors.textHint,
  },
  dropdown: {
    backgroundColor: colors.cardBackground,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: radius.md,
    marginTop: spacing.xs,
    overflow: 'hidden',
  },
  option: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  optionActive: {
    backgroundColor: colors.primaryContainer,
  },
  optionText: {
    ...typography.bodyMd,
    color: colors.textVariant,
  },
  optionTextActive: {
    color: colors.primary,
    fontFamily: 'PublicSans-Bold',
  },
  error: {
    ...typography.bodySm,
    color: colors.textError,
    marginTop: spacing.xs,
  },
});

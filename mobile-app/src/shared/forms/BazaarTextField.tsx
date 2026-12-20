import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Platform,
  type TextInputProps,
} from 'react-native';
import { colors, typography, spacing, radius } from '../../styles/theme';

const INPUT_MIN_HEIGHT = 52;

type Props = Omit<TextInputProps, 'style'> & {
  label?: string;
  labelRight?: React.ReactNode;
  error?: string;
  hint?: string;
  containerStyle?: object;
  /** Show Show/Hide toggle for password fields */
  secureToggle?: boolean;
  /** Prefix shown inside the field (e.g. currency symbol) */
  prefix?: React.ReactNode;
};

export const BazaarTextField = ({
  label,
  labelRight,
  error,
  hint,
  containerStyle,
  secureToggle,
  prefix,
  secureTextEntry,
  editable = true,
  multiline,
  onFocus,
  onBlur,
  accessibilityLabel,
  ...inputProps
}: Props) => {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(() => (secureToggle ? true : (secureTextEntry ?? false)));

  const isSecure = secureToggle ? hidden : secureTextEntry;
  const hasValue = typeof inputProps.value === 'string' ? inputProps.value.length > 0 : inputProps.value != null;
  const secureWhenHasValue = isSecure && hasValue;
  const hasError = !!error;

  return (
    <View style={[styles.root, containerStyle]}>
      {(label || labelRight) && (
        <View style={styles.labelRow}>
          {label ? <Text style={styles.label}>{label}</Text> : <View />}
          {labelRight}
        </View>
      )}

      <View
        style={[
          styles.inputContainer,
          multiline && styles.inputContainerMultiline,
          focused && styles.inputContainerFocused,
          hasError && styles.inputContainerError,
          !editable && styles.inputContainerDisabled,
        ]}
      >
        {prefix ? <View style={styles.prefix}>{prefix}</View> : null}
        <TextInput
          {...inputProps}
          editable={editable}
          multiline={multiline}
          secureTextEntry={secureWhenHasValue}
          placeholderTextColor={colors.textHint}
          style={[
            styles.input,
            multiline && styles.inputMultiline,
            Platform.OS === 'android' && !multiline && styles.inputAndroidSingleLine,
          ]}
          textAlignVertical={multiline ? 'top' : 'center'}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          accessibilityLabel={accessibilityLabel ?? label}
          accessibilityState={{ disabled: !editable }}
        />

        {secureToggle && (
          <TouchableOpacity
            onPress={() => setHidden((v) => !v)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
          >
            <Text style={styles.toggle}>{hidden ? 'Show' : 'Hide'}</Text>
          </TouchableOpacity>
        )}
      </View>

      {hint && !hasError && <Text style={styles.hint}>{hint}</Text>}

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
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  label: {
    ...typography.labelMd,
    color: colors.primary,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: INPUT_MIN_HEIGHT,
    backgroundColor: colors.cardBackground,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  inputContainerFocused: {
    borderColor: colors.primary,
    borderWidth: 2,
    paddingHorizontal: spacing.lg - 1,
  },
  inputContainerError: {
    borderColor: colors.textError,
  },
  inputContainerDisabled: {
    opacity: 0.6,
  },
  inputContainerMultiline: {
    alignItems: 'flex-start',
    minHeight: 120,
    paddingVertical: spacing.sm,
  },
  prefix: {
    marginRight: spacing.xs,
  },
  input: {
    flex: 1,
    minHeight: INPUT_MIN_HEIGHT,
    paddingVertical: Platform.OS === 'ios' ? 14 : 10,
    paddingHorizontal: 0,
    fontFamily: 'PublicSans-Regular',
    fontSize: 16,
    lineHeight: 22,
    color: colors.text,
  },
  inputAndroidSingleLine: {
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  inputMultiline: {
    minHeight: 96,
    paddingVertical: spacing.sm,
  },
  toggle: {
    ...typography.labelSm,
    color: colors.textVariant,
    marginLeft: spacing.sm,
  },
  hint: {
    ...typography.bodySm,
    color: colors.textHint,
    marginTop: spacing.xs,
  },
  error: {
    ...typography.bodySm,
    color: colors.textError,
    marginTop: spacing.xs,
  },
});

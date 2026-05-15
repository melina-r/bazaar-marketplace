import React, { useRef } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity } from 'react-native';
import { colors, typography, spacing, radius } from '../../../styles/theme';

type Props = {
  value: string;
  onChange: (value: string) => void;
  length?: number;
  autoFocus?: boolean;
  label?: string;
  helperText?: string;
  errorText?: string;
};

export const PinCodeInput = ({
  value,
  onChange,
  length = 6,
  autoFocus = false,
  label,
  helperText,
  errorText,
}: Props) => {
  const inputRef = useRef<TextInput>(null);
  const normalized = value.replace(/\D/g, '').slice(0, length);

  const handleChange = (nextValue: string) => {
    onChange(nextValue.replace(/\D/g, '').slice(0, length));
  };

  const handleBoxPress = () => {
    inputRef.current?.focus();
  };

  return (
    <View>
      {label ? <Text style={styles.label}>{label}</Text> : null}

      <View style={styles.container}>
        <TouchableOpacity activeOpacity={0.7} style={styles.boxRow} onPress={handleBoxPress}>
          {Array.from({ length }).map((_, index) => {
            const hasValue = !!normalized[index];

            return (
              <View key={index} style={[styles.digitBox, hasValue && styles.digitBoxFilled]}>
                <Text style={styles.digitText}>{hasValue ? '•' : ''}</Text>
              </View>
            );
          })}
        </TouchableOpacity>

        <TextInput
          ref={inputRef}
          style={styles.textInput}
          value={normalized}
          onChangeText={handleChange}
          autoFocus={autoFocus}
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          maxLength={length}
          caretHidden
          placeholder=""
        />
      </View>

      {errorText ? <Text style={styles.errorText}>{errorText}</Text> : null}
      {!errorText && helperText ? <Text style={styles.helperText}>{helperText}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  label: {
    ...typography.labelMd,
    color: colors.primary,
    marginBottom: spacing.sm,
  },
  container: {
    position: 'relative',
  },
  boxRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  digitBox: {
    width: 44,
    height: 52,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.outline,
    backgroundColor: colors.cardBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  digitBoxFilled: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryContainer,
  },
  digitText: {
    ...typography.titleMd,
    color: colors.text,
  },
  textInput: {
    position: 'absolute',
    width: '100%',
    height: 52,
    opacity: 0,
    fontSize: 16,
  },
  helperText: {
    ...typography.bodySm,
    color: colors.textVariant,
  },
  errorText: {
    ...typography.bodySm,
    color: colors.textError,
  },
});

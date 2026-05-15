import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Toast, { ToastConfig } from 'react-native-toast-message';
import { colors } from '../../styles/theme';

type ToastItemProps = {
  text1?: string;
  text2?: string;
  backgroundColor: string;
  textColor: string;
};

const ToastItem = ({ text1, text2, backgroundColor, textColor }: ToastItemProps) => (
  <View style={[styles.container, { backgroundColor }]}>
    {text1 && <Text style={[styles.text1, { color: textColor }]}>{text1}</Text>}
    {text2 && <Text style={[styles.text2]}>{text2}</Text>}
  </View>
);

const toastConfig: ToastConfig = {
  success: ({ text1, text2 }) => (
    <ToastItem text1={text1} text2={text2} backgroundColor={colors.primaryContainer} textColor={colors.primary} />
  ),
  error: ({ text1, text2 }) => (
    <ToastItem text1={text1} text2={text2} backgroundColor={colors.tertiaryContainer} textColor={colors.textError} />
  ),
};

const styles = StyleSheet.create({
  container: {
    width: '90%',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  text1: {
    fontFamily: 'Manrope-SemiBold',
    fontSize: 14,
  },
  text2: {
    color: colors.textVariant,
    fontSize: 12,
    marginTop: 2,
  },
});

export const AppToast = () => <Toast config={toastConfig} />;

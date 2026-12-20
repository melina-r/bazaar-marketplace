import React from 'react';
import {
  ActivityIndicator,
  Image,
  StyleSheet,
  View,
} from 'react-native';
import { colors, spacing } from '../../styles/theme';

type Props = {
  showSpinner?: boolean;
};

/** Full-screen brand splash — same look as Welcome, used during mode transitions and initial load. */
export const BrandSplash = ({ showSpinner = true }: Props) => (
  <View style={styles.container}>
    <Image
      source={require('../../../assets/logo.png')}
      style={styles.logo}
      resizeMode="contain"
    />
    {showSpinner && (
      <ActivityIndicator
        size="small"
        color={colors.onPrimary}
        style={styles.spinner}
      />
    )}
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 100,
    height: 100,
  },
  spinner: {
    marginTop: spacing.xl,
  },
});

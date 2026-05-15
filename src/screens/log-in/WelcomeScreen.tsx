import React from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackNavigationProp } from '@react-navigation/stack';
import { AuthStackParamList } from '../../navigation/types';
import { colors, typography, spacing, components } from '../../styles/theme';
import { useGuestStore } from '../../store/useGuestStore';

type Props = {
  navigation: StackNavigationProp<AuthStackParamList, 'Welcome'>;
};

export const WelcomeScreen = ({ navigation }: Props) => {
  const enterAsGuest = useGuestStore((s) => s.enterAsGuest);

  return (
  <SafeAreaView style={styles.container}>
    <View style={styles.logoContainer}>
      <Image
        source={require('../../../assets/tentative-logo.png')}
        style={styles.logo}
        resizeMode="contain"
      />
    </View>

    <View style={styles.content}>
      <Text style={styles.headline}>Welcome to</Text>
      <Text style={styles.headlineSecondary}>BAZAAR</Text>

      <Text style={styles.subtitle}>
        Your next favorite thing is somewhere in here. Bazaar brings together
        thousands of unique finds all in one place. Start exploring...
      </Text>
    </View>

    <View style={styles.actions}>
      <TouchableOpacity
        style={components.button.primaryYellow}
        onPress={() => navigation.navigate('Register')}
        activeOpacity={0.85}
      >
        <Text style={components.button.primaryText}>Join Bazaar</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={components.button.TertiaryWhite}
        onPress={() => navigation.navigate('Login')}
        activeOpacity={0.85}
      >
        <Text style={components.button.TertiaryText}>Sign In</Text>
      </TouchableOpacity>

      <TouchableOpacity activeOpacity={0.7} onPress={enterAsGuest}>
        <Text style={styles.guestText}>Continue as Guest →</Text>
      </TouchableOpacity>
    </View>
  </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.primary,
  },
  logoContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xl,
  },
  logo: {
    width: 100,
    height: 100,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    marginTop: spacing.lg,
  },
  headline: {
    ...typography.displayMd,
    color: colors.onPrimary,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  headlineSecondary: {
    ...typography.specialDisplay,
    color: colors.onPrimary,
    textAlign: 'center',
  },
  subtitle: {
    ...typography.specialBody,
    color: colors.onPrimary,
    textAlign: 'center',
    opacity: 0.85,
  },
  actions: {
    paddingHorizontal: spacing.xxxl,
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
  },
  guestText: {
    ...typography.bodyMd,
    color: colors.onPrimary,
    textAlign: 'center',
    opacity: 0.8,
  },
});

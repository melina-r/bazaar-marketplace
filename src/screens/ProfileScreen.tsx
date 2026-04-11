import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../store';
import { colors, spacing, components } from '../styles/theme';

export const ProfileScreen = () => {
  const logout = useAuthStore((s) => s.logout);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={logout} style={styles.logoutButton} activeOpacity={0.85}>
          <Text style={components.button.SecondaryText}>Log out</Text>
          <Ionicons name="log-out-outline" size={20} color={colors.onTertiary} />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.mainBackground,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
  },
  logoutButton: {
    ...components.button.SecondaryRose,
    flexDirection: 'row',
    gap: spacing.sm,
  },
});

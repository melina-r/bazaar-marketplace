import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, components } from '../styles/theme';
import { signOut } from 'firebase/auth';
import { auth } from '../services/firebase';

export const ProfileScreen = () => {
  const handleLogout = async () => {
    try {
      console.log('Signing out user: ', auth.currentUser?.email);
      await signOut(auth);
      console.log('User signed out');
    } catch (error) {
      console.error('Error signing out: ', error);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutButton} activeOpacity={0.85}>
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

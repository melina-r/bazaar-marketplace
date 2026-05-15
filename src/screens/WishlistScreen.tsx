import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { colors, typography, spacing, components } from '../styles/theme';
import { WishlistStackParamList } from '../navigation/types';
import { useWishlistStore } from '../features/wishlist/store/useWishlistStore';
import { WishlistCard, WishlistEmptyState, WishlistErrorState } from '../features/wishlist/components';

type Props = {
  navigation: StackNavigationProp<WishlistStackParamList, 'Wishlist'>;
};

export const WishlistScreen = ({ navigation }: Props) => {
  const items = useWishlistStore((s) => s.items);
  const itemsView = useWishlistStore((s) => s.itemsView);
  const isLoading = useWishlistStore((s) => s.isLoading);
  const error = useWishlistStore((s) => s.error);
  const fetchWishlist = useWishlistStore((s) => s.fetchWishlist);
  const removeItem = useWishlistStore((s) => s.removeItem);

  useFocusEffect(
    React.useCallback(() => {
      void fetchWishlist();
    }, [fetchWishlist]),
  );

  if (isLoading && items.length === 0) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.loadingState}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        {navigation.canGoBack() ? (
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton} activeOpacity={0.7}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>
        ) : (
          <View style={styles.headerSpacer} />
        )}
        <Text style={styles.pageTitle}>Wishlist</Text>
        <View style={styles.headerSpacer} />
      </View>

      {error && items.length > 0 ? (
        <View style={components.error.banner}>
          <Text style={components.error.text}>{error}</Text>
        </View>
      ) : null}

      {error && items.length === 0 ? (
        <WishlistErrorState onRetryPress={() => void fetchWishlist()} />
      ) : items.length === 0 ? (
        <WishlistEmptyState onExplorePress={() => navigation.getParent()?.navigate('HomeStack' as never)} />
      ) : (
        <FlatList
          data={itemsView}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <WishlistCard
              item={item}
              onPress={() => navigation.navigate('ProductDetail', { productId: item.productId })}
              onRemove={() => void removeItem(item.productId)}
            />
          )}
          ListFooterComponent={isLoading ? (
            <View style={styles.footerLoading}>
              <ActivityIndicator size="small" color={colors.primary} />
            </View>
          ) : null}
        />
      )}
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
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  headerSpacer: {
    width: 32,
    height: 32,
  },
  backButton: {
    padding: spacing.xs,
  },
  pageTitle: {
    ...typography.headlineSm,
    color: colors.primary,
  },
  listContent: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxxl,
    gap: spacing.md,
  },
  loadingState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerLoading: {
    paddingVertical: spacing.md,
  },
});

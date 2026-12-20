import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useShallow } from 'zustand/react/shallow';
import { colors, typography, spacing, components } from '../styles/theme';
import { WishlistStackParamList } from '../navigation/types';
import { useWishlistStore } from '../features/wishlist/store/useWishlistStore';
import { WishlistCard, WishlistEmptyState, WishlistErrorState } from '../features/wishlist/components';

type Props = {
  navigation: StackNavigationProp<WishlistStackParamList, 'Wishlist'>;
};

export const WishlistScreen = ({ navigation }: Props) => {
  const {
    items,
    itemsView,
    isLoading,
    hasFetchedOnce,
    error,
    fetchWishlist,
    removeItem,
  } = useWishlistStore(
    useShallow((s) => ({
      items: s.items,
      itemsView: s.itemsView,
      isLoading: s.isLoading,
      hasFetchedOnce: s.hasFetchedOnce,
      error: s.error,
      fetchWishlist: s.fetchWishlist,
      removeItem: s.removeItem,
    })),
  );

  useFocusEffect(
    React.useCallback(() => {
      void fetchWishlist();
    }, [fetchWishlist]),
  );

  const handleRefresh = () => void fetchWishlist({ force: true });

  const renderEmpty = () => {
    if (!hasFetchedOnce && isLoading) {
      return (
        <View style={styles.emptyStateWrap}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      );
    }

    if (error && items.length === 0) {
      return (
        <View style={styles.emptyStateWrap}>
          <WishlistErrorState onRetryPress={handleRefresh} />
        </View>
      );
    }

    if (hasFetchedOnce && items.length === 0) {
      return (
        <View style={styles.emptyStateWrap}>
          <WishlistEmptyState
            onExplorePress={() => navigation.getParent()?.navigate('HomeTab' as never)}
          />
        </View>
      );
    }

    if (isLoading) {
      return (
        <View style={styles.emptyStateWrap}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      );
    }

    return null;
  };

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

      <FlatList
        data={itemsView}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.listContent,
          itemsView.length === 0 && styles.listContentEmpty,
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
          />
        }
        ListEmptyComponent={renderEmpty}
        renderItem={({ item }) => (
          <WishlistCard
            item={item}
            onPress={() => navigation.navigate('ProductDetail', { productId: item.productId })}
            onRemove={() => void removeItem(item.productId)}
          />
        )}
        ListFooterComponent={
          isLoading && itemsView.length > 0 ? (
            <View style={styles.footerLoading}>
              <ActivityIndicator size="small" color={colors.primary} />
            </View>
          ) : null
        }
      />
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
  listContentEmpty: {
    flexGrow: 1,
  },
  emptyStateWrap: {
    flex: 1,
    justifyContent: 'center',
    minHeight: 360,
  },
  footerLoading: {
    paddingVertical: spacing.md,
  },
});

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  ActivityIndicator,
  ScrollView,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { RouteProp } from '@react-navigation/native';
import { colors, typography, spacing, radius, elevation } from '../../styles/theme';
import { HomeStackParamList } from '../../navigation/types';
import { getProductsBySeller } from '../../features/products/services/productService';
import { Product } from '../../features/products/types';

type Props = {
  navigation: {
    goBack: () => void;
    navigate: (screen: 'ProductDetail', params: { productId: string }) => void;
  };
  route: RouteProp<HomeStackParamList, 'SellerProducts'>;
};

export const SellerProductsScreen = ({ navigation, route }: Props) => {
  const { sellerId } = route.params;
  const [products, setProducts] = useState<Product[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setProducts(null);
    setError(false);
    getProductsBySeller(sellerId)
      .then((p) => { if (!cancelled) setProducts(p); })
      .catch(() => { if (!cancelled) setError(true); });
    return () => { cancelled = true; };
  }, [sellerId]);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.pageTitle}>Listings</Text>
      </View>

      {products === null && !error ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : error ? (
        <View style={styles.centered}>
          <Text style={styles.message}>Could not load products.</Text>
        </View>
      ) : products && products.length === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.message}>This seller has no products for sale.</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.productGrid}>
            {products!.map((product) => (
              <TouchableOpacity
                key={product.id}
                style={styles.productCard}
                activeOpacity={0.85}
                onPress={() => navigation.navigate('ProductDetail', { productId: product.id })}
                accessibilityRole="button"
                accessibilityLabel={`${product.title}, $${product.price.toFixed(2)}`}
              >
                <View style={styles.productImageWrap}>
                  {product.imageUris?.[0] ? (
                    <Image source={{ uri: product.imageUris[0] }} style={styles.productImage} resizeMode="cover" />
                  ) : (
                    <View style={styles.productImagePlaceholder} />
                  )}
                </View>
                <View style={styles.productInfo}>
                  <Text style={styles.productName} numberOfLines={2} ellipsizeMode="tail">
                    {product.title}
                  </Text>
                  <Text style={styles.productPrice}>${product.price.toFixed(2)}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
};

const PRODUCT_CARD_WIDTH = (Dimensions.get('window').width - spacing.xl * 2 - spacing.md) / 2;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.mainBackground,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  backButton: {
    padding: spacing.xs,
  },
  pageTitle: {
    ...typography.headlineSm,
    color: colors.primary,
    marginLeft: spacing.md,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  message: {
    ...typography.bodyMd,
    color: colors.textVariant,
    textAlign: 'center',
  },
  content: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  productGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  productCard: {
    width: PRODUCT_CARD_WIDTH,
    backgroundColor: colors.cardBackground,
    borderRadius: radius.lg,
    overflow: 'hidden',
    ...elevation.sm,
  },
  productImageWrap: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: colors.imageBackground,
  },
  productImage: {
    width: '100%',
    height: '100%',
  },
  productImagePlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: colors.imageBackground,
  },
  productInfo: {
    padding: spacing.md,
    gap: spacing.xs,
  },
  productName: {
    ...typography.titleSm,
    color: colors.text,
    minHeight: 40,
  },
  productPrice: {
    ...typography.bodyBoldLg,
    color: colors.text,
  },
});

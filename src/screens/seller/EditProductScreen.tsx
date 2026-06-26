import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Dimensions,
  Image,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { colors, typography, spacing, radius, components } from '../../styles/theme';
import { ListingsStackParamList } from '../../navigation/types';
import {
  ImagePickerSheet,
  BazaarTextField,
  BazaarCategoryField,
  BazaarFormError,
} from '../../shared/components';
import { updateProduct } from '../../features/products/services/productService';
import { useSellerListingsStore } from '../../features/seller/store/useSellerListingsStore';
import {
  productListingSchema,
  formatPriceInput,
  formatStockInput,
  parseProductListingValues,
  PRODUCT_IMAGES_REQUIRED,
  type ProductListingFormValues,
} from '../../shared/forms';

type Props = {
  navigation: StackNavigationProp<ListingsStackParamList, 'EditProduct'>;
  route: RouteProp<ListingsStackParamList, 'EditProduct'>;
};

const MAX_IMAGES = 5;

const isRemoteUri = (uri: string) => uri.startsWith('http');

const MIME_BY_EXT: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  heic: 'image/heic',
  heif: 'image/heif',
  gif: 'image/gif',
};

const inferImageMeta = (uri: string, index: number): { name: string; type: string } => {
  const ext = (uri.split('?')[0].split('.').pop() || 'jpg').toLowerCase();
  return {
    name: `image-${index}.${ext}`,
    type: MIME_BY_EXT[ext] ?? 'image/jpeg',
  };
};

export const EditProductScreen = ({ navigation, route }: Props) => {
  const { listing } = route.params;

  const [gallery, setGallery] = useState<{ images: string[]; selectedIndex: number | null }>({
    images: listing.imageUris,
    selectedIndex: null,
  });
  const { images, selectedIndex } = gallery;
  const [showImagePicker, setShowImagePicker] = useState(false);
  const [imagesError, setImagesError] = useState<string | undefined>();
  const [isPaused, setIsPaused] = useState(listing.status === 'paused');
  const [saveError, setSaveError] = useState<string | null>(null);
  const fetchMyListings = useSellerListingsStore((s) => s.fetchMyListings);

  const {
    control,
    handleSubmit,
    watch,
    formState: { isSubmitting },
  } = useForm<ProductListingFormValues>({
    resolver: zodResolver(productListingSchema),
    defaultValues: {
      title: listing.title,
      description: listing.description,
      category: listing.category,
      price: listing.price.toString(),
      stock: listing.stockCount?.toString() ?? '0',
    },
    mode: 'onBlur',
  });

  const title = watch('title');

  const onSubmit = async (values: ProductListingFormValues) => {
    if (images.length === 0) {
      setImagesError(PRODUCT_IMAGES_REQUIRED);
      return;
    }

    setSaveError(null);
    const parsed = parseProductListingValues(values);

    try {
      const status = isPaused ? 'paused' : 'active';
      const existingImageUris = images.filter(isRemoteUri);
      const newUris = images.filter((uri) => !isRemoteUri(uri));
      const newIndexByUri = new Map(newUris.map((uri, i) => [uri, i]));
      const imageOrder = images.map((uri) =>
        isRemoteUri(uri) ? uri : `__new__:${newIndexByUri.get(uri)}`,
      );
      const newImages = newUris.map((uri, i) => ({ uri, ...inferImageMeta(uri, i) }));

      await updateProduct(listing.id, {
        title: parsed.title,
        description: parsed.description,
        category: parsed.category,
        unitPrice: parsed.unitPrice,
        stock: parsed.stock,
        status,
        existingImageUris,
        imageOrder,
        images: newImages,
      });
      await fetchMyListings();
      navigation.goBack();
    } catch {
      setSaveError('Failed to save changes. Please try again.');
    }
  };

  const handleCellPress = (index: number) => {
    setGallery((prev) => {
      if (prev.selectedIndex === null) {
        return { ...prev, selectedIndex: index };
      }
      if (prev.selectedIndex === index) {
        return { ...prev, selectedIndex: null };
      }
      const next = [...prev.images];
      [next[prev.selectedIndex], next[index]] = [next[index], next[prev.selectedIndex]];
      return { images: next, selectedIndex: null };
    });
  };

  const handleRemove = (index: number) => {
    setGallery((prev) => ({
      images: prev.images.filter((_, i) => i !== index),
      selectedIndex: prev.selectedIndex === index ? null : prev.selectedIndex,
    }));
  };

  const handleImageSelected = (uri: string) => {
    setGallery((prev) => ({ ...prev, images: [...prev.images, uri] }));
    if (imagesError) setImagesError(undefined);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.pageTitle}>Edit Product</Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.heroBanner}>
          <Text style={styles.heroLabel}>Currently Editing</Text>
          <Text style={styles.heroTitle}>{title}</Text>
          <Text style={styles.heroHint}>
            Last updated 2 days ago. Make sure your inventory reflects your latest stock levels.
          </Text>
        </View>

        <Text style={styles.sectionTitle}>Product Gallery</Text>
        <Text style={styles.sectionSubtitle}>
          Upload up to {MAX_IMAGES} high-quality photos. ({images.length}/{MAX_IMAGES})
          {selectedIndex !== null && '  Tap another photo to swap.'}
        </Text>

        <View style={styles.galleryGrid}>
          {images.map((uri, i) => {
            const isSelected = selectedIndex === i;
            return (
              <TouchableOpacity
                key={`img-${i}`}
                style={styles.galleryCell}
                onPress={() => handleCellPress(i)}
                activeOpacity={0.85}
              >
                <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="cover" />

                {i === 0 && (
                  <View style={styles.coverBadge}>
                    <Text style={styles.coverBadgeText}>COVER</Text>
                  </View>
                )}

                {isSelected && (
                  <>
                    <View style={styles.selectionOverlay}>
                      <Ionicons name="checkmark-circle" size={28} color={colors.onPrimary} />
                    </View>
                    <View style={styles.selectionRing} pointerEvents="none" />
                  </>
                )}

                <TouchableOpacity style={styles.removeButton} onPress={() => handleRemove(i)}>
                  <Ionicons name="trash-outline" size={13} color={colors.onTertiary} />
                </TouchableOpacity>
              </TouchableOpacity>
            );
          })}

          {images.length < MAX_IMAGES && (
            <TouchableOpacity
              style={[styles.galleryCell, styles.uploadCell]}
              onPress={() => {
                setGallery((prev) => ({ ...prev, selectedIndex: null }));
                setShowImagePicker(true);
              }}
              activeOpacity={0.7}
            >
              <Ionicons name="add" size={28} color={colors.textHint} />
              <Text style={styles.uploadLabel}>UPLOAD</Text>
            </TouchableOpacity>
          )}
        </View>

        <ImagePickerSheet
          visible={showImagePicker}
          onClose={() => setShowImagePicker(false)}
          onImageSelected={handleImageSelected}
        />

        {imagesError && (
          <View style={[components.error.banner, styles.fieldError]}>
            <Text style={components.error.text}>{imagesError}</Text>
          </View>
        )}

        <Text style={[styles.sectionTitle, styles.sectionSpacingTop]}>Basic Details</Text>

        <Controller
          control={control}
          name="title"
          render={({ field: { value, onChange, onBlur }, fieldState: { error } }) => (
            <BazaarTextField
              label="Product Title"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={error?.message}
              placeholder="Product name"
            />
          )}
        />

        <Controller
          control={control}
          name="description"
          render={({ field: { value, onChange, onBlur }, fieldState: { error } }) => (
            <BazaarTextField
              label="Description"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={error?.message}
              placeholder="Describe your product"
              multiline
              containerStyle={styles.fieldSpaced}
            />
          )}
        />

        <Controller
          control={control}
          name="category"
          render={({ field: { value, onChange }, fieldState: { error } }) => (
            <BazaarCategoryField
              value={value}
              onChange={onChange}
              error={error?.message}
              containerStyle={styles.fieldSpaced}
            />
          )}
        />

        <Text style={[styles.sectionTitle, styles.sectionSpacingTop]}>Pricing & Inventory</Text>

        <View style={styles.twoColRow}>
          <Controller
            control={control}
            name="price"
            render={({ field: { value, onChange, onBlur }, fieldState: { error } }) => (
              <BazaarTextField
                label="Price (USD)"
                value={value}
                onChangeText={(text) => onChange(formatPriceInput(text))}
                onBlur={onBlur}
                error={error?.message}
                keyboardType="decimal-pad"
                placeholder="0.00"
                prefix={<Text style={styles.currencySymbol}>$</Text>}
                containerStyle={styles.twoColField}
              />
            )}
          />

          <Controller
            control={control}
            name="stock"
            render={({ field: { value, onChange, onBlur }, fieldState: { error } }) => (
              <BazaarTextField
                label="Stock"
                value={value}
                onChangeText={(text) => onChange(formatStockInput(text))}
                onBlur={onBlur}
                error={error?.message}
                keyboardType="number-pad"
                placeholder="0"
                containerStyle={styles.twoColField}
              />
            )}
          />
        </View>

        <View style={[styles.fieldCard, styles.listingStatusCard, isPaused && styles.listingStatusCardPaused]}>
          <View style={styles.listingStatusHeader}>
            <Text style={styles.listingStatusTitle}>Listing Status</Text>
            <View style={[styles.listingStatusDot, { backgroundColor: isPaused ? colors.tertiary : colors.primary }]} />
            <Text style={[styles.listingStatusCurrent, { color: isPaused ? colors.tertiary : colors.primary }]}>
              {isPaused ? 'PAUSED' : 'ACTIVE'}
            </Text>
          </View>
          <Text style={styles.listingStatusHint}>
            {isPaused
              ? 'This listing is paused and hidden from customers. Enable it to make it visible again.'
              : 'Disabling this listing will hide it from customers and prevent new orders. All data will be kept intact.'}
          </Text>
          <TouchableOpacity
            style={isPaused ? components.button.TertiaryWhite : components.button.SecondaryRose}
            activeOpacity={0.7}
            onPress={() => setIsPaused((v) => !v)}
          >
            <Text style={isPaused ? components.button.TertiaryText : components.button.SecondaryText}>
              {isPaused ? 'ENABLE LISTING' : 'DISABLE LISTING'}
            </Text>
          </TouchableOpacity>
        </View>

        {saveError && <BazaarFormError message={saveError} />}

        <TouchableOpacity
          style={[components.button.primaryYellow, styles.saveButton, isSubmitting && styles.saveButtonDisabled]}
          activeOpacity={0.85}
          onPress={handleSubmit(onSubmit)}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator color={colors.onPrimary} />
          ) : (
            <Text style={components.button.primaryText}>SAVE CHANGES</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.mainBackground,
  },
  scroll: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxxl,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  backButton: {
    padding: spacing.xs,
  },
  pageTitle: {
    ...typography.headlineSm,
    color: colors.primary,
    marginRight: spacing.lg,
  },
  heroBanner: {
    backgroundColor: colors.tertiary,
    borderRadius: radius.xl,
    padding: spacing.xl,
    marginBottom: spacing.xl,
  },
  heroLabel: {
    ...typography.labelSm,
    color: colors.onTertiary,
    marginBottom: spacing.sm,
  },
  heroTitle: {
    ...typography.headlineLg,
    color: colors.onPrimary,
    marginBottom: spacing.md,
  },
  heroHint: {
    ...typography.bodySm,
    color: colors.onTertiary,
    lineHeight: 18,
  },
  sectionTitle: {
    ...typography.headlineSm,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  sectionSubtitle: {
    ...typography.bodySm,
    color: colors.textVariant,
    marginBottom: spacing.lg,
  },
  sectionSpacingTop: {
    marginTop: spacing.xl,
  },
  fieldSpaced: {
    marginTop: spacing.lg,
  },
  galleryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  galleryCell: {
    width: (Dimensions.get('window').width - spacing.xl * 2 - spacing.md) / 2,
    height: (Dimensions.get('window').width - spacing.xl * 2 - spacing.md) / 2,
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
  selectionRing: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 2.5,
    borderColor: colors.primary,
    borderRadius: radius.lg,
  },
  coverBadge: {
    position: 'absolute',
    top: spacing.xs,
    left: spacing.xs,
    backgroundColor: colors.primary,
    borderRadius: radius.sm,
    paddingVertical: 2,
    paddingHorizontal: spacing.xs,
  },
  coverBadgeText: {
    ...typography.labelSm,
    color: colors.onPrimary,
    fontSize: 9,
  },
  selectionOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.selectOverlay,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeButton: {
    position: 'absolute',
    top: spacing.xs,
    right: spacing.xs,
    width: 26,
    height: 26,
    borderRadius: radius.full,
    backgroundColor: colors.tertiary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadCell: {
    borderWidth: 1.5,
    borderColor: colors.outline,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    backgroundColor: colors.cardBackground,
  },
  uploadLabel: {
    ...typography.labelSm,
    color: colors.textHint,
  },
  fieldCard: {
    backgroundColor: colors.cardBackground,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  twoColRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  twoColField: {
    flex: 1,
  },
  currencySymbol: {
    ...typography.bodyLg,
    color: colors.text,
  },
  listingStatusCard: {
    marginTop: spacing.xl,
  },
  listingStatusCardPaused: {
    borderColor: colors.tertiary,
  },
  listingStatusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  listingStatusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  listingStatusCurrent: {
    ...typography.labelSm,
  },
  listingStatusTitle: {
    ...typography.titleLg,
    color: colors.text,
    flex: 1,
  },
  listingStatusHint: {
    ...typography.bodySm,
    color: colors.textVariant,
    lineHeight: 18,
    marginBottom: spacing.lg,
  },
  fieldError: {
    marginTop: spacing.xs,
    borderRadius: radius.sm,
  },
  saveButton: {
    marginTop: spacing.xl,
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
});

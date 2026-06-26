import React, { useRef, useState } from 'react';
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
import { Ionicons } from '@expo/vector-icons';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { colors, typography, spacing, radius, components } from '../../styles/theme';
import { AppStackParamList } from '../../navigation/types';
import { ImagePickerSheet, BazaarTextField, BazaarCategoryField } from '../../shared/components';
import { createProduct } from '../../features/products/services/productService';
import { useSellerListingsStore } from '../../features/seller/store/useSellerListingsStore';
import { notifyError, notifySuccess } from '../../services/notify';
import {
  productListingSchema,
  formatPriceInput,
  formatStockInput,
  parseProductListingValues,
  PRODUCT_IMAGES_REQUIRED,
  type ProductListingFormValues,
} from '../../shared/forms';

type Props = {
  navigation: StackNavigationProp<AppStackParamList, 'AddProduct'>;
};

const MAX_IMAGES = 5;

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

export const AddProductScreen = ({ navigation }: Props) => {
  const [gallery, setGallery] = useState<{ images: string[]; selectedIndex: number | null }>({
    images: [],
    selectedIndex: null,
  });
  const { images, selectedIndex } = gallery;
  const [showImagePicker, setShowImagePicker] = useState(false);
  const [imagesError, setImagesError] = useState<string | undefined>();
  const [isPublishing, setIsPublishing] = useState(false);
  const submittingRef = useRef(false);

  const {
    control,
    handleSubmit,
  } = useForm<ProductListingFormValues>({
    resolver: zodResolver(productListingSchema),
    defaultValues: {
      title: '',
      description: '',
      category: '',
      price: '',
      stock: '',
    },
    mode: 'onBlur',
  });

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

  const onSubmit = async (values: ProductListingFormValues) => {
    if (submittingRef.current) return;

    if (images.length === 0) {
      setImagesError(PRODUCT_IMAGES_REQUIRED);
      return;
    }

    submittingRef.current = true;
    setIsPublishing(true);

    const parsed = parseProductListingValues(values);

    try {
      await createProduct({
        title: parsed.title,
        description: parsed.description,
        category: parsed.category,
        unitPrice: parsed.unitPrice,
        initialStock: parsed.stock,
        images: images.map((uri, i) => ({ uri, ...inferImageMeta(uri, i) })),
      });
      notifySuccess('Product uploaded');
      useSellerListingsStore.getState().fetchMyListings();
      navigation.goBack();
    } catch (err) {
      submittingRef.current = false;
      setIsPublishing(false);
      notifyError(err, { fallback: 'Failed to publish listing. Please try again.' });
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.pageTitle}>New Listing</Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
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

        <TouchableOpacity
          style={[components.button.primaryYellow, styles.publishButton, isPublishing && styles.publishButtonDisabled]}
          activeOpacity={0.85}
          onPress={handleSubmit(onSubmit)}
          disabled={isPublishing}
        >
          {isPublishing ? (
            <ActivityIndicator color={colors.onPrimary} />
          ) : (
            <Text style={components.button.primaryText}>PUBLISH</Text>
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
  sectionTitle: {
    ...typography.headlineSm,
    color: colors.text,
    marginBottom: spacing.sm,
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
  selectionRing: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 2.5,
    borderColor: colors.primary,
    borderRadius: radius.lg,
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
  fieldError: {
    marginTop: spacing.xs,
    borderRadius: radius.sm,
  },
  publishButton: {
    marginTop: spacing.xl,
  },
  publishButtonDisabled: {
    opacity: 0.6,
  },
});

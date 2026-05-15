import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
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
import { colors, typography, spacing, radius, components } from '../../styles/theme';
import { ProfileStackParamList } from '../../navigation/types';
import { ImagePickerSheet } from '../../shared/components';
import { PRODUCT_CATEGORIES } from '../../features/products/constants';
import { createProduct } from '../../features/products/services/productService';
import { useSellerListingsStore } from '../../features/seller/store/useSellerListingsStore';
import { notifyError, notifySuccess } from '../../services/notify';

type Props = {
  navigation: StackNavigationProp<ProfileStackParamList, 'AddProduct'>;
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
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('');
  const [gallery, setGallery] = useState<{ images: string[]; selectedIndex: number | null }>({
    images: [],
    selectedIndex: null,
  });
  const { images, selectedIndex } = gallery;
  const [showImagePicker, setShowImagePicker] = useState(false);
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [errors, setErrors] = useState<{ title?: string; description?: string; category?: string; price?: string; stock?: string; images?: string }>({});
  const [isPublishing, setIsPublishing] = useState(false);
  const submittingRef = useRef(false);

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
    if (errors.images) setErrors((prev) => ({ ...prev, images: undefined }));
  };

  const validateForm = (): boolean => {
    const next: typeof errors = {};
    if (!title.trim()) next.title = 'Product title is required.';
    if (!description.trim()) next.description = 'Description is required.';
    if (!category) next.category = 'Please select a category.';
    const priceNum = parseFloat(price);
    if (!/^\d+(\.\d+)?$/.test(price.trim()) || priceNum <= 0) next.price = 'Price must be greater than 0.';
    const stockNum = parseInt(stock, 10);
    if (!/^\d+$/.test(stock.trim()) || stockNum < 0) next.stock = 'Stock must be 0 or greater.';
    if (images.length === 0) next.images = 'Please add at least one photo.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handlePublish = async () => {
    if (submittingRef.current) return;

    if (!validateForm()) return;

    submittingRef.current = true;
    setIsPublishing(true);

    try {
      await createProduct({
        title,
        description,
        category,
        unitPrice: parseFloat(price),
        initialStock: parseInt(stock, 10),
        images: images.map((uri, i) => ({ uri, ...inferImageMeta(uri, i) })),
      });
      notifySuccess('Product uploaded');
      // Fire fetch without awaiting. The store sets isLoading=true synchronously,
      // so MyListings' RefreshControl shows the spinner the moment we land there.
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
      {/* ── Header ── */}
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
        {/* ── Product Gallery ── */}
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

                {/* Cover badge */}
                {i === 0 && (
                  <View style={styles.coverBadge}>
                    <Text style={styles.coverBadgeText}>COVER</Text>
                  </View>
                )}

                {/* Selection overlay + ring */}
                {isSelected && (
                  <>
                    <View style={styles.selectionOverlay}>
                      <Ionicons name="checkmark-circle" size={28} color={colors.onPrimary} />
                    </View>
                    <View style={styles.selectionRing} pointerEvents="none" />
                  </>
                )}

                {/* Remove button */}
                <TouchableOpacity
                  style={styles.removeButton}
                  onPress={() => handleRemove(i)}
                >
                  <Ionicons name="trash-outline" size={13} color={colors.onTertiary} />
                </TouchableOpacity>
              </TouchableOpacity>
            );
          })}

          {images.length < MAX_IMAGES && (
            <TouchableOpacity
              style={[styles.galleryCell, styles.uploadCell]}
              onPress={() => { setGallery(prev => ({ ...prev, selectedIndex: null })); setShowImagePicker(true); }}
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

        {errors.images && <View style={[components.error.banner, styles.fieldError]}><Text style={components.error.text}>{errors.images}</Text></View>}

        {/* ── Basic Details ── */}
        <Text style={[styles.sectionTitle, styles.sectionSpacingTop]}>Basic Details</Text>

        <Text style={styles.label}>Product Title</Text>
        <View style={styles.inputWrapper}>
          <TextInput
            style={styles.input}
            value={title}
            onChangeText={(text) => { setTitle(text); if (errors.title) setErrors((prev) => ({ ...prev, title: undefined })); }}
            placeholder="Product name"
            placeholderTextColor={colors.textHint}
          />
        </View>
        {errors.title && <View style={[components.error.banner, styles.fieldError]}><Text style={components.error.text}>{errors.title}</Text></View>}

        <Text style={[styles.label, styles.labelSpaced]}>Description</Text>
        <View style={[styles.inputWrapper, styles.inputWrapperMultiline]}>
          <TextInput
            style={[styles.input, styles.inputMultiline]}
            value={description}
            onChangeText={(text) => { setDescription(text); if (errors.description) setErrors((prev) => ({ ...prev, description: undefined })); }}
            placeholder="Describe your product"
            placeholderTextColor={colors.textHint}
            multiline
            textAlignVertical="top"
          />
        </View>
        {errors.description && <View style={[components.error.banner, styles.fieldError]}><Text style={components.error.text}>{errors.description}</Text></View>}

        <Text style={[styles.label, styles.labelSpaced]}>Category</Text>
        <TouchableOpacity
          style={styles.inputWrapper}
          onPress={() => setShowCategoryPicker((v) => !v)}
          activeOpacity={0.7}
        >
          <Text style={[styles.input, !category && { color: colors.textHint }]}>
            {category || 'Select a category'}
          </Text>
          <Ionicons
            name={showCategoryPicker ? 'chevron-up' : 'chevron-down'}
            size={18}
            color={colors.textVariant}
          />
        </TouchableOpacity>

        {showCategoryPicker && (
          <View style={styles.categoryDropdown}>
            {PRODUCT_CATEGORIES.map((cat) => (
              <TouchableOpacity
                key={cat.key}
                style={[styles.categoryOption, cat.key === category && styles.categoryOptionActive]}
                onPress={() => { setCategory(cat.key); setShowCategoryPicker(false); if (errors.category) setErrors((prev) => ({ ...prev, category: undefined })); }}
                activeOpacity={0.7}
              >
                <Text style={[styles.categoryOptionText, cat.key === category && styles.categoryOptionTextActive]}>
                  {cat.key.charAt(0).toUpperCase() + cat.key.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
        {errors.category && <View style={[components.error.banner, styles.fieldError]}><Text style={components.error.text}>{errors.category}</Text></View>}

        {/* ── Pricing & Inventory ── */}
        <Text style={[styles.sectionTitle, styles.sectionSpacingTop]}>Pricing & Inventory</Text>

        <View style={styles.twoColRow}>
          <View style={styles.twoColField}>
            <Text style={styles.label}>Price (USD)</Text>
            <View style={styles.inputWrapper}>
              <Text style={styles.currencySymbol}>$</Text>
              <TextInput
                style={[styles.input, styles.priceInput]}
                value={price}
                onChangeText={(text) => { setPrice(text); if (errors.price) setErrors((prev) => ({ ...prev, price: undefined })); }}
                keyboardType="decimal-pad"
                placeholder="0.00"
                placeholderTextColor={colors.textHint}
              />
            </View>
            {errors.price && <View style={[components.error.banner, styles.fieldError]}><Text style={components.error.text}>{errors.price}</Text></View>}
          </View>

          <View style={styles.twoColField}>
            <Text style={styles.label}>Stock</Text>
            <View style={styles.inputWrapper}>
              <TextInput
                style={styles.input}
                value={stock}
                onChangeText={(text) => { setStock(text); if (errors.stock) setErrors((prev) => ({ ...prev, stock: undefined })); }}
                keyboardType="number-pad"
                placeholder="0"
                placeholderTextColor={colors.textHint}
              />
            </View>
            {errors.stock && <View style={[components.error.banner, styles.fieldError]}><Text style={components.error.text}>{errors.stock}</Text></View>}
          </View>
        </View>

        {/* ── Publish ── */}
        <TouchableOpacity
          style={[components.button.primaryYellow, styles.publishButton, isPublishing && styles.publishButtonDisabled]}
          activeOpacity={0.85}
          onPress={handlePublish}
          disabled={isPublishing}
        >
          {isPublishing
            ? <ActivityIndicator color={colors.onPrimary} />
            : <Text style={components.button.primaryText}>PUBLISH</Text>}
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

  // Header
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

  // Sections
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

  // Gallery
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

  // Fields
  label: {
    ...typography.labelMd,
    color: colors.primary,
    marginBottom: spacing.sm,
  },
  labelSpaced: {
    marginTop: spacing.lg,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardBackground,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  inputWrapperMultiline: {
    alignItems: 'flex-start',
    minHeight: 100,
  },
  input: {
    flex: 1,
    ...typography.bodyLg,
    color: colors.text,
  },
  inputMultiline: {
    minHeight: 80,
  },

  // Category
  categoryDropdown: {
    backgroundColor: colors.cardBackground,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: radius.md,
    marginTop: spacing.xs,
    marginBottom: spacing.md,
    overflow: 'hidden',
  },
  categoryOption: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  categoryOptionActive: {
    backgroundColor: colors.primaryContainer,
  },
  categoryOptionText: {
    ...typography.bodyMd,
    color: colors.textVariant,
  },
  categoryOptionTextActive: {
    color: colors.primary,
    fontFamily: 'PublicSans-Bold',
  },

  // Two-col row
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
  priceInput: {
    flex: 1,
  },

  // Field error
  fieldError: {
    marginTop: spacing.xs,
    borderRadius: radius.sm,
  },

  // Publish
  publishButton: {
    marginTop: spacing.xl,
  },
  publishButtonDisabled: {
    opacity: 0.6,
  },
});

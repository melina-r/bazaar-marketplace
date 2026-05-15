import React, { useState } from 'react';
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
import { RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, radius, components } from '../../styles/theme';
import { ProfileStackParamList } from '../../navigation/types';
import { ImagePickerSheet } from '../../shared/components';
import { PRODUCT_CATEGORIES } from '../../features/products/constants';
import { updateProduct } from '../../features/products/services/productService';
import { useSellerListingsStore } from '../../features/seller/store/useSellerListingsStore';

type Props = {
  navigation: StackNavigationProp<ProfileStackParamList, 'EditProduct'>;
  route: RouteProp<ProfileStackParamList, 'EditProduct'>;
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

  const [title, setTitle] = useState(listing.title);
  const [description, setDescription] = useState(listing.description);
  const [category, setCategory] = useState(listing.category);
  const [price, setPrice] = useState(listing.price.toString());
  const [stock, setStock] = useState(listing.stockCount?.toString() ?? '0');
  const [gallery, setGallery] = useState<{ images: string[]; selectedIndex: number | null }>({
    images: listing.imageUris,
    selectedIndex: null,
  });
  const { images, selectedIndex } = gallery;
  const [showImagePicker, setShowImagePicker] = useState(false);
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [isPaused, setIsPaused] = useState(listing.status === 'paused');
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [errors, setErrors] = useState<{ title?: string; description?: string; category?: string; price?: string; stock?: string; images?: string }>({});
  const fetchMyListings = useSellerListingsStore((s) => s.fetchMyListings);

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

  const handleSave = async () => {
    if (!validateForm()) return;
    setIsSaving(true);
    setSaveError(null);
    try {
      const status = isPaused ? 'paused' : 'active';
      const existingImageUris = images.filter(isRemoteUri);
      const newUris = images.filter((uri) => !isRemoteUri(uri));
      // Token format the gateway expects: existing URI as-is, or "__new__:N" for the
      // Nth file in `images`. Lets the user reorder/mix kept and freshly added photos.
      const newIndexByUri = new Map(newUris.map((uri, i) => [uri, i]));
      const imageOrder = images.map((uri) =>
        isRemoteUri(uri) ? uri : `__new__:${newIndexByUri.get(uri)}`,
      );
      const newImages = newUris.map((uri, i) => ({ uri, ...inferImageMeta(uri, i) }));
      await updateProduct(listing.id, {
        title,
        description,
        category,
        unitPrice: parseFloat(price),
        stock: parseInt(stock, 10),
        status,
        existingImageUris,
        imageOrder,
        images: newImages,
      });
      await fetchMyListings();
      navigation.goBack();
    } catch {
      setSaveError('Failed to save changes. Please try again.');
    } finally {
      setIsSaving(false);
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
    if (errors.images) setErrors((prev) => ({ ...prev, images: undefined }));
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* ── Header ── */}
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
        {/* ── Hero banner ── */}
        <View style={styles.heroBanner}>
          <Text style={styles.heroLabel}>Currently Editing</Text>
          <Text style={styles.heroTitle}>{title}</Text>
          <Text style={styles.heroHint}>
            Last updated 2 days ago. Make sure your inventory reflects your latest stock levels.
          </Text>
        </View>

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

          {/* Single upload slot — only shown when under the limit */}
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

        {/* ── Pricing & Inventory  ── */}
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

        {/* ── Listing Status ── */}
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

        {/* ── Save ── */}
        {saveError && (
          <View style={components.error.banner}>
            <Text style={components.error.text}>{saveError}</Text>
          </View>
        )}
        <TouchableOpacity
          style={[components.button.primaryYellow, styles.saveButton]}
          activeOpacity={0.85}
          onPress={handleSave}
          disabled={isSaving}
        >
          {isSaving
            ? <ActivityIndicator color={colors.onPrimary} />
            : <Text style={components.button.primaryText}>SAVE CHANGES</Text>}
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

  // Hero banner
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

  // Sections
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
  },
  input: {
    flex: 1,
    ...typography.bodyLg,
    color: colors.text,
  },
  inputMultiline: {
    minHeight: 80,
  },

  // Listing status card (not an input — keeps card style)
  fieldCard: {
    backgroundColor: colors.cardBackground,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },

  // Category dropdown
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

  // Listing status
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
  disableButton: {
    borderWidth: 1,
    borderColor: colors.outline,
    borderRadius: radius.xl,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  disableButtonText: {
    ...typography.ButtonMd,
    color: colors.text,
  },

  // Field error
  fieldError: {
    marginTop: spacing.xs,
    borderRadius: radius.sm,
  },

  // Save
  saveButton: {
    marginTop: spacing.xl,
  },
});

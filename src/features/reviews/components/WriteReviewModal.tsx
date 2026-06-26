import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  TouchableWithoutFeedback,
} from 'react-native';
import { colors, typography, spacing, radius, elevation, components } from '../../../styles/theme';
import { useReviewSubmissionStore } from '../store/useReviewSubmissionStore';
import { StarRatingInput } from './StarRatingInput';

export type ReviewTarget =
  | { mode: 'product'; orderId: string; productId: string; name?: string }
  | { mode: 'seller'; orderId: string; sellerId: string; name?: string };

type Props = {
  visible: boolean;
  target: ReviewTarget | null;
  onClose: () => void;
  onSubmitted?: () => void;
};

export function WriteReviewModal({ visible, target, onClose, onSubmitted }: Props) {
  const [score, setScore] = useState(0);
  const [comment, setComment] = useState('');

  const isSubmitting = useReviewSubmissionStore((s) => s.isSubmitting);
  const error = useReviewSubmissionStore((s) => s.error);
  const submitProductReview = useReviewSubmissionStore((s) => s.submitProductReview);
  const submitSellerReview = useReviewSubmissionStore((s) => s.submitSellerReview);
  const clearError = useReviewSubmissionStore((s) => s.clearError);

  // Reset the form whenever a new target is opened.
  useEffect(() => {
    if (visible) {
      setScore(0);
      setComment('');
      clearError();
    }
  }, [visible, target, clearError]);

  if (!target) return null;

  const isProduct = target.mode === 'product';
  const title = isProduct ? 'Review this product' : 'Review the seller';
  const subtitle = target.name
    ? `Share your experience with ${target.name}.`
    : 'Share your experience to help other buyers.';

  const handleSubmit = async () => {
    const trimmed = comment.trim();
    const payloadComment = trimmed.length > 0 ? trimmed : null;

    const ok = isProduct
      ? await submitProductReview({
          orderId: target.orderId,
          productId: target.productId,
          score,
          comment: payloadComment,
        })
      : await submitSellerReview({
          orderId: target.orderId,
          sellerId: target.sellerId,
          score,
          comment: payloadComment,
        });

    if (ok) {
      onSubmitted?.();
      onClose();
    }
  };

  const canSubmit = score > 0 && !isSubmitting;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.backdrop} />
      </TouchableWithoutFeedback>

      <View style={styles.sheet}>
        <View style={styles.handle} />

        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>

        <View style={styles.stars}>
          <StarRatingInput value={score} onChange={setScore} />
        </View>

        <Text style={styles.rangeHint}>Select a rating from 1 to 5 stars.</Text>

        <TextInput
          style={styles.input}
          placeholder="Add a comment (optional)"
          placeholderTextColor={colors.textHint}
          value={comment}
          onChangeText={setComment}
          multiline
          maxLength={1000}
          textAlignVertical="top"
        />

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <TouchableOpacity
          style={[components.button.primaryYellow, styles.submitButton, !canSubmit && styles.disabledButton]}
          onPress={handleSubmit}
          activeOpacity={0.85}
          disabled={!canSubmit}
        >
          <Text style={components.button.primaryText}>
            {isSubmitting ? 'SUBMITTING...' : 'SUBMIT REVIEW'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.cancelButton} onPress={onClose} activeOpacity={0.7}>
          <Text style={styles.cancelButtonText}>Cancel</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
  },
  sheet: {
    backgroundColor: colors.cardBackground,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxl,
    paddingHorizontal: spacing.xl,
    maxHeight: '80%',
    ...elevation.md,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: radius.full,
    backgroundColor: colors.outlineVariant,
    alignSelf: 'center',
    marginBottom: spacing.lg,
  },
  title: {
    ...typography.headlineSm,
    color: colors.primary,
    marginBottom: spacing.xs,
  },
  subtitle: {
    ...typography.bodyMd,
    color: colors.textVariant,
    marginBottom: spacing.lg,
  },
  stars: {
    marginVertical: spacing.md,
  },
  rangeHint: {
    ...typography.bodySm,
    color: colors.textVariant,
  },
  input: {
    ...typography.bodyMd,
    color: colors.text,
    minHeight: 96,
    borderWidth: 1,
    borderColor: colors.outline,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  errorText: {
    ...typography.bodySm,
    color: colors.textError,
    marginTop: spacing.sm,
  },
  submitButton: {
    marginTop: spacing.lg,
  },
  disabledButton: {
    opacity: 0.6,
  },
  cancelButton: {
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  cancelButtonText: {
    ...typography.bodyLg,
    color: colors.textVariant,
  },
});

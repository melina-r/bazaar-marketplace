import { z } from 'zod';
import { PRODUCT_CATEGORIES } from '../../../features/products/constants';

const categoryKeys = PRODUCT_CATEGORIES.map((c) => c.key) as string[];

export const productListingSchema = z.object({
  title: z.string().trim().min(1, 'Product title is required.'),
  description: z.string().trim().min(1, 'Description is required.'),
  category: z
    .string()
    .min(1, 'Please select a category.')
    .refine((value) => categoryKeys.includes(value), 'Please select a category.'),
  price: z
    .string()
    .trim()
    .refine((value) => /^\d+(\.\d{1,2})?$/.test(value), 'Enter a valid price.')
    .refine((value) => parseFloat(value) > 0, 'Price must be greater than 0.'),
  stock: z
    .string()
    .trim()
    .refine((value) => /^\d+$/.test(value), 'Enter a whole number.')
    .refine((value) => parseInt(value, 10) >= 0, 'Stock must be 0 or greater.'),
});

/** Keeps digits and at most one decimal point (max 2 decimal places). */
export const formatPriceInput = (value: string) => {
  const cleaned = value.replace(/[^\d.]/g, '');
  const [whole, ...rest] = cleaned.split('.');
  if (rest.length === 0) return whole;
  return `${whole}.${rest.join('').slice(0, 2)}`;
};

/** Keeps digits only. */
export const formatStockInput = (value: string) => value.replace(/\D/g, '');

export type ProductListingFormValues = z.infer<typeof productListingSchema>;

export const parseProductListingValues = (values: ProductListingFormValues) => ({
  title: values.title,
  description: values.description,
  category: values.category,
  unitPrice: parseFloat(values.price),
  stock: parseInt(values.stock, 10),
});

export const PRODUCT_IMAGES_REQUIRED = 'Please add at least one photo.';

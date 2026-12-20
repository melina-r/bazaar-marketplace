import { z } from 'zod';

export const checkoutAddressSchema = z.object({
  street: z.string().trim().min(1, 'Street is required.'),
  streetNumber: z.string().trim().min(1, 'Street number is required.'),
  apartment: z.string(),
  city: z.string().trim().min(1, 'City is required.'),
  stateName: z.string().trim().min(1, 'State is required.'),
  zipCode: z.string().trim().min(1, 'ZIP code is required.'),
  couponCode: z.string(),
});

export type CheckoutAddressFormValues = z.infer<typeof checkoutAddressSchema>;

export const buildShippingAddress = (values: CheckoutAddressFormValues): string =>
  [
    `${values.street.trim()} ${values.streetNumber.trim()}`,
    values.apartment.trim(),
    `${values.city.trim()}, ${values.stateName.trim()} ${values.zipCode.trim()}`,
  ]
    .filter((part) => part.length > 0)
    .join(', ');

export const buildAddressValidationQuery = (values: CheckoutAddressFormValues): string =>
  `${values.street.trim()} ${values.streetNumber.trim()}, ${values.city.trim()}, ${values.stateName.trim()} ${values.zipCode.trim()}`;

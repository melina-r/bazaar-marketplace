import { z } from 'zod';

const nameSchema = z
  .string()
  .trim()
  .refine((value) => value === '' || /^[a-zA-ZÀ-ÿ\s'-]+$/.test(value), {
    message: 'Only letters and spaces allowed.',
  });

/** Strips invalid characters while typing (letters and numbers only). */
export const formatIdentityInput = (value: string) =>
  value.replace(/[^a-zA-Z0-9]/g, '').slice(0, 20);

const identityDocumentSchema = z
  .string()
  .trim()
  .refine((value) => {
    if (value === '') return true;
    if (/^\d{7,8}$/.test(value)) return true;
    if (/^[A-Z0-9]{6,20}$/i.test(value)) return true;
    return false;
  }, 'Enter a valid 7–8 digit DNI or passport (6–20 letters/numbers).');

export const editProfileSchema = z.object({
  firstName: nameSchema,
  lastName: nameSchema,
  location: z.string().trim().max(120, 'Location is too long.'),
  dni: identityDocumentSchema,
  description: z.string().trim().max(500, 'Description is too long.'),
});

export type EditProfileFormValues = z.infer<typeof editProfileSchema>;

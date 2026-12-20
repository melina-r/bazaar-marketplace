import { z } from 'zod';

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email is required.')
    .email('Please enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
  keepSignedIn: z.boolean(),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const passwordSchema = z
  .string()
  .min(6, 'Password must be at least 6 characters.')
  .regex(/[A-Z]/, 'Include at least one uppercase letter.')
  .regex(/[a-z]/, 'Include at least one lowercase letter.')
  .regex(/[0-9]/, 'Include at least one number.')
  .regex(/[^A-Za-z0-9]/, 'Include at least one special character.');

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Enter your email address first.')
    .email('That email address does not look valid.'),
});

export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;

export const changeEmailSchema = z.object({
  newEmail: z
    .string()
    .trim()
    .min(1, 'New email is required.')
    .email('Please enter a valid email address.'),
  currentPassword: z.string().min(1, 'Current password is required.'),
});

export type ChangeEmailFormValues = z.infer<typeof changeEmailSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required.'),
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, 'Please confirm your new password.'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'New passwords do not match.',
    path: ['confirmPassword'],
  });

export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;

const passwordSchemaForRegister = passwordSchema;

export const registerSchema = z
  .object({
    username: z
      .string()
      .trim()
      .min(3, 'Username must be at least 3 characters.')
      .max(30, 'Username must be 30 characters or fewer.')
      .regex(/^[a-zA-Z0-9_]+$/, 'Only letters, numbers and underscores allowed.'),
    email: z
      .string()
      .trim()
      .min(1, 'Email is required.')
      .email('Please enter a valid email address.'),
    password: passwordSchemaForRegister,
    confirmPassword: z.string().min(1, 'Please confirm your password.'),
    agreedToTerms: z.boolean().refine((value) => value, {
      message: 'You must agree to the Terms and Policy to continue.',
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

export type RegisterFormValues = z.infer<typeof registerSchema>;

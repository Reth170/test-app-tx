import { z } from 'zod';

// Password validation regex patterns
const passwordPatterns = {
  uppercase: /[A-Z]/,
  lowercase: /[a-z]/,
  number: /[0-9]/,
  special: /[^A-Za-z0-9]/,
};

// Login schema
export const loginSchema = z.object({
  username: z
    .string()
    .min(3, 'Username must be at least 3 characters')
    .max(20, 'Username must not exceed 20 characters')
    .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters'),
  rememberMe: z.boolean().optional(),
});

export type LoginFormData = z.infer<typeof loginSchema>;

// Register schema with password complexity requirements
export const registerSchema = z.object({
  username: z
    .string()
    .min(3, 'Username must be at least 3 characters')
    .max(20, 'Username must not exceed 20 characters')
    .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores'),
  email: z
    .string()
    .email('Please enter a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(passwordPatterns.uppercase, 'Password must contain at least one uppercase letter')
    .regex(passwordPatterns.lowercase, 'Password must contain at least one lowercase letter')
    .regex(passwordPatterns.number, 'Password must contain at least one number')
    .regex(passwordPatterns.special, 'Password must contain at least one special character'),
  confirmPassword: z.string(),
  company: z
    .string()
    .max(100, 'Company name must not exceed 100 characters')
    .optional(),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

export type RegisterFormData = z.infer<typeof registerSchema>;

// Password strength calculation
export type PasswordStrength = 'weak' | 'medium' | 'strong' | 'very-strong';

export function calculatePasswordStrength(password: string): PasswordStrength {
  let strength = 0;

  if (password.length >= 8) strength++;
  if (password.length >= 12) strength++;
  if (passwordPatterns.uppercase.test(password)) strength++;
  if (passwordPatterns.lowercase.test(password)) strength++;
  if (passwordPatterns.number.test(password)) strength++;
  if (passwordPatterns.special.test(password)) strength++;

  if (strength <= 2) return 'weak';
  if (strength <= 3) return 'medium';
  if (strength <= 4) return 'strong';
  return 'very-strong';
}

export function getPasswordStrengthColor(strength: PasswordStrength): string {
  switch (strength) {
    case 'weak': return '#f44336';
    case 'medium': return '#ff9800';
    case 'strong': return '#4caf50';
    case 'very-strong': return '#2e7d32';
    default: return '#f44336';
  }
}

export function getPasswordStrengthLabel(strength: PasswordStrength): string {
  return strength.charAt(0).toUpperCase() + strength.slice(1);
}

import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string({ required_error: 'Email is required' })
    .email('Invalid email address')
    .trim(),
  password: z.string({ required_error: 'Password is required' })
    .min(6, 'Password must be at least 6 characters long'),
});

export const validateLogin = (data) => {
  return loginSchema.safeParse(data);
};

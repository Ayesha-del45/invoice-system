import { z } from 'zod';

export const createVisitSchema = z.object({
  customerName: z.string({ required_error: 'Customer name is required' })
    .min(1, 'Customer name cannot be empty')
    .trim(),
  purpose: z.string({ required_error: 'Purpose of visit is required' })
    .min(1, 'Purpose cannot be empty'),
  notes: z.string().optional().default(''),
  visitStatus: z.enum(['pending', 'completed', 'cancelled']).optional().default('pending'),
  latitude: z.number().nullable().optional(),
  longitude: z.number().nullable().optional(),
  address: z.string().optional().default(''),
  clientTempId: z.string().optional(), // optional for online creation, required for offline queue
});

export const updateVisitSchema = z.object({
  customerName: z.string().min(1, 'Customer name cannot be empty').trim().optional(),
  purpose: z.string().min(1, 'Purpose cannot be empty').optional(),
  notes: z.string().optional(),
  visitStatus: z.enum(['pending', 'completed', 'cancelled']).optional(),
  latitude: z.number().nullable().optional(),
  longitude: z.number().nullable().optional(),
  address: z.string().optional(),
  clientVersion: z.number().optional(),
  clientUpdatedAt: z.string().optional(),
});

export const validateCreateVisit = (data) => {
  return createVisitSchema.safeParse(data);
};

export const validateUpdateVisit = (data) => {
  return updateVisitSchema.safeParse(data);
};

import { z } from 'zod';

export const adminSearchSchema = z.object({
  reportId: z.string().uuid().optional(),
  page: z.coerce.number().int().min(1).optional(),
  search: z.string().optional()
});

export type AdminSearch = z.infer<typeof adminSearchSchema>;

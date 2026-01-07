import { z } from 'zod';

export const dashboardSearchSchema = z.object({
  subscription: z.enum(['cancelled', 'success']).optional()
});

export type DashboardSearch = z.infer<typeof dashboardSearchSchema>;

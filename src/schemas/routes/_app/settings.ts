import { z } from 'zod';

export const settingsSearchSchema = z.object({
  tab: z
    .enum([
      'profile',
      'clinic',
      'appearance',
      'notifications',
      'security',
      'billing'
    ])
    .optional()
});

export type SettingsSearch = z.infer<typeof settingsSearchSchema>;

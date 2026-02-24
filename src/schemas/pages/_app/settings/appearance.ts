import z from 'zod';

export const appearanceFormSchema = z.object({
  primaryColor: z.string(),
  foregroundOverride: z.enum(['auto', 'dark', 'light']).default('auto'),
  fontSize: z.enum(['small', 'medium', 'large']),
  theme: z.enum(['light', 'dark', 'system']),
  language: z.enum(['en', 'ar', 'system']),
  sidebar: z.enum(['open', 'closed', 'remember']),
  hideNumbers: z.boolean(),
  openCommandPaletteOnType: z.boolean(),
  reduceMotion: z.boolean(),
  unsavedChangesBehaviour: z.enum(['ask', 'discard']),
  calendarZoom: z.number().min(0.75).max(2),
  useVisits: z.boolean()
});

export type AppearanceFormSchema = z.infer<typeof appearanceFormSchema>;

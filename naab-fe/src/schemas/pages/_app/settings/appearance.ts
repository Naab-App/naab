import type { TFunction } from 'i18next';
import z from 'zod';
import {
  CALENDAR_ZOOM_MAX,
  CALENDAR_ZOOM_MIN
} from '@/utils/common/calendar-zoom';

export function createAppearanceFormSchema(t: TFunction) {
  return z.object({
    primaryColor: z.string(),
    foregroundOverride: z.enum(['auto', 'dark', 'light']).default('auto'),
    fontSize: z.enum(['small', 'medium', 'large']),
    theme: z.enum(['light', 'dark', 'system']),
    language: z.enum(['en', 'ar', 'system']),
    sidebar: z.enum(['open', 'closed', 'remember']),
    hideNumbers: z.boolean(),
    hideToothNumbers: z.boolean(),
    queryPersistenceDisabled: z.boolean(),
    showQueryDevtools: z.boolean(),
    openCommandPaletteOnType: z.boolean(),
    unsavedChangesBehaviour: z.enum(['ask', 'discard']),
    calendarZoom: z
      .number()
      .min(CALENDAR_ZOOM_MIN, {
        message: t('settings.appearance.validation.calendarZoomMin', {
          min: CALENDAR_ZOOM_MIN
        })
      })
      .max(CALENDAR_ZOOM_MAX, {
        message: t('common.validation.numberExceededMax')
      }),
    useVisits: z.boolean(),
    alwaysShowNumpad: z.boolean()
  });
}

export type AppearanceFormSchema = z.infer<
  ReturnType<typeof createAppearanceFormSchema>
>;

import type { TFunction } from 'i18next';
import z from 'zod';
import {
  CALENDAR_ZOOM_MAX,
  CALENDAR_ZOOM_MIN
} from '@/constants/common/calendar-zoom';
import type { LanguagePreference } from '@/integrations/i18n/config';
import type {
  FontSize,
  SidebarPreference,
  UnsavedChangesBehaviour
} from '@/stores/user-preferences';
import type { ForegroundOverride } from '@/utils/common/apply-preferences';

const FOREGROUND_OVERRIDES = [
  'auto',
  'dark',
  'light'
] as const satisfies readonly ForegroundOverride[];

const FONT_SIZES = ['small', 'medium', 'large'] as const satisfies readonly FontSize[];

const LANGUAGE_PREFERENCES = [
  'en',
  'ar',
  'system'
] as const satisfies readonly LanguagePreference[];

const SIDEBAR_PREFERENCES = [
  'open',
  'closed',
  'remember'
] as const satisfies readonly SidebarPreference[];

const UNSAVED_CHANGES_BEHAVIOURS = [
  'ask',
  'discard'
] as const satisfies readonly UnsavedChangesBehaviour[];

const appearanceFormFields = {
  primaryColor: z.string(),
  foregroundOverride: z.enum(FOREGROUND_OVERRIDES),
  fontSize: z.enum(FONT_SIZES),
  language: z.enum(LANGUAGE_PREFERENCES),
  sidebar: z.enum(SIDEBAR_PREFERENCES),
  hideNumbers: z.boolean(),
  hideToothNumbers: z.boolean(),
  queryPersistenceDisabled: z.boolean(),
  showQueryDevtools: z.boolean(),
  openCommandPaletteOnType: z.boolean(),
  unsavedChangesBehaviour: z.enum(UNSAVED_CHANGES_BEHAVIOURS),
  useVisits: z.boolean(),
  alwaysShowNumpad: z.boolean()
};

export function createAppearanceFormSchema(t: TFunction) {
  return z.object({
    ...appearanceFormFields,
    calendarZoom: z
      .number()
      .min(CALENDAR_ZOOM_MIN, {
        message: t('settings.appearance.validation.calendarZoomMin', {
          min: CALENDAR_ZOOM_MIN
        })
      })
      .max(CALENDAR_ZOOM_MAX, {
        message: t('common.validation.numberExceededMax')
      })
  });
}

export type AppearanceFormSchema = z.infer<
  ReturnType<typeof createAppearanceFormSchema>
>;

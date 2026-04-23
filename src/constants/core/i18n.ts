import { ENFORCE_ENGLISH_ONLY } from '@/constants/core/feature-flags';
import type { Locale } from '@/@types/core/integrations/i18n/config';

const ALL_LANGUAGES: Locale[] = ['en', 'ar'];

export const SUPPORTED_LANGUAGES: Locale[] = ENFORCE_ENGLISH_ONLY
  ? ['en']
  : ALL_LANGUAGES;
export const RTL_LANGUAGES: Locale[] = ['ar'];
export const LANGUAGE_STORAGE_KEY = 'clinic-manager:language';

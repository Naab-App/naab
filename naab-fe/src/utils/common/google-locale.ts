import { resolveLocale } from '@/integrations/i18n/config';

export function getGoogleLocale(appLocale?: string | null): string {
  return resolveLocale(appLocale);
}

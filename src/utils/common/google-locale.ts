export function getGoogleLocale(appLocale: string): string {
  // Google's hl parameter expects standard ISO 639-1 language codes.
  // We extract the primary language code from the app locale (e.g. 'ar-EG' -> 'ar').
  if (!appLocale) {
    return 'en';
  }

  // Extract the base language code before any region tags (e.g., 'ar' from 'ar-SA' or 'ar_QA')
  const baseLanguage = appLocale.split('-')[0].split('_')[0].toLowerCase();

  // Explicitly map right-to-left languages if needed, or simply return the base.
  return baseLanguage;
}

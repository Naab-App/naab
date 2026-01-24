const STRIPE_SUPPORTED_LOCALES = new Set([
  'auto',
  'bg',
  'cs',
  'da',
  'de',
  'el',
  'en',
  'en-AU',
  'en-CA',
  'en-GB',
  'en-IE',
  'en-IN',
  'en-NZ',
  'en-SG',
  'es',
  'es-419',
  'et',
  'fi',
  'fil',
  'fr',
  'fr-CA',
  'hr',
  'hu',
  'id',
  'it',
  'ja',
  'ko',
  'lt',
  'lv',
  'ms',
  'mt',
  'nb',
  'nl',
  'pl',
  'pt',
  'pt-BR',
  'ro',
  'ru',
  'sk',
  'sl',
  'sv',
  'th',
  'tr',
  'vi',
  'zh',
  'zh-HK',
  'zh-TW'
]);

/**
 * Maps an i18n locale to a Stripe-supported locale.
 * If the locale is not supported by Stripe, returns 'auto'.
 */
export function getStripeLocale(appLocale: string): string {
  if (STRIPE_SUPPORTED_LOCALES.has(appLocale)) {
    return appLocale;
  }
  return 'auto';
}

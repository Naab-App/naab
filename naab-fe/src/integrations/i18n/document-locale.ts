import { getDirection, i18n, resolveLocale } from '@/integrations/i18n/config';

export function syncDocumentLocale(language: string | undefined): void {
  if (typeof document === 'undefined') {
    return;
  }

  const locale = resolveLocale(language);
  const direction = getDirection(locale);

  document.documentElement.lang = locale;
  document.documentElement.dir = direction;
  if (document.body) {
    document.body.lang = locale;
    document.body.dir = direction;
  }

  const title = i18n.t('meta.appTitle');
  const description = i18n.t('meta.appDescription');
  const ogLocale = locale === 'ar' ? 'ar_EG' : 'en_US';

  document.title = title;

  const metaTitle = document.querySelector('meta[name="title"]');
  if (metaTitle) metaTitle.setAttribute('content', title);

  const ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle) ogTitle.setAttribute('content', title);

  const twitterTitle = document.querySelector('meta[name="twitter:title"]');
  if (twitterTitle) twitterTitle.setAttribute('content', title);

  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) metaDesc.setAttribute('content', description);

  const ogDesc = document.querySelector('meta[property="og:description"]');
  if (ogDesc) ogDesc.setAttribute('content', description);

  const twitterDesc = document.querySelector(
    'meta[name="twitter:description"]'
  );
  if (twitterDesc) twitterDesc.setAttribute('content', description);

  const ogLocaleMeta = document.querySelector('meta[property="og:locale"]');
  if (ogLocaleMeta) ogLocaleMeta.setAttribute('content', ogLocale);
}

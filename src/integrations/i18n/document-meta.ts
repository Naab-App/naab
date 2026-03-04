import { resolveLocale } from '@/integrations/i18n/config';
import { i18n } from '@/integrations/i18n/config';

export function syncDocumentMeta(language: string | undefined) {
  const locale = resolveLocale(language);
  const title = i18n.t('meta.appTitle');
  const description = i18n.t('meta.appDescription');
  const ogLocale = locale === 'ar' ? 'ar_EG' : 'en_US';

  if (typeof document === 'undefined') {
    return;
  }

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

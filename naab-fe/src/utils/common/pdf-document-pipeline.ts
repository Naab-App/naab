import type { ReactElement } from 'react';
import { pdf, type DocumentProps } from '@react-pdf/renderer';
import {
  type Locale,
  changeAppLanguage,
  i18n,
  resolveLocale
} from '@/integrations/i18n/config';
import { registerTajawalFonts } from '@/utils/common/pdf';
import { printPdfBlob } from '@/utils/common/pdf-preview';
import {
  getCachedPdfActiveClinicSelection,
  loadPdfActiveClinicSelection,
  loadPdfClinicLogo
} from '@/utils/common/pdf-preview-resources';

export function renderPdfBlob(
  element: ReactElement<DocumentProps>
): Promise<Blob> {
  return pdf(element).toBlob();
}

export interface PdfRenderContext {
  locale: Locale;
  t: ReturnType<typeof i18n.getFixedT>;
  clinic: Awaited<ReturnType<typeof loadPdfActiveClinicSelection>>;
  clinicLogo: string | null;
}

function getCurrentPdfLocale(): Locale {
  return resolveLocale(i18n.resolvedLanguage ?? i18n.language);
}

export function buildPdfPreviewCacheKey(
  locale: Locale,
  fields: Record<string, unknown>
): string {
  const activeClinic = getCachedPdfActiveClinicSelection();

  return JSON.stringify({
    locale,
    clinicId: activeClinic?.id ?? null,
    clinicLogo: activeClinic?.logo ?? null,
    ...fields
  });
}

async function preparePdfRenderContext(): Promise<PdfRenderContext> {
  const locale = getCurrentPdfLocale();
  registerTajawalFonts();

  const [, clinic] = await Promise.all([
    changeAppLanguage(locale),
    loadPdfActiveClinicSelection()
  ]);
  const clinicLogo = await loadPdfClinicLogo(clinic?.logo);

  return {
    locale,
    t: i18n.getFixedT(locale),
    clinic,
    clinicLogo
  };
}

export function createPdfBlobCache<TArgs>(
  getCacheKey: (args: TArgs, locale: Locale) => string,
  build: (ctx: PdfRenderContext, args: TArgs) => Promise<Blob>
): (args: TArgs) => Promise<Blob> {
  const cache = new Map<string, Promise<Blob>>();

  return (args: TArgs): Promise<Blob> => {
    const locale = getCurrentPdfLocale();
    const cacheKey = getCacheKey(args, locale);
    const cached = cache.get(cacheKey);

    if (cached) {
      return cached;
    }

    const promise = preparePdfRenderContext()
      .then((ctx) => build(ctx, args))
      .catch((error) => {
        cache.delete(cacheKey);

        throw error;
      });

    cache.set(cacheKey, promise);

    return promise;
  };
}

export async function printCachedPdfDocument<TArgs>(
  getBlob: (args: TArgs) => Promise<Blob>,
  args: TArgs
): Promise<void> {
  printPdfBlob(await getBlob(args));
}

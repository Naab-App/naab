import type { DownloadPrescriptionOptions } from '@/@types/pages/_app/patient-detail/download-prescription';
import { PrescriptionPDF } from '@/components/pages/_app/patient-detail/prescription-pdf';
import {
  buildPdfPreviewCacheKey,
  createPdfBlobCache,
  printCachedPdfDocument
} from '@/utils/common/pdf-document-pipeline';
import { renderPdfBlob } from '@/utils/common/render-pdf-blob';
import { mapPrescriptionToPdfData } from '@/utils/pages/_app/patient-detail/prescription-pdf-mapper';

const getPrescriptionPdfBlob = createPdfBlobCache<DownloadPrescriptionOptions>(
  (options, locale) =>
    buildPdfPreviewCacheKey(locale, {
      options
    })
);

export async function downloadPrescription(
  options: DownloadPrescriptionOptions
) {
  await printCachedPdfDocument(
    (args) =>
      getPrescriptionPdfBlob(args, (ctx, innerArgs) =>
        renderPdfBlob(
          <PrescriptionPDF data={mapPrescriptionToPdfData(ctx, innerArgs)} />
        )
      ),
    options
  );
}

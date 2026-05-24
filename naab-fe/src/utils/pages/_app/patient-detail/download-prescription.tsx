import type { DownloadPrescriptionOptions } from '@/@types/pages/_app/patient-detail/download-prescription';
import { PrescriptionPDF } from '@/components/pages/_app/patient-detail/prescription-pdf';
import {
  createPdfBlobCache,
  printCachedPdfDocument,
  renderPdfBlob
} from '@/utils/common/pdf-document-pipeline';
import {
  getPrescriptionPreviewCacheKey,
  mapPrescriptionToPdfData
} from '@/utils/pages/_app/patient-detail/prescription-pdf-mapper';

const getPrescriptionPdfBlob = createPdfBlobCache<DownloadPrescriptionOptions>(
  getPrescriptionPreviewCacheKey,
  (ctx, innerArgs) =>
    renderPdfBlob(
      <PrescriptionPDF data={mapPrescriptionToPdfData(ctx, innerArgs)} />
    )
);

export async function downloadPrescription(
  options: DownloadPrescriptionOptions
) {
  await printCachedPdfDocument(getPrescriptionPdfBlob, options);
}

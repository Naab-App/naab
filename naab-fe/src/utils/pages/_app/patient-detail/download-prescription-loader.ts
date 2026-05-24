import type { DownloadPrescriptionOptions } from '@/@types/pages/_app/patient-detail/download-prescription';
import { createPdfLazyAction } from '@/utils/common/pdf-lazy-action';

export const downloadPrescriptionOnDemand =
  createPdfLazyAction<DownloadPrescriptionOptions>(() =>
    import('@/utils/pages/_app/patient-detail/download-prescription').then(
      (module) => module.downloadPrescription
    )
  );

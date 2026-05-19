import { createPdfLazyAction } from '@/utils/common/pdf-lazy-action';

type DownloadPrescriptionArgs = Parameters<
  typeof import('@/utils/pages/_app/patient-detail/download-prescription').downloadPrescription
>[0];

export const downloadPrescriptionOnDemand =
  createPdfLazyAction<DownloadPrescriptionArgs>(() =>
    import('@/utils/pages/_app/patient-detail/download-prescription').then(
      (module) => ({
        run: module.downloadPrescription
      })
    )
  );

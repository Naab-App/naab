export type DownloadPrescriptionArgs = Parameters<
  typeof import('@/utils/pages/_app/patient-detail/download-prescription').downloadPrescription
>[0];

export async function downloadPrescriptionOnDemand(
  args: DownloadPrescriptionArgs
) {
  const { downloadPrescription } =
    await import('@/utils/pages/_app/patient-detail/download-prescription');

  return downloadPrescription(args);
}

import { api } from '@/lib/app-data';
import type { PrescriptionResponse } from '@/lib/domain-types/prescriptions';
import { formatIsraelPalestinePhoneForLocalListDisplay } from '@/lib/common/normalize-israel-palestine-phone';
import type { QueryClient } from '@/lib/react-query-compat';
import type { PrescriptionPDFData } from '@/components/pages/_app/patient-detail/prescription-pdf';
import { printPdfBlob } from '@/utils/common/pdf-preview';
import { fetchCachedImageDataUri } from '@/utils/common/remote-assets';

interface DownloadPrescriptionOptions {
  prescription: PrescriptionResponse;
  patientName: string;
  patientPhone?: string | null;
  patientAge?: number | null;
  patientGender?: string | null;
  queryClient?: QueryClient;
}

export async function downloadPrescription(
  options: DownloadPrescriptionOptions
) {
  const [{ pdf }, { PrescriptionPDF, registerPrescriptionFonts }] =
    await Promise.all([
      import('@react-pdf/renderer'),
      import('@/components/pages/_app/patient-detail/prescription-pdf')
    ]);

  const clinicOpts = api.clinics.queryOptions.active();
  const prescriptionOpts = api.prescriptions.queryOptions.detail(
    options.prescription.id
  );

  const [activeClinic, prescriptionDetail] = await Promise.all([
    options.queryClient
      ? options.queryClient.fetchQuery(clinicOpts).catch(() => null)
      : api.clinics.functions.getActiveClinic().catch(() => null),
    options.queryClient
      ? options.queryClient.fetchQuery(prescriptionOpts).catch(() => null)
      : api.prescriptions.functions
          .getPrescription(options.prescription.id)
          .catch(() => null)
  ]);
  registerPrescriptionFonts();

  const effectivePrescription = prescriptionDetail ?? options.prescription;

  const clinicLogo = activeClinic?.logo
    ? await fetchCachedImageDataUri(activeClinic.logo, {
        queryClient: options.queryClient,
        grayscale: true
      })
    : null;

  const pdfData: PrescriptionPDFData = {
    patientName: options.patientName,
    patientPhone: options.patientPhone
      ? formatIsraelPalestinePhoneForLocalListDisplay(options.patientPhone)
      : options.patientPhone,
    patientAge: options.patientAge,
    patientGender: options.patientGender,
    dentistName: effectivePrescription.dentistName ?? '',
    clinicName: activeClinic?.name ?? 'Dental Clinic',
    clinicLogo,
    clinicalDiagnosis: effectivePrescription.clinicalDiagnosis,
    notes: effectivePrescription.notes,
    status: effectivePrescription.status,
    medications: effectivePrescription.medications ?? [],
    prescriptionDate: new Date(effectivePrescription.createdAt)
  };

  const blob = await pdf(<PrescriptionPDF data={pdfData} />).toBlob();
  printPdfBlob(blob);
}

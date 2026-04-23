import type { DownloadPrescriptionOptions } from '@/@types/pages/_app/patient-detail/download-prescription';
import { formatIsraelPalestinePhoneForLocalListDisplay } from '@/lib/common/normalize-israel-palestine-phone';
import { functions as clinicsFunctions } from '@/lib/convex/data/requests/clinics';
import { functions as prescriptionsFunctions } from '@/lib/convex/data/requests/prescriptions';
import type { PrescriptionPDFData } from '@/components/pages/_app/patient-detail/prescription-pdf';
import { printPdfBlob } from '@/utils/common/pdf-preview';
import { fetchCachedImageDataUri } from '@/utils/common/remote-assets';

export async function downloadPrescription(
  options: DownloadPrescriptionOptions
) {
  const [{ pdf }, { PrescriptionPDF, registerPrescriptionFonts }] =
    await Promise.all([
      import('@react-pdf/renderer'),
      import('@/components/pages/_app/patient-detail/prescription-pdf')
    ]);

  const [activeClinic, prescriptionDetail] = await Promise.all([
    clinicsFunctions.getActiveClinic().catch(() => null),
    prescriptionsFunctions
      .getPrescription(options.prescription.id)
      .catch(() => null)
  ]);
  registerPrescriptionFonts();

  const effectivePrescription = prescriptionDetail ?? options.prescription;

  const clinicLogo = activeClinic?.logo
    ? await fetchCachedImageDataUri(activeClinic.logo, {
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

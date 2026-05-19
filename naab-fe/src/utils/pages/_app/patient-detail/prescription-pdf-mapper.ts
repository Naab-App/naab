import type { DownloadPrescriptionOptions } from '@/@types/pages/_app/patient-detail/download-prescription';
import type { PrescriptionPDFData } from '@/@types/pages/_app/patient-detail/prescription-pdf/prescription-pdf';
import { type Locale, i18n } from '@/integrations/i18n/config';
import { formatIsraelPalestinePhoneForLocalListDisplay } from '@/utils/common/normalize-israel-palestine-phone';
import type { PdfRenderContext } from '@/utils/common/pdf-document-pipeline';

function getPatientGenderLabel(
  gender: string | null | undefined,
  locale: Locale
): string | null {
  if (!gender) {
    return null;
  }

  const normalizedGender = gender.toLowerCase();
  const t = i18n.getFixedT(locale);

  if (normalizedGender === 'male') {
    return t('patientDetail.patientInformation.gender.male');
  }

  if (normalizedGender === 'female') {
    return t('patientDetail.patientInformation.gender.female');
  }

  if (normalizedGender === 'other') {
    return t('patientDetail.patientInformation.gender.other');
  }

  if (normalizedGender === 'unknown') {
    return t('patientDetail.patientInformation.gender.unknown');
  }

  return gender.charAt(0).toUpperCase() + gender.slice(1);
}

function getPatientInfoLine(options: {
  age?: number | null;
  gender?: string | null;
  locale: Locale;
}): string | null {
  const parts: string[] = [];

  if (options.age) {
    parts.push(
      i18n.getFixedT(options.locale)(
        'patientDetail.prescriptions.pdf.ageYears',
        {
          count: options.age
        }
      )
    );
  }

  const genderLabel = getPatientGenderLabel(options.gender, options.locale);
  if (genderLabel) {
    parts.push(genderLabel);
  }

  return parts.length > 0 ? parts.join(' / ') : null;
}

export function mapPrescriptionToPdfData(
  ctx: PdfRenderContext,
  options: DownloadPrescriptionOptions
): PrescriptionPDFData {
  const effectivePrescription = options.prescription;
  const medicationCount = effectivePrescription.medications?.length ?? 0;
  const t = ctx.t;

  return {
    language: ctx.locale,
    labels: {
      documentType: t('patientDetail.prescriptions.pdf.documentType'),
      prescription: t('patientDetail.prescriptions.pdf.prescription'),
      issueDate: t('patientDetail.prescriptions.pdf.issueDate'),
      patient: t('patientDetail.prescriptions.pdf.patient'),
      prescribingDentist: t(
        'patientDetail.prescriptions.pdf.prescribingDentist'
      ),
      clinicalDiagnosis: t('patientDetail.prescriptions.pdf.clinicalDiagnosis'),
      drugName: t('patientDetail.prescriptions.pdf.drugName'),
      dosage: t('patientDetail.prescriptions.pdf.dosage'),
      route: t('patientDetail.prescriptions.pdf.route'),
      frequency: t('patientDetail.prescriptions.pdf.frequency'),
      duration: t('patientDetail.prescriptions.pdf.duration'),
      instructions: t('patientDetail.prescriptions.pdf.instructions'),
      additionalNotes: t('patientDetail.prescriptions.pdf.additionalNotes'),
      footerNote: t('patientDetail.prescriptions.pdf.footerNote'),
      signatureLabel: t('patientDetail.prescriptions.pdf.signatureLabel')
    },
    patientName: options.patientName,
    patientPhone: options.patientPhone
      ? formatIsraelPalestinePhoneForLocalListDisplay(options.patientPhone)
      : options.patientPhone,
    patientAge: options.patientAge,
    patientGender: options.patientGender,
    patientInfo: getPatientInfoLine({
      age: options.patientAge,
      gender: options.patientGender,
      locale: ctx.locale
    }),
    dentistName: effectivePrescription.dentistName ?? '',
    clinicName:
      ctx.clinic?.name ??
      t('patientDetail.prescriptions.pdf.defaultClinicName'),
    clinicLogo: ctx.clinicLogo,
    clinicalDiagnosis: effectivePrescription.clinicalDiagnosis,
    notes: effectivePrescription.notes,
    status: effectivePrescription.status,
    medicationCountLabel: t('patientDetail.prescriptions.medicationCount', {
      count: medicationCount
    }),
    medications: effectivePrescription.medications ?? [],
    prescriptionDate: new Date(effectivePrescription.createdAt)
  };
}

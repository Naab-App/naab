import type { DownloadPrescriptionOptions } from '@/@types/pages/_app/patient-detail/download-prescription';
import type { PrescriptionPDFData } from '@/@types/pages/_app/patient-detail/prescription-pdf/prescription-pdf';
import { formatIsraelPalestinePhoneForLocalListDisplay } from '@naab/shared/phone';
import {
  buildPdfPreviewCacheKey,
  type PdfRenderContext
} from '@/utils/common/pdf-document-pipeline';

const PATIENT_GENDER_LABEL_KEYS = {
  male: 'patientDetail.patientInformation.gender.male',
  female: 'patientDetail.patientInformation.gender.female',
  other: 'patientDetail.patientInformation.gender.other',
  unknown: 'patientDetail.patientInformation.gender.unknown'
} as const;

type PatientGenderKey = keyof typeof PATIENT_GENDER_LABEL_KEYS;

function getPatientGenderLabel(
  gender: string | null | undefined,
  t: PdfRenderContext['t']
): string | null {
  if (!gender) {
    return null;
  }

  const normalized = gender.toLowerCase();
  if (normalized in PATIENT_GENDER_LABEL_KEYS) {
    return t(
      PATIENT_GENDER_LABEL_KEYS[normalized as PatientGenderKey]
    );
  }

  return gender.charAt(0).toUpperCase() + gender.slice(1);
}

function getPatientInfoLine(
  t: PdfRenderContext['t'],
  age: number | null | undefined,
  gender: string | null | undefined
): string | null {
  const parts: string[] = [];

  if (age != null) {
    parts.push(
      t('patientDetail.prescriptions.pdf.ageYears', { count: age })
    );
  }

  const genderLabel = getPatientGenderLabel(gender, t);
  if (genderLabel) {
    parts.push(genderLabel);
  }

  return parts.length > 0 ? parts.join(' / ') : null;
}

export function getPrescriptionPreviewCacheKey(
  options: DownloadPrescriptionOptions,
  locale: Locale
): string {
  const { prescription } = options;

  return buildPdfPreviewCacheKey(locale, {
    prescriptionId: prescription.id,
    clinicalDiagnosis: prescription.clinicalDiagnosis,
    notes: prescription.notes,
    status: prescription.status,
    dentistName: prescription.dentistName,
    medications: prescription.medications ?? [],
    createdAt: prescription.createdAt,
    updatedAt: prescription.updatedAt,
    patientName: options.patientName,
    patientPhone: options.patientPhone ?? null,
    patientAge: options.patientAge ?? null,
    patientGender: options.patientGender ?? null
  });
}

export function mapPrescriptionToPdfData(
  ctx: PdfRenderContext,
  options: DownloadPrescriptionOptions
): PrescriptionPDFData {
  const prescription = options.prescription;
  const medications = prescription.medications ?? [];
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
    patientInfo: getPatientInfoLine(
      t,
      options.patientAge,
      options.patientGender
    ),
    dentistName: prescription.dentistName ?? '',
    clinicName:
      ctx.clinic?.name ??
      t('patientDetail.prescriptions.pdf.defaultClinicName'),
    clinicLogo: ctx.clinicLogo,
    clinicalDiagnosis: prescription.clinicalDiagnosis,
    notes: prescription.notes,
    status: prescription.status,
    medicationCountLabel: t('patientDetail.prescriptions.medicationCount', {
      count: medications.length
    }),
    medications,
    prescriptionDate: new Date(prescription.createdAt)
  };
}

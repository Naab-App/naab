import type { DownloadPrescriptionOptions } from '@/@types/pages/_app/patient-detail/download-prescription';
import {
  type Locale,
  ensureLocaleLoaded,
  i18n,
  resolveLocale
} from '@/integrations/i18n/config';
import type { PrescriptionPDFData } from '@/components/pages/_app/patient-detail/prescription-pdf';
import { formatIsraelPalestinePhoneForLocalListDisplay } from '@/utils/common/normalize-israel-palestine-phone';
import { printPdfBlob } from '@/utils/common/pdf-preview';
import {
  getCachedPdfActiveClinicSelection,
  getCachedPdfClinicLogo,
  warmPdfActiveClinicSelection,
  warmPdfPreviewBaseResources
} from '@/utils/common/pdf-preview-resources';

type PrescriptionPdfModule =
  typeof import('@/components/pages/_app/patient-detail/prescription-pdf');
type ReactPdfRendererModule = typeof import('@react-pdf/renderer');

interface PrescriptionPdfModules {
  pdf: ReactPdfRendererModule['pdf'];
  PrescriptionPDF: PrescriptionPdfModule['PrescriptionPDF'];
  registerPrescriptionFonts: PrescriptionPdfModule['registerPrescriptionFonts'];
}

let prescriptionPdfModulesPromise: Promise<PrescriptionPdfModules> | null =
  null;
const prescriptionPdfBlobCache = new Map<string, Promise<Blob>>();

function loadPrescriptionPdfModules(): Promise<PrescriptionPdfModules> {
  prescriptionPdfModulesPromise ??= Promise.all([
    import('@react-pdf/renderer'),
    import('@/components/pages/_app/patient-detail/prescription-pdf')
  ])
    .then(([rendererModule, prescriptionModule]) => ({
      pdf: rendererModule.pdf,
      PrescriptionPDF: prescriptionModule.PrescriptionPDF,
      registerPrescriptionFonts: prescriptionModule.registerPrescriptionFonts
    }))
    .catch((error) => {
      prescriptionPdfModulesPromise = null;

      throw error;
    });

  return prescriptionPdfModulesPromise;
}

function getPrescriptionPreviewCacheKey(
  options: DownloadPrescriptionOptions,
  locale: string
): string {
  const activeClinic = getCachedPdfActiveClinicSelection();

  return JSON.stringify({
    locale,
    clinicId: activeClinic?.id ?? null,
    clinicLogo: activeClinic?.logo ?? null,
    options
  });
}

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

export async function downloadPrescription(
  options: DownloadPrescriptionOptions
) {
  warmPdfPreviewBaseResources();

  const blob = await getPrescriptionPdfBlob(options);
  printPdfBlob(blob);
}

async function buildPrescriptionPdfBlob(
  options: DownloadPrescriptionOptions,
  locale: Locale
): Promise<Blob> {
  warmPdfPreviewBaseResources();

  const [{ pdf, PrescriptionPDF, registerPrescriptionFonts }] =
    await Promise.all([
      loadPrescriptionPdfModules(),
      ensureLocaleLoaded(locale)
    ]);

  registerPrescriptionFonts();

  const activeClinic = await warmPdfActiveClinicSelection();
  const effectivePrescription = options.prescription;
  const clinicLogo = getCachedPdfClinicLogo(activeClinic?.logo);
  const medicationCount = effectivePrescription.medications?.length ?? 0;
  const t = i18n.getFixedT(locale);

  const pdfData: PrescriptionPDFData = {
    language: locale,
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
      locale
    }),
    dentistName: effectivePrescription.dentistName ?? '',
    clinicName:
      activeClinic?.name ??
      t('patientDetail.prescriptions.pdf.defaultClinicName'),
    clinicLogo,
    clinicalDiagnosis: effectivePrescription.clinicalDiagnosis,
    notes: effectivePrescription.notes,
    status: effectivePrescription.status,
    medicationCountLabel: t('patientDetail.prescriptions.medicationCount', {
      count: medicationCount
    }),
    medications: effectivePrescription.medications ?? [],
    prescriptionDate: new Date(effectivePrescription.createdAt)
  };

  return pdf(<PrescriptionPDF data={pdfData} />).toBlob();
}

function getPrescriptionPdfBlob(
  options: DownloadPrescriptionOptions
): Promise<Blob> {
  const locale = resolveLocale(i18n.resolvedLanguage ?? i18n.language);
  const cacheKey = getPrescriptionPreviewCacheKey(options, locale);
  const cached = prescriptionPdfBlobCache.get(cacheKey);

  if (cached) {
    return cached;
  }

  const promise = buildPrescriptionPdfBlob(options, locale).catch((error) => {
    prescriptionPdfBlobCache.delete(cacheKey);

    throw error;
  });
  prescriptionPdfBlobCache.set(cacheKey, promise);

  return promise;
}

export function warmPrescriptionPreview(
  options: DownloadPrescriptionOptions
): void {
  warmPdfPreviewBaseResources();
  void getPrescriptionPdfBlob(options).catch(() => undefined);
}

export function warmPrescriptionPreviewResources(): void {
  warmPdfPreviewBaseResources();
  void loadPrescriptionPdfModules()
    .then(({ registerPrescriptionFonts }) => {
      registerPrescriptionFonts();
    })
    .catch(() => undefined);
}

import { useTranslation } from 'react-i18next';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import type { PatientAttachmentDropLayerHook } from '@/hooks/pages/_app/patient-detail/patient-attachment-drop-layer';
import { formatIsraelPalestinePhoneForLocalListDisplay } from '@/lib/common/normalize-israel-palestine-phone';
import { useAttachmentsSection } from '@/hooks/pages/_app/patient-detail/attachments-section';
import { usePatientAttachments } from '@/hooks/pages/_app/patient-detail/patient-attachments';
import { formatCurrency } from '@/utils/common/currency';
import { formatDateTime } from '@/utils/common/date-format';

type BadgeVariant =
  | 'default'
  | 'secondary'
  | 'destructive'
  | 'outline'
  | 'success'
  | 'warning';

export interface TabPatientInformationItem {
  label: string;
  value: string;
  href?: string;
  phoneDialRaw?: string;
  isMonospace?: boolean;
  isPlaceholder?: boolean;
  badgeVariant?: BadgeVariant;
  wide?: boolean;
}

export type TabPatientInformationHook = ReturnType<
  typeof useTabPatientInformation
>;

interface TabPatientInformationOptions {
  patientDetail: PatientDetailHook;
}

export function useTabPatientInformation(
  options: TabPatientInformationOptions
) {
  const { t, i18n } = useTranslation();
  const patient = options.patientDetail.patient;
  const notAvailable = t('patientDetail.patientInformation.notAvailable');
  const patientPhone = patient?.phone?.trim()
    ? formatIsraelPalestinePhoneForLocalListDisplay(patient.phone)
    : patient?.phone ?? null;

  const getTextValue = (value: string | null | undefined) => {
    const trimmed = value?.trim();
    if (trimmed) {
      return { value: trimmed, isPlaceholder: false };
    }

    return { value: notAvailable, isPlaceholder: true };
  };

  const getDateTimeValue = (value: string | null | undefined) => {
    if (!value) {
      return { value: notAvailable, isPlaceholder: true };
    }

    return {
      value: formatDateTime(i18n.language, value),
      isPlaceholder: false
    };
  };

  const genderLabels = {
    male: t('patientDetail.patientInformation.gender.male'),
    female: t('patientDetail.patientInformation.gender.female'),
    other: t('patientDetail.patientInformation.gender.other'),
    unknown: t('patientDetail.patientInformation.gender.unknown')
  };

  const getGenderLabel = (value: string | null | undefined) => {
    if (value === 'male' || value === 'female' || value === 'other') {
      return genderLabels[value];
    }

    return genderLabels.unknown;
  };

  const personalItems: TabPatientInformationItem[] = patient
    ? [
        {
          label: t('patientDetail.patientInformation.fields.fullName'),
          value: getTextValue(patient.name).value,
          isPlaceholder: getTextValue(patient.name).isPlaceholder,
          wide: true
        },
        {
          label: t('patientDetail.patientInformation.fields.gender'),
          value: getGenderLabel(patient.gender),
          isPlaceholder: !patient.gender
        },
        ...(patient.age != null
          ? [
              {
                label: t('patientDetail.patientInformation.fields.age'),
                value: String(patient.age),
                isPlaceholder: false
              }
            ]
          : []),
        {
          label: t('patientDetail.patientInformation.fields.availableBalance'),
          value: formatCurrency(patient.availableBalance ?? 0),
          isPlaceholder: false,
          badgeVariant: (Number(patient.availableBalance ?? 0) < 0
            ? 'destructive'
            : Number(patient.availableBalance ?? 0) > 0
              ? 'success'
              : 'default') as BadgeVariant
        }
      ]
    : [];

  const contactItems: TabPatientInformationItem[] = patient
    ? [
        {
          label: t('patientDetail.patientInformation.fields.phone'),
          value: getTextValue(patientPhone).value,
          isPlaceholder: getTextValue(patientPhone).isPlaceholder,
          phoneDialRaw: patient.phone?.trim() || undefined
        },
        {
          label: t('patientDetail.patientInformation.fields.email'),
          value: getTextValue(patient.email).value,
          isPlaceholder: getTextValue(patient.email).isPlaceholder,
          href: patient.email ? `mailto:${patient.email}` : undefined
        }
      ]
    : [];

  const addressItems: TabPatientInformationItem[] = patient
    ? [
        {
          label: t('patientDetail.patientInformation.fields.address'),
          value: getTextValue(patient.address).value,
          isPlaceholder: getTextValue(patient.address).isPlaceholder
        },
        {
          label: t('patientDetail.patientInformation.fields.city'),
          value: getTextValue(patient.city).value,
          isPlaceholder: getTextValue(patient.city).isPlaceholder
        },
        {
          label: t('patientDetail.patientInformation.fields.state'),
          value: getTextValue(patient.state).value,
          isPlaceholder: getTextValue(patient.state).isPlaceholder
        },
        {
          label: t('patientDetail.patientInformation.fields.postalCode'),
          value: getTextValue(patient.postalCode).value,
          isPlaceholder: getTextValue(patient.postalCode).isPlaceholder
        },
        {
          label: t('patientDetail.patientInformation.fields.country'),
          value: getTextValue(patient.country).value,
          isPlaceholder: getTextValue(patient.country).isPlaceholder
        }
      ]
    : [];

  const systemItems: TabPatientInformationItem[] = patient
    ? [
        {
          label: t('patientDetail.patientInformation.fields.createdAt'),
          value: getDateTimeValue(patient.createdAt).value,
          isPlaceholder: getDateTimeValue(patient.createdAt).isPlaceholder,
          isMonospace: true
        },
        {
          label: t('patientDetail.patientInformation.fields.updatedAt'),
          value: getDateTimeValue(patient.updatedAt).value,
          isPlaceholder: getDateTimeValue(patient.updatedAt).isPlaceholder,
          isMonospace: true
        }
      ]
    : [];

  const notesValue = patient?.notes?.trim()
    ? patient.notes
    : t('patientDetail.noNotes');

  return {
    patient,
    sections: {
      personal: {
        title: t('patientDetail.patientInformation.sections.personal'),
        items: personalItems
      },
      contact: {
        title: t('patientDetail.patientInformation.sections.contact'),
        items: contactItems
      },
      address: {
        title: t('patientDetail.patientInformation.sections.address'),
        items: addressItems
      },
      notes: {
        title: t('patientDetail.patientInformation.sections.notes'),
        value: notesValue
      },
      system: {
        title: t('patientDetail.patientInformation.sections.system'),
        items: systemItems
      },
      allergies: {
        title: t('patientAllergies.sectionTitle'),
        items: patient?.allergies ?? [],
        hasDangerAllergy: patient?.hasDangerAllergy ?? false
      },
      attachments: {
        title: t('patientDetail.attachments.title')
      }
    }
  };
}

export type TabPatientInformationPageHook = ReturnType<
  typeof useTabPatientInformationPage
>;

interface TabPatientInformationPageOptions {
  patientDetail: PatientDetailHook;
  attachmentDropLayer: PatientAttachmentDropLayerHook;
}

export function useTabPatientInformationPage(
  options: TabPatientInformationPageOptions
) {
  const { attachmentDropLayer } = options;
  const {
    canViewAttachments,
    canUploadAttachments,
    isStorageFull,
    storageLimit,
    openUploadDialog
  } = attachmentDropLayer;

  const tabPatientInformation = useTabPatientInformation({
    patientDetail: options.patientDetail
  });
  const patientAttachments = usePatientAttachments({
    patientDetail: options.patientDetail,
    enabled: canViewAttachments
  });
  const attachmentsSection = useAttachmentsSection({
    patientAttachments,
    storageLimit,
    patientId: options.patientDetail.patient?.id
  });

  return {
    ...tabPatientInformation,
    isUploadDialogOpen: options.patientDetail.isUploadDialogOpen,
    canViewAttachments,
    canUploadAttachments,
    isStorageFull,
    storageLimit,
    patientAttachments,
    attachmentsSection,
    openUploadDialog
  };
}

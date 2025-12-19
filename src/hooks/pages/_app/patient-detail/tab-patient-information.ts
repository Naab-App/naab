import { useTranslation } from 'react-i18next';

import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';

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
  isMonospace?: boolean;
  isPlaceholder?: boolean;
  badgeVariant?: BadgeVariant;
}

export type TabPatientInformationHook = ReturnType<typeof useTabPatientInformation>;

interface TabPatientInformationOptions {
  patientDetail: PatientDetailHook;
}

function formatDateSafe(locale: string, value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'short',
    day: '2-digit'
  }).format(date);
}

function formatDateTimeSafe(locale: string, value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(date);
}

export function useTabPatientInformation(options: TabPatientInformationOptions) {
  const { t, i18n } = useTranslation();
  const patient = options.patientDetail.patient;
  const notAvailable = t('patientDetail.patientInformation.notAvailable');

  const getTextValue = (value: string | null | undefined) => {
    const trimmed = value?.trim();
    if (trimmed) {
      return { value: trimmed, isPlaceholder: false };
    }
    return { value: notAvailable, isPlaceholder: true };
  };

  const getNumberValue = (value: number | null | undefined) => {
    if (value === null || value === undefined) {
      return { value: notAvailable, isPlaceholder: true };
    }
    return { value: String(value), isPlaceholder: false };
  };

  const getDateValue = (value: string | null | undefined) => {
    if (!value) {
      return { value: notAvailable, isPlaceholder: true };
    }
    return { value: formatDateSafe(i18n.language, value), isPlaceholder: false };
  };

  const getDateTimeValue = (value: string | null | undefined) => {
    if (!value) {
      return { value: notAvailable, isPlaceholder: true };
    }
    return { value: formatDateTimeSafe(i18n.language, value), isPlaceholder: false };
  };

  const getGenderLabel = (value: string | null | undefined) => {
    if (!value) {
      return t('patientDetail.patientInformation.gender.unknown');
    }
    return t(`patientDetail.patientInformation.gender.${value}`);
  };

  const getGenderBadgeVariant = (value: string | null | undefined): BadgeVariant => {
    if (value === 'male') {
      return 'default';
    }
    if (value === 'female') {
      return 'secondary';
    }
    if (value === 'other') {
      return 'outline';
    }
    return 'outline';
  };

  const personalItems: TabPatientInformationItem[] = patient
    ? [
        {
          label: t('patientDetail.patientInformation.fields.patientId'),
          value: getTextValue(patient.customId ?? options.patientDetail.patientId).value,
          isPlaceholder: getTextValue(patient.customId ?? options.patientDetail.patientId)
            .isPlaceholder,
          isMonospace: true
        },
        {
          label: t('patientDetail.patientInformation.fields.recordId'),
          value: getTextValue(patient.id).value,
          isPlaceholder: getTextValue(patient.id).isPlaceholder,
          isMonospace: true
        },
        {
          label: t('patientDetail.patientInformation.fields.firstName'),
          value: getTextValue(patient.firstName).value,
          isPlaceholder: getTextValue(patient.firstName).isPlaceholder
        },
        {
          label: t('patientDetail.patientInformation.fields.lastName'),
          value: getTextValue(patient.lastName).value,
          isPlaceholder: getTextValue(patient.lastName).isPlaceholder
        },
        {
          label: t('patientDetail.patientInformation.fields.fullName'),
          value: getTextValue(patient.name).value,
          isPlaceholder: getTextValue(patient.name).isPlaceholder
        },
        {
          label: t('patientDetail.patientInformation.fields.gender'),
          value: getGenderLabel(patient.gender),
          badgeVariant: getGenderBadgeVariant(patient.gender)
        },
        {
          label: t('patientDetail.patientInformation.fields.dateOfBirth'),
          value: getDateValue(patient.dateOfBirth).value,
          isPlaceholder: getDateValue(patient.dateOfBirth).isPlaceholder
        },
        {
          label: t('patientDetail.patientInformation.fields.age'),
          value: getNumberValue(patient.age).value,
          isPlaceholder: getNumberValue(patient.age).isPlaceholder
        }
      ]
    : [];

  const contactItems: TabPatientInformationItem[] = patient
    ? [
        {
          label: t('patientDetail.patientInformation.fields.phone'),
          value: getTextValue(patient.phone).value,
          isPlaceholder: getTextValue(patient.phone).isPlaceholder,
          href: patient.phone ? `tel:${patient.phone}` : undefined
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
          label: t('patientDetail.patientInformation.fields.photoUrl'),
          value: getTextValue(patient.avatar).value,
          isPlaceholder: getTextValue(patient.avatar).isPlaceholder,
          href: patient.avatar ?? undefined,
          isMonospace: true
        },
        {
          label: t('patientDetail.patientInformation.fields.primaryDentistId'),
          value: getTextValue(patient.primaryDentistId).value,
          isPlaceholder: getTextValue(patient.primaryDentistId).isPlaceholder,
          isMonospace: true
        },
        {
          label: t('patientDetail.patientInformation.fields.organizationId'),
          value: getTextValue(patient.organizationId).value,
          isPlaceholder: getTextValue(patient.organizationId).isPlaceholder,
          isMonospace: true
        },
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

  const notesValue = patient?.notes?.trim() ? patient.notes : t('patientDetail.noNotes');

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
      }
    }
  };
}



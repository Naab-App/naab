import { useTranslation } from 'react-i18next';

import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { formatDate, formatDateTime } from '@/utils/common';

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
    return {
      value: formatDate(i18n.language, value),
      isPlaceholder: false
    };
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
          isPlaceholder: getTextValue(patient.name).isPlaceholder
        },
        {
          label: t('patientDetail.patientInformation.fields.gender'),
          value: getGenderLabel(patient.gender),
          isPlaceholder: !patient.gender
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
      attachments: {
        title: t('patientDetail.attachments.title' as never)
      }
    }
  };
}

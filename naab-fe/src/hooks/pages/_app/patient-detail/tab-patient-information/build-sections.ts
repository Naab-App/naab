import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import type { TabPatientInformationItem } from '@/@types/pages/_app/patient-detail/tab-patient-information/patient-information-item';
import { formatCurrency } from '@/utils/common/currency';
import { formatDateTime } from '@/utils/common/date-format';
import { formatIsraelPalestinePhoneForLocalListDisplay } from '@/utils/common/normalize-israel-palestine-phone';
import type { TFunction } from 'i18next';

interface BuildPatientInformationSectionsOptions {
  patient: PatientDetailHook['patient'];
  t: TFunction;
  locale: string;
  canRefundBalance: boolean;
  openRefundBalanceDialog: () => void;
}

function getTextValue(
  value: string | null | undefined,
  notAvailable: string
): Pick<TabPatientInformationItem, 'value' | 'isPlaceholder'> {
  const trimmed = value?.trim();
  if (trimmed) {
    return { value: trimmed, isPlaceholder: false };
  }

  return { value: notAvailable, isPlaceholder: true };
}

function getDateTimeValue(
  value: string | null | undefined,
  locale: string,
  notAvailable: string
): Pick<TabPatientInformationItem, 'value' | 'isPlaceholder'> {
  if (!value) {
    return { value: notAvailable, isPlaceholder: true };
  }

  return {
    value: formatDateTime(locale, value),
    isPlaceholder: false
  };
}

function getGenderLabel(
  value: string | null | undefined,
  genderLabels: Record<'male' | 'female' | 'other' | 'unknown', string>
) {
  if (value === 'male' || value === 'female' || value === 'other') {
    return genderLabels[value];
  }

  return genderLabels.unknown;
}

export function buildPatientInformationSections(
  options: BuildPatientInformationSectionsOptions
) {
  const { patient, t, locale, canRefundBalance, openRefundBalanceDialog } =
    options;
  const notAvailable = t('patientDetail.patientInformation.notAvailable');
  const patientPhone = patient?.phone?.trim()
    ? formatIsraelPalestinePhoneForLocalListDisplay(patient.phone)
    : (patient?.phone ?? null);

  const genderLabels = {
    male: t('patientDetail.patientInformation.gender.male'),
    female: t('patientDetail.patientInformation.gender.female'),
    other: t('patientDetail.patientInformation.gender.other'),
    unknown: t('patientDetail.patientInformation.gender.unknown')
  };

  const personalItems: TabPatientInformationItem[] = patient
    ? [
        {
          label: t('patientDetail.patientInformation.fields.fullName'),
          ...getTextValue(patient.name, notAvailable)
        },
        {
          label: t('patientDetail.patientInformation.fields.gender'),
          value: getGenderLabel(patient.gender, genderLabels),
          isPlaceholder: !patient.gender
        },
        ...(patient.family
          ? [
              {
                label: t('patientDetail.patientInformation.fields.family'),
                ...getTextValue(patient.family.name, notAvailable)
              }
            ]
          : []),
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
          badgeVariant:
            Number(patient.availableBalance ?? 0) < 0
              ? 'destructive'
              : Number(patient.availableBalance ?? 0) > 0
                ? 'success'
                : 'default',
          action:
            Number(patient.availableBalance ?? 0) > 0 && canRefundBalance
              ? {
                  label: t('patientDetail.refundBalanceDialog.button'),
                  onClick: openRefundBalanceDialog
                }
              : undefined
        }
      ]
    : [];

  const contactItems: TabPatientInformationItem[] = patient
    ? [
        {
          label: t('patientDetail.patientInformation.fields.phone'),
          ...getTextValue(patientPhone, notAvailable),
          phoneDialRaw: patient.phone?.trim() || undefined
        },
        {
          label: t('patientDetail.patientInformation.fields.email'),
          ...getTextValue(patient.email, notAvailable),
          href: patient.email ? `mailto:${patient.email}` : undefined
        }
      ]
    : [];

  const addressItems: TabPatientInformationItem[] = patient
    ? [
        {
          label: t('patientDetail.patientInformation.fields.address'),
          ...getTextValue(patient.address, notAvailable)
        },
        {
          label: t('patientDetail.patientInformation.fields.city'),
          ...getTextValue(patient.city, notAvailable)
        },
        {
          label: t('patientDetail.patientInformation.fields.state'),
          ...getTextValue(patient.state, notAvailable)
        },
        {
          label: t('patientDetail.patientInformation.fields.postalCode'),
          ...getTextValue(patient.postalCode, notAvailable)
        },
        {
          label: t('patientDetail.patientInformation.fields.country'),
          ...getTextValue(patient.country, notAvailable)
        }
      ]
    : [];

  const systemItems: TabPatientInformationItem[] = patient
    ? [
        {
          label: t('patientDetail.patientInformation.fields.createdAt'),
          ...getDateTimeValue(patient.createdAt, locale, notAvailable),
          isMonospace: true
        },
        {
          label: t('patientDetail.patientInformation.fields.updatedAt'),
          ...getDateTimeValue(patient.updatedAt, locale, notAvailable),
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

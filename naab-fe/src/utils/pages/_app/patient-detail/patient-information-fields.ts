import type { TFunction } from 'i18next';
import type { BadgeProps } from '@/components/ui/badge';
import { formatDateTime } from '@/utils/common/date-format';

export type PatientInformationBadgeVariant = NonNullable<
  BadgeProps['variant']
>;

export interface PatientInformationFieldValue {
  value: string;
  isPlaceholder: boolean;
}

const PATIENT_GENDER_KEYS = ['male', 'female', 'other'] as const;

type PatientGender = (typeof PATIENT_GENDER_KEYS)[number];

function isPatientGender(value: string): value is PatientGender {
  return PATIENT_GENDER_KEYS.includes(value as PatientGender);
}

export function resolvePatientInformationTextValue(
  value: string | null | undefined,
  notAvailable: string
): PatientInformationFieldValue {
  const trimmed = value?.trim();
  if (trimmed) {
    return { value: trimmed, isPlaceholder: false };
  }

  return { value: notAvailable, isPlaceholder: true };
}

export function resolvePatientInformationDateTimeValue(
  value: string | null | undefined,
  language: string,
  notAvailable: string
): PatientInformationFieldValue {
  if (!value) {
    return { value: notAvailable, isPlaceholder: true };
  }

  return {
    value: formatDateTime(language, value),
    isPlaceholder: false
  };
}

export function resolveAvailableBalanceBadgeVariant(
  balance: number
): PatientInformationBadgeVariant {
  if (balance < 0) {
    return 'destructive';
  }

  if (balance > 0) {
    return 'success';
  }

  return 'default';
}

export function resolvePatientGenderLabel(
  value: string | null | undefined,
  t: TFunction
): string {
  if (value && isPatientGender(value)) {
    return t(`patientDetail.patientInformation.gender.${value}`);
  }

  return t('patientDetail.patientInformation.gender.unknown');
}

import type { BadgeStackItem } from '@/hooks/common/badge-stack';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import type { TFunction } from 'i18next';

interface BuildPatientHeaderBadgeItemsOptions {
  patient: PatientDetailHook['patient'];
  isOftenLate: boolean;
  t: TFunction;
}

export function buildPatientHeaderBadgeItems(
  options: BuildPatientHeaderBadgeItemsOptions
): BadgeStackItem[] {
  const items: BadgeStackItem[] = [];

  if ((options.patient?.allergies.length ?? 0) > 0) {
    items.push({
      key: 'allergies',
      variant: options.patient?.hasDangerAllergy ? 'destructive' : 'secondary',
      label: options.t('patientAllergies.hasAllergies')
    });
  }

  if (options.isOftenLate) {
    items.push({
      key: 'often-late',
      variant: 'warning',
      label: options.t('patientDetail.badges.oftenLate')
    });
  }

  return items;
}

export function resolvePatientLateVisitCount(
  lateVisits: number | undefined,
  nestedLateVisits: number | undefined
): number {
  return lateVisits ?? nestedLateVisits ?? 0;
}

export function isPatientOftenLate(lateVisitCount: number): boolean {
  return lateVisitCount >= 3;
}

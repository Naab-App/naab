import type { BadgeStackItem } from '@/hooks/common/badge-stack';
import type { TFunction } from 'i18next';

const OFTEN_LATE_VISIT_THRESHOLD = 3;

interface BuildPatientHeaderBadgeItemsOptions {
  allergyCount: number;
  hasDangerAllergy: boolean;
  lateVisits: number;
  t: TFunction;
}

export function buildPatientHeaderBadgeItems(
  options: BuildPatientHeaderBadgeItemsOptions
): BadgeStackItem[] {
  const items: BadgeStackItem[] = [];

  if (options.allergyCount > 0) {
    items.push({
      key: 'allergies',
      variant: options.hasDangerAllergy ? 'destructive' : 'secondary',
      label: options.t('patientAllergies.hasAllergies')
    });
  }

  if (options.lateVisits >= OFTEN_LATE_VISIT_THRESHOLD) {
    items.push({
      key: 'often-late',
      variant: 'warning',
      label: options.t('patientDetail.badges.oftenLate')
    });
  }

  return items;
}

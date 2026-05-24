import { useMemo } from 'react';
import type { BadgeProps } from '@/components/ui/badge';
import type { PatientAllergyItem } from '@/lib/convex/data/allergies/types';
import { getAllergyDangerBadgeVariant } from '@/utils/common/allergy-badge';

export interface AllergySectionBadgeItem {
  id: string;
  name: string;
  variant: NonNullable<BadgeProps['variant']>;
}

interface UseAllergiesSectionOptions {
  items: PatientAllergyItem[];
}

export function useAllergiesSection(options: UseAllergiesSectionOptions) {
  const badges = useMemo(
    () =>
      options.items.map((item) => ({
        id: item.id,
        name: item.name,
        variant: getAllergyDangerBadgeVariant(item.dangerLevel)
      })),
    [options.items]
  );

  return { badges };
}

import type { BadgeProps } from '@/components/ui/badge';
import type { DangerLevel } from '@/lib/convex/data/allergies/types';

function isAllergyDanger(dangerLevel: DangerLevel): boolean {
  return dangerLevel === 'danger';
}

export function getAllergyDangerBadgeVariant(
  dangerLevel: DangerLevel
): NonNullable<BadgeProps['variant']> {
  return isAllergyDanger(dangerLevel) ? 'destructive' : 'secondary';
}

export function getAllergyDangerTagInteractionClassName(
  dangerLevel: DangerLevel
): string {
  return isAllergyDanger(dangerLevel)
    ? 'hover:bg-[color-mix(in_oklab,var(--error-bg),black_8%)] active:bg-[color-mix(in_oklab,var(--error-bg),black_14%)]'
    : 'hover:bg-secondary-active active:bg-[color-mix(in_oklab,var(--secondary-active),black_5%)]';
}

export function getAllergyDangerOptionDotClassName(
  dangerLevel: DangerLevel
): string {
  return isAllergyDanger(dangerLevel) ? 'bg-error' : 'bg-primary';
}

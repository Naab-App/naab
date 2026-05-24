import { memo } from 'react';
import { Badge } from '@/components/ui/badge';
import type { PatientHeaderHook } from '@/hooks/pages/_app/patient-detail/patient-header';
import { areBadgeStacksEqual } from '@/utils/pages/_app/patient-detail/patient-header-memo';

interface PatientAvatarBadgeStackProps {
  badgeStack: PatientHeaderHook['badgeStack'];
}

function PatientAvatarBadgeStackComponent(props: PatientAvatarBadgeStackProps) {
  if (
    props.badgeStack.total === 0 ||
    !props.badgeStack.activeBadge
  ) {
    return null;
  }

  return (
    <div className="absolute -bottom-1.5 inset-x-0 flex justify-center rounded-md">
      <Badge
        variant={props.badgeStack.activeBadge.variant}
        className="text-[10px] leading-tight px-1.5 py-0.5 whitespace-nowrap"
      >
        {props.badgeStack.activeBadge.label}
      </Badge>
    </div>
  );
}

export const PatientAvatarBadgeStack = memo(
  PatientAvatarBadgeStackComponent,
  (prev, next) => areBadgeStacksEqual(prev.badgeStack, next.badgeStack)
);

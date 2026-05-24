import { FirstAidKitIcon, ToothIcon } from '@phosphor-icons/react';
import {
  visitCardChipStaticClass,
  visitCardChipStaticContentClass,
  visitCardTallChipClass
} from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-visit-card/visit-card-styles';
import { cn } from '@/utils/common/cn';

interface SidebarSummaryChipProps {
  icon: typeof ToothIcon | typeof FirstAidKitIcon;
  count: number;
  label: string;
  isTall?: boolean;
}

export function SidebarSummaryChip(props: SidebarSummaryChipProps) {
  const Icon = props.icon;

  return (
    <div
      className={cn(
        props.isTall ? visitCardTallChipClass : visitCardChipStaticClass,
        props.isTall && visitCardChipStaticContentClass
      )}
    >
      <Icon
        size={16}
        weight="duotone"
        className="size-4 shrink-0 text-text-primary"
      />
      <span className="min-w-0 flex-1 text-start">
        <span className="text-text-primary">{props.label}</span>{' '}
        <span
          className="font-medium text-text-primary tabular-nums"
          dir="ltr"
          translate="no"
        >
          ({props.count})
        </span>
      </span>
    </div>
  );
}

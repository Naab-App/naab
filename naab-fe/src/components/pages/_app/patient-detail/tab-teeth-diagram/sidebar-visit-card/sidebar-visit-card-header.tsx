import type { VisitResponse } from '@/lib/convex/data/visits';
import type { TFunction } from 'i18next';
import { TrashIcon } from '@phosphor-icons/react';
import { VisitCardScheduleText } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-visit-card/visit-card-schedule-text';
import { IconButton } from '@/components/ui/icon-button';

interface SidebarVisitCardHeaderProps {
  deleteTooltip: string;
  locale: string;
  notScheduledLabel: string;
  onDelete: () => void;
  t: TFunction;
  visit: VisitResponse;
}

export function SidebarVisitCardHeader(props: SidebarVisitCardHeaderProps) {
  return (
    <div className="flex min-h-6 items-center justify-between gap-2">
      <VisitCardScheduleText
        visit={props.visit}
        locale={props.locale}
        notScheduledLabel={props.notScheduledLabel}
        t={props.t}
      />
      <IconButton
        icon={TrashIcon}
        tooltip={props.deleteTooltip}
        variant="emptyDestructive"
        size="equal"
        className="size-7 shrink-0"
        iconProps={{ className: 'size-4' }}
        onClick={(event) => {
          event.stopPropagation();
          props.onDelete();
        }}
      />
    </div>
  );
}

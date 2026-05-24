import { memo } from 'react';
import type { VisitResponse } from '@/lib/convex/data/visits';
import { CalendarIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { DateTimePicker } from '@/components/common/date-time-picker/date-time-picker';
import { TruncateText } from '@/components/common/truncate-text';
import {
  WORKSPACE_OUTLINE_CONTROL_CLASS
} from '@/components/pages/_app/patient-detail/tab-teeth-diagram/teeth-diagram-workspace-constants';
import { Button } from '@/components/ui/button';
import { useSidebarVisitCard } from '@/hooks/pages/_app/patient-detail/sidebar-visit-card';
import { formatVisitScheduleLabel } from '@/utils/pages/_app/patient-detail/visit-schedule-label';
import type { VisitStockItem } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { cn } from '@/utils/common/cn';

interface TeethDiagramWorkspaceDateToolbarProps {
  visit: VisitResponse;
  dentists: TeethDiagramHook['dentistOptions'];
  branches: TeethDiagramHook['branchOptions'];
  onUpdateVisit: TeethDiagramHook['updateVisit'];
  locale: string;
  useVisits?: boolean;
  notScheduledLabel: string;
  stockItems: VisitStockItem[];
}

function TeethDiagramWorkspaceDateToolbar(
  props: TeethDiagramWorkspaceDateToolbarProps
) {
  const { t } = useTranslation();
  const card = useSidebarVisitCard({
    visit: props.visit,
    branches: props.branches,
    stockItems: props.stockItems,
    onUpdateVisit: props.onUpdateVisit
  });

  const visitDateLabel = formatVisitScheduleLabel({
    visit: props.visit,
    locale: props.locale,
    notScheduledLabel: props.notScheduledLabel,
    includeDuration: true,
    t
  });

  return (
    <>
      <div className="flex w-full shrink-0 items-center">
        <Button
          ref={card.datePickerTriggerRef}
          type="button"
          variant="outline"
          size="sm"
          prefixIcon={CalendarIcon}
          prefixIconProps={{ className: 'size-4', weight: 'duotone' }}
          className={cn(
            WORKSPACE_OUTLINE_CONTROL_CLASS,
            'w-fit max-w-fit shrink-0'
          )}
          onClick={() => card.setIsDatePickerOpen(true)}
        >
          <TruncateText className="min-w-0 text-start">
            {visitDateLabel}
          </TruncateText>
        </Button>
      </div>
      <DateTimePicker
        open={card.isDatePickerOpen}
        onOpenChange={card.setIsDatePickerOpen}
        value={card.dateValue}
        onChange={card.handleDateChange}
        duration={card.duration}
        onDurationChange={card.handleDurationChange}
        triggerRef={card.datePickerTriggerRef}
      />
    </>
  );
}

function areDateToolbarPropsEqual(
  previousProps: TeethDiagramWorkspaceDateToolbarProps,
  nextProps: TeethDiagramWorkspaceDateToolbarProps
): boolean {
  return (
    previousProps.visit === nextProps.visit &&
    previousProps.dentists === nextProps.dentists &&
    previousProps.branches === nextProps.branches &&
    previousProps.onUpdateVisit === nextProps.onUpdateVisit &&
    previousProps.locale === nextProps.locale &&
    previousProps.useVisits === nextProps.useVisits &&
    previousProps.notScheduledLabel === nextProps.notScheduledLabel &&
    previousProps.stockItems === nextProps.stockItems
  );
}

export const MemoizedTeethDiagramWorkspaceDateToolbar = memo(
  TeethDiagramWorkspaceDateToolbar,
  areDateToolbarPropsEqual
);

interface UnselectedVisitDateToolbarProps {
  notScheduledLabel: string;
}

export function UnselectedVisitDateToolbar(props: UnselectedVisitDateToolbarProps) {
  return (
    <div className="flex w-full shrink-0 items-center">
      <Button
        type="button"
        variant="outline"
        size="sm"
        prefixIcon={CalendarIcon}
        prefixIconProps={{ className: 'size-4', weight: 'duotone' }}
        className={cn(
          WORKSPACE_OUTLINE_CONTROL_CLASS,
          'w-fit max-w-fit shrink-0'
        )}
        disabled
      >
        <TruncateText className="min-w-0 text-start">
          {props.notScheduledLabel}
        </TruncateText>
      </Button>
    </div>
  );
}

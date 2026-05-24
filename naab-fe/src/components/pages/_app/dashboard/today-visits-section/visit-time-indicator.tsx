import { CountDown } from '@/components/common/count-down';
import type { VisitTimingState } from '@/components/pages/_app/dashboard/today-visits-section/visit.helpers';
import { useVisitTimeIndicator } from '@/hooks/pages/_app/dashboard/visit-time-indicator';
import { cn } from '@/utils/common/cn';

interface VisitTimeIndicatorProps {
  startTime: Date;
  timeLabel: string;
  keepHoverState: boolean;
  timing: VisitTimingState;
}

export function VisitTimeIndicator(props: VisitTimeIndicatorProps) {
  const visitTimeIndicator = useVisitTimeIndicator({
    startTime: props.startTime
  });
  const isUpcoming = props.timing.isUpcoming;
  const pinned = props.keepHoverState;
  const expandWidth = isUpcoming && visitTimeIndicator.hasHoursSegment;

  return (
    <div
      className={cn(
        'relative flex justify-center items-center h-11 w-20 shrink-0 transition-all duration-250 rounded-3xl px-4 overflow-hidden',
        props.timing.isPast && 'bg-muted',
        props.timing.isCurrent && 'bg-secondary',
        isUpcoming &&
          cn(
            'bg-secondary',
            pinned ? 'bg-error-bg' : 'group-hover:bg-error-bg',
            expandWidth && (pinned ? 'w-[90px]' : 'group-hover:w-[90px]')
          )
      )}
    >
      <p
        className={cn(
          'absolute transition-all duration-250 font-medium text-base',
          props.timing.isPast && 'text-muted-foreground translate-y-0',
          props.timing.isCurrent && 'text-secondary-foreground translate-y-0',
          isUpcoming &&
            cn(
              'text-secondary-foreground',
              pinned
                ? '-translate-y-8'
                : 'translate-y-0 group-hover:-translate-y-8'
            )
        )}
      >
        {props.timeLabel}
      </p>
      {isUpcoming && (
        <CountDown
          targetDate={props.startTime}
          className={cn(
            'absolute transition-all duration-250 text-error text-sm',
            pinned
              ? 'translate-y-0'
              : 'translate-y-8.5 group-hover:translate-y-0'
          )}
          onDisplaySegmentsChange={
            visitTimeIndicator.handleDisplaySegmentsChange
          }
        />
      )}
    </div>
  );
}
import type { CountDownSegment } from '@/components/common/count-down';
import { CountDown } from '@/components/common/count-down';
import type { VisitTimingState } from '@/components/pages/_app/dashboard/today-visits-section/visit.helpers';
import { cn } from '@/utils/common/cn';

interface VisitTimeIndicatorProps {
  startTime: Date;
  timeLabel: string;
  keepHoverState: boolean;
  hasHoursSegment: boolean;
  timing: VisitTimingState;
  onDisplaySegmentsChange: (segments: CountDownSegment[]) => void;
}

export function VisitTimeIndicator(props: VisitTimeIndicatorProps) {
  const { timing } = props;
  const showCountdown = timing.isUpcoming;
  const shouldExpandWidth = showCountdown && props.hasHoursSegment;

  return (
    <div
      className={cn(
        'relative flex justify-center items-center h-11 w-[73px] min-w-[60px] transition-all duration-250 rounded-3xl px-4 overflow-hidden',
        timing.isPast && 'bg-muted',
        timing.isCurrent && 'bg-secondary',
        showCountdown && 'bg-secondary group-hover:bg-error-bg',
        showCountdown && props.keepHoverState && 'bg-error-bg',
        shouldExpandWidth && 'group-hover:w-[90px]',
        shouldExpandWidth && props.keepHoverState && 'w-[90px]'
      )}
    >
      <p
        className={cn(
          'absolute transition-all duration-250 font-medium text-base',
          timing.isPast && 'text-muted-foreground translate-y-0',
          timing.isCurrent && 'text-secondary-foreground translate-y-0',
          showCountdown &&
            !props.keepHoverState &&
            'translate-y-0 group-hover:-translate-y-8 text-secondary-foreground',
          showCountdown &&
            props.keepHoverState &&
            '-translate-y-8 text-secondary-foreground'
        )}
      >
        {props.timeLabel}
      </p>
      {showCountdown && (
        <CountDown
          targetDate={props.startTime}
          className={cn(
            'absolute transition-all duration-250 text-error text-sm',
            props.keepHoverState
              ? 'translate-y-0'
              : 'translate-y-8.5 group-hover:translate-y-0'
          )}
          onDisplaySegmentsChange={props.onDisplaySegmentsChange}
        />
      )}
    </div>
  );
}

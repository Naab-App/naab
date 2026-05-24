import type { CountDownSegment } from '@/components/common/count-down';
import { CountDown } from '@/components/common/count-down';
import type { VisitTimingState } from '@/components/pages/_app/dashboard/today-visits-section/visit.helpers';
import { useTouchScreen } from '@/hooks/common/touch-screen';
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
  const touchScreen = useTouchScreen();
  const showCountdown = timing.isUpcoming && !touchScreen.isPrimaryTouch;
  const shouldExpandWidth = showCountdown && props.hasHoursSegment;

  return (
    <div
      className={cn(
        'relative flex justify-center items-center h-11 w-20 shrink-0 rounded-3xl px-4 overflow-hidden',
        !touchScreen.isPrimaryTouch && 'transition-all duration-250',
        timing.isPast && 'bg-muted',
        timing.isCurrent && 'bg-secondary',
        timing.isUpcoming &&
          touchScreen.isPrimaryTouch &&
          'bg-secondary',
        showCountdown && 'bg-secondary group-hover:bg-error-bg',
        showCountdown && props.keepHoverState && 'bg-error-bg',
        shouldExpandWidth && 'group-hover:w-[90px]',
        shouldExpandWidth && props.keepHoverState && 'w-[90px]'
      )}
    >
      <p
        className={cn(
          'absolute font-medium text-base',
          !touchScreen.isPrimaryTouch && 'transition-all duration-250',
          timing.isPast && 'text-muted-foreground translate-y-0',
          timing.isCurrent && 'text-secondary-foreground translate-y-0',
          timing.isUpcoming &&
            touchScreen.isPrimaryTouch &&
            'text-secondary-foreground translate-y-0',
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
            'absolute text-error text-sm',
            !touchScreen.isPrimaryTouch && 'transition-all duration-250',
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

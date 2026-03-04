import { cn } from '@/utils/common/cn';

interface EventDropIndicatorProps {
  snappedOffsetY: number;
  dayOffset: number;
  hasConflict?: boolean;
}

export function EventDropIndicator(props: EventDropIndicatorProps) {
  return (
    <div
      className="absolute inset-x-0 h-full px-1"
      style={{
        top: props.snappedOffsetY,
        transform: `translateX(${props.dayOffset * 100}%)`,
        pointerEvents: 'none'
      }}
    >
      <div
        className={cn(
          'mx-1 h-full rounded-md border-2 border-dashed',
          props.hasConflict
            ? 'border-(--error) bg-error-bg'
            : 'border-primary bg-primary/20'
        )}
      />
    </div>
  );
}

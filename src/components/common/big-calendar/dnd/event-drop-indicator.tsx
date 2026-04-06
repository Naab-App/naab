import { cn } from '@/utils/common/cn';

interface EventDropIndicatorProps {
  snappedOffsetY: number;
  dayOffset: number;
  hasConflict?: boolean;
  variant?: 'default' | 'flush';
}

export function EventDropIndicator(props: EventDropIndicatorProps) {
  const variant = props.variant ?? 'default';
  const isFlush = variant === 'flush';

  return (
    <div
      className={cn(
        'absolute h-full',
        isFlush ? 'inset-0' : 'inset-x-0 px-1'
      )}
      style={{
        top: props.snappedOffsetY,
        transform: `translateX(${props.dayOffset * 100}%)`,
        pointerEvents: 'none'
      }}
    >
      <div
        className={cn(
          'h-full rounded-md border-2 border-dashed bg-transparent',
          !isFlush && 'mx-1',
          props.hasConflict ? 'border-(--error)' : 'border-primary'
        )}
      />
    </div>
  );
}

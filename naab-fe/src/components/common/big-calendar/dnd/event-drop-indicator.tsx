import { cn } from '@/utils/common/cn';

interface EventDropIndicatorProps {
  hasConflict?: boolean;
  variant?: 'default' | 'flush';
}

export function EventDropIndicator(props: EventDropIndicatorProps) {
  const isFlush = (props.variant ?? 'default') === 'flush';

  return (
    <div
      className={cn(
        'pointer-events-none absolute h-full rounded-md border-2 border-dashed bg-transparent',
        isFlush ? 'inset-0' : 'inset-x-0 px-1 mx-1',
        props.hasConflict ? 'border-(--error)' : 'border-primary'
      )}
    />
  );
}

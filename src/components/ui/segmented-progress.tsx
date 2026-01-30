import { cn } from '@/utils/common';

interface Segment {
  value: number;
  color: string;
}

interface SegmentedProgressProps {
  segments: Segment[];
  className?: string;
  height?: string;
}

export function SegmentedProgress(props: SegmentedProgressProps) {
  const total = props.segments.reduce((sum, segment) => sum + segment.value, 0);

  if (total === 0) {
    return (
      <div
        className={cn(
          'w-full rounded-full bg-background-muted overflow-hidden',
          props.height ?? 'h-2',
          props.className
        )}
      />
    );
  }

  return (
    <div
      className={cn(
        'flex w-full rounded-full overflow-hidden',
        props.height ?? 'h-2',
        props.className
      )}
    >
      {props.segments.map((segment, index) => {
        const percentage = (segment.value / total) * 100;
        if (percentage === 0) return null;

        return (
          <div
            key={index}
            className="h-full transition-all duration-300"
            style={{
              width: `${percentage}%`,
              backgroundColor: segment.color
            }}
          />
        );
      })}
    </div>
  );
}

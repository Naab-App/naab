import { ScrollableCardStrip } from '@/components/common/scrollable-card-strip';
import { Skeleton } from '@/components/ui/skeleton';

interface StatCardStripSkeletonProps {
  count: number;
  className?: string;
}

export function StatCardStripSkeleton(props: StatCardStripSkeletonProps) {
  return (
    <ScrollableCardStrip className={props.className}>
      {Array.from({ length: props.count }, (_, index) => (
        <Skeleton
          key={index}
          className="h-28 w-[min(100%,18rem)] shrink-0 rounded-2xl"
        />
      ))}
    </ScrollableCardStrip>
  );
}

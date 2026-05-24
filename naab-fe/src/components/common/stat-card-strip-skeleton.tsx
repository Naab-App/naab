import { ScrollableCardStrip } from '@/components/common/scrollable-card-strip';
import { Skeleton } from '@/components/ui/skeleton';

export function StatCardStripSkeleton(props: {
  count: number;
  className?: string;
}) {
  return (
    <ScrollableCardStrip className={props.className}>
      {Array.from({ length: props.count }, (_, index) => (
        <Skeleton
          key={index}
          className="h-28 shrink-0 snap-start flex-[1_0_100%] rounded-xl"
        />
      ))}
    </ScrollableCardStrip>
  );
}

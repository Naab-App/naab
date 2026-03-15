import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/utils/common/cn';

interface StatCardSkeletonProps {
  className?: string;
}

export function StatCardSkeleton(props: StatCardSkeletonProps) {
  return (
    <Card
      className={cn(
        'group border snap-start transition-transform duration-300 p-3 md:p-4',
        'flex-[1_0_100%]',
        '@[480px]:flex-[1_0_calc(50%-0.5*var(--stat-gap))]',
        '@[720px]:flex-[1_0_calc(33.333%-0.667*var(--stat-gap))]',
        '@[960px]:flex-[1_0_calc(25%-0.75*var(--stat-gap))]',
        props.className
      )}
    >
      <CardContent className="flex flex-row items-center gap-2.5 md:gap-x-4 p-0">
        <Skeleton className="size-10 md:size-12 rounded-lg md:rounded-xl shrink-0" />
        <div className="flex flex-1 flex-col gap-y-1 md:gap-y-1.5 min-w-0">
          <Skeleton className="h-4 w-24 rounded-md" />
          <Skeleton className="h-6 md:h-7 w-32 rounded-md" />
        </div>
      </CardContent>
    </Card>
  );
}

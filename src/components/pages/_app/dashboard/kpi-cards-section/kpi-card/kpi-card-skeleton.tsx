import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export function KpiCardSkeleton() {
  return (
    <Card
      className="group shrink-0 snap-start text-text-primary gap-y-1 md:gap-y-3 border transition-transform duration-300 p-3 md:py-4 md:px-5 flex-[0_0_100%] @[334px]:flex-[0_0_calc(50%-0.5*var(--kpi-gap))] @[752px]:flex-[0_0_calc(33.333%-0.667*var(--kpi-gap))]"
    >
      <CardHeader className="flex justify-between items-center gap-1 p-0 md:p-0">
        <div className="flex items-center gap-x-2 md:gap-x-2 min-w-0">
          <Skeleton className="size-5 rounded-md shrink-0" />
          <Skeleton className="h-4 w-24 rounded-md" />
        </div>
        <Skeleton className="hidden md:block h-7 w-10 rounded-3xl shrink-0" />
      </CardHeader>
      <CardContent className="flex flex-col justify-between items-start gap-0 md:gap-1 p-0">
        <Skeleton className="h-8 w-28 rounded-md" />
        <Skeleton className="hidden md:block h-3.5 w-32 rounded-md" />
      </CardContent>
    </Card>
  );
}

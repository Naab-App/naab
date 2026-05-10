import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export function TodayVisitsSkeleton() {
  return (
    <div className="flex flex-col gap-y-2">
      {Array.from({ length: 3 }, (_, i) => (
        <Card key={i} padding="compact">
          <CardContent className="flex gap-x-3 items-center p-0">
            <Skeleton className="h-11 w-[73px] shrink-0 rounded-3xl" />
            <div className="flex flex-col gap-y-1 ms-1 min-w-0">
              <Skeleton className="h-4 w-24 rounded-md" />
              <Skeleton className="h-3.5 w-16 rounded-md" />
            </div>
            <Skeleton className="ms-auto size-5 shrink-0 rounded-sm" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

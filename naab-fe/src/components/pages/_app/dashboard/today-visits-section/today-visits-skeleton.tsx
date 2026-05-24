import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export function TodayVisitsSkeleton() {
  return (
    <div className="flex flex-col gap-y-2">
      {Array.from({ length: 3 }, (_, index) => (
        <Card key={index} padding="compact">
          <CardContent className="flex gap-x-3 items-center p-0">
            <Skeleton className="h-11 w-20 shrink-0 rounded-3xl" />
            <div className="flex flex-col ms-1 min-w-0">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-3.5 w-16" />
            </div>
            <Skeleton className="ms-auto size-5 shrink-0 rounded-sm" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

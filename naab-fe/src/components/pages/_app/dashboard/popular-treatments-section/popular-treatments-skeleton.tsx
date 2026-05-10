import { Skeleton } from '@/components/ui/skeleton';

export function PopularTreatmentsSkeleton() {
  return (
    <div className="rounded-lg bg-background-surface px-3 py-2.5">
      <Skeleton className="h-7 w-full rounded-lg" />
    </div>
  );
}

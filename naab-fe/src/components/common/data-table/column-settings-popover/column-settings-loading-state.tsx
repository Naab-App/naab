import { Skeleton } from '@/components/ui/skeleton';

export function ColumnSettingsLoadingState() {
  return (
    <>
      {Array.from({ length: 6 }, (_, index) => (
        <div
          key={index}
          className="flex min-h-7 items-center gap-2 px-2 py-2"
        >
          <Skeleton className="size-4 shrink-0 rounded-sm" />
          <Skeleton className="h-3.5 flex-1 rounded-sm" />
        </div>
      ))}
    </>
  );
}

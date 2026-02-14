import { Skeleton } from '@/components/ui/skeleton';

export function ColumnSettingsLoadingState() {
  return (
    <div className="flex flex-col">
      {Array.from({ length: 6 }).map((_, index) => (
        <div
          key={`column-settings-loading-${index}`}
          className="flex items-center gap-2 rounded-md px-2 py-1.5"
        >
          <Skeleton className="size-5 rounded-sm" />
          <Skeleton className="h-3.5 flex-1 rounded-sm" />
          <Skeleton className="size-7 rounded-sm" />
        </div>
      ))}
    </div>
  );
}

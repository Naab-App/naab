import { LoadingSpinner } from '@/components/common/loading-spinner';

export function ChartLoading() {
  return (
    <div className="mx-auto aspect-square w-full max-w-[260px] min-h-[220px] flex items-center justify-center">
      <LoadingSpinner size="md" />
    </div>
  );
}

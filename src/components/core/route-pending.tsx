import { LoadingSpinner } from '@/components/common/loading-spinner';

export function RoutePending() {
  return (
    <div className="flex min-h-dvh w-full items-center justify-center p-6">
      <LoadingSpinner size="lg" color="primary" />
    </div>
  );
}

import { LoadingSpinner } from '@/components/common/loading-spinner';

function ClinicPageFallback() {
  return (
    <div className="flex items-center justify-center h-full w-full">
      <LoadingSpinner size="lg" />
    </div>
  );
}

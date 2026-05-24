import { LoadingSpinner } from '@/components/common/loading-spinner';
import { cn } from '@/utils/common/cn';

interface TableLoadingOverlayProps {
  isActive: boolean;
}

export function TableLoadingOverlay(props: TableLoadingOverlayProps) {
  return (
    <div
      className={cn(
        'absolute inset-0 z-10 flex items-center justify-center pointer-events-none bg-background/40 rounded-xl transition-opacity duration-300 ease-out',
        props.isActive ? 'opacity-100' : 'opacity-0'
      )}
    >
      <LoadingSpinner color="primary" size="xs" removePadding />
    </div>
  );
}

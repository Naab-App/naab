import { LoadingSpinner } from '@/components/common/loading-spinner';
import { cn } from '@/utils/common';

interface TableLoadingOverlayProps {
  isActive: boolean;
  className?: string;
}

export function TableLoadingOverlay(props: TableLoadingOverlayProps) {
  return (
    <div
      className={cn(
        'absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-background/40 backdrop-blur-sm transition-all duration-300 ease-out',
        props.isActive
          ? 'opacity-100 visible'
          : 'opacity-0 invisible pointer-events-none',
        props.className
      )}
      role="status"
      aria-live="polite"
    >
      <LoadingSpinner color="primary" size="xs" removePadding />
      <span className="sr-only">Loading</span>
    </div>
  );
}

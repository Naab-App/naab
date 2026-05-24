import { LoadingSpinner } from '@/components/common/loading-spinner';
import { useSidebarLoadingOverlay } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram/sidebar-loading-overlay';
import { cn } from '@/utils/common/cn';

interface SidebarLoadingOverlayProps {
  visible: boolean;
  className?: string;
  enterDelayMs?: number;
  minVisibleMs?: number;
}

export function SidebarLoadingOverlay(props: SidebarLoadingOverlayProps) {
  const overlay = useSidebarLoadingOverlay({
    visible: props.visible,
    enterDelayMs: props.enterDelayMs,
    minVisibleMs: props.minVisibleMs
  });

  return (
    <div
      className={cn(
        'absolute inset-0 z-10 flex items-center justify-center bg-background-base/60 backdrop-blur-[1px] transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
        'will-change-[opacity]',
        overlay.displayedVisible
          ? 'opacity-100 pointer-events-auto'
          : 'opacity-0 pointer-events-none',
        props.className
      )}
    >
      <div
        className={cn(
          'transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
          'will-change-[opacity,transform]',
          overlay.displayedVisible
            ? 'opacity-100 scale-100'
            : 'opacity-0 scale-95'
        )}
      >
        <LoadingSpinner size="sm" />
      </div>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { cn } from '@/utils/common/cn';

interface SidebarLoadingOverlayProps {
  visible: boolean;
  className?: string;
  enterDelayMs?: number;
  minVisibleMs?: number;
}

export function SidebarLoadingOverlay(props: SidebarLoadingOverlayProps) {
  const enterDelayMs = props.enterDelayMs ?? 60;
  const minVisibleMs = props.minVisibleMs ?? 260;
  const [displayedVisible, setDisplayedVisible] = useState(props.visible);
  const visibleSinceRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (displayedVisible && visibleSinceRef.current === 0) {
      visibleSinceRef.current = Date.now();
    }
  }, [displayedVisible]);

  useEffect(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    if (props.visible) {
      if (displayedVisible) return;

      timerRef.current = setTimeout(() => {
        visibleSinceRef.current = Date.now();
        setDisplayedVisible(true);
      }, enterDelayMs);

      return;
    }

    if (!displayedVisible) return;

    const elapsed = Date.now() - visibleSinceRef.current;
    const remaining = Math.max(0, minVisibleMs - elapsed);
    timerRef.current = setTimeout(() => {
      setDisplayedVisible(false);
      visibleSinceRef.current = 0;
    }, remaining);
  }, [displayedVisible, enterDelayMs, minVisibleMs, props.visible]);

  return (
    <div
      aria-hidden={!displayedVisible}
      className={cn(
        'absolute inset-0 z-10 flex items-center justify-center bg-background-base/60 backdrop-blur-[1px] transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
        'will-change-[opacity]',
        displayedVisible
          ? 'opacity-100 pointer-events-auto'
          : 'opacity-0 pointer-events-none',
        props.className
      )}
    >
      <div
        className={cn(
          'transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
          'will-change-[opacity,transform]',
          displayedVisible ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
        )}
      >
        <LoadingSpinner size="sm" />
      </div>
    </div>
  );
}

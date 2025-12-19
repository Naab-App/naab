import { useTopLoadingBar } from '@/hooks/core/top-loading-bar';

export function TopLoadingBar() {
  const topLoadingBar = useTopLoadingBar();

  if (!topLoadingBar.isVisible) {
    return null;
  }

  return (
    <div className="fixed top-0 start-0 z-9999 h-0.5 w-full pointer-events-none">
      <div
        className="absolute top-0 start-0 h-full rounded-e-full transition-[width,opacity] duration-200 ease-out"
        style={{
          width: `${topLoadingBar.progress}%`,
          opacity: topLoadingBar.progress === 0 ? 0 : 0.5,
          backgroundColor: 'var(--text-state-primary)',
          boxShadow:
            topLoadingBar.progress > 0 && topLoadingBar.progress < 100
              ? '0 0 10px var(--text-state-primary), 0 0 5px var(--text-state-primary)'
              : undefined
        }}
      />
    </div>
  );
}

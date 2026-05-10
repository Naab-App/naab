import { type HTMLAttributes, type ReactNode, forwardRef } from 'react';
import type { SidebarVisitsHook } from '@/hooks/pages/_app/patient-detail/sidebar-visits';
import { cn } from '@/utils/common/cn';

const VISIT_SCROLL_OFFSET_CLASS = 'scroll-mb-24';

interface VisitCardShellProps {
  visitId: string;
  variant: 'standalone' | 'nested';
  allowOverflow?: boolean;
  visitRefs: SidebarVisitsHook['visitRefs'];
  children: ReactNode;
}

export const VisitCardShell = forwardRef<
  HTMLDivElement,
  VisitCardShellProps & Omit<HTMLAttributes<HTMLDivElement>, 'ref'>
>(function VisitCardShell(props, forwardedRef) {
  const {
    children,
    visitId,
    variant,
    allowOverflow = false,
    visitRefs,
    className,
    style,
    ...restProps
  } = props;

  const setVisitRef = (el: HTMLDivElement | null) => {
    if (typeof forwardedRef === 'function') {
      forwardedRef(el);
    } else if (forwardedRef) {
      forwardedRef.current = el;
    }

    if (el) {
      visitRefs.current.set(visitId, el);
    } else {
      visitRefs.current.delete(visitId);
    }
  };

  const isNested = variant === 'nested';

  return (
    <div
      ref={setVisitRef}
      {...restProps}
      className={cn(
        className,
        VISIT_SCROLL_OFFSET_CLASS,
        isNested &&
          (allowOverflow ? 'relative z-10 overflow-visible' : 'overflow-hidden')
      )}
      style={style}
    >
      {isNested ? (
        <div className="min-h-0">
          <div className="flex min-h-full flex-col justify-end">{children}</div>
        </div>
      ) : (
        <div>{children}</div>
      )}
    </div>
  );
});

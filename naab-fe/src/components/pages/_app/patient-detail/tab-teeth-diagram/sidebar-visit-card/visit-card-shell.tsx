import {
  type HTMLAttributes,
  type ReactNode,
  useCallback
} from 'react';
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

export function VisitCardShell(
  props: VisitCardShellProps &
    Omit<HTMLAttributes<HTMLDivElement>, 'children'>
) {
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

  const setVisitRef = useCallback(
    (el: HTMLDivElement | null) => {
      if (el) {
        visitRefs.current.set(visitId, el);
      } else {
        visitRefs.current.delete(visitId);
      }
    },
    [visitId, visitRefs]
  );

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
        children
      )}
    </div>
  );
}

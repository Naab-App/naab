import * as React from 'react';
import { cn } from '@/utils/common/cn';

interface SwatchFrameProps extends React.ComponentProps<'div'> {
  selectionColor: string;
}

export const swatchButtonMotionClassName =
  'relative z-10 size-8 border-0 p-0 ring-0 focus-visible:ring-2 focus-visible:ring-border-dark/45';

export const swatchSelectionRingTransitionClassName =
  'transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]';

export const SwatchFrame = React.forwardRef<HTMLDivElement, SwatchFrameProps>(
  function SwatchFrame(
    { selectionColor, className, children, ...divProps },
    ref
  ) {
    return (
      <div
        ref={ref}
        className={cn(
          'group relative isolate flex items-center justify-center rounded-full',
          className
        )}
        {...divProps}
      >
        <span
          aria-hidden
          className={cn(
            'pointer-events-none absolute inset-0 rounded-full border-2',
            swatchSelectionRingTransitionClassName,
            'scale-90 opacity-0 shadow-[0_0_0_2px_var(--background-base)] group-hover:scale-[1.1] group-hover:opacity-100'
          )}
          style={{ borderColor: selectionColor }}
        />
        {children}
      </div>
    );
  }
);

SwatchFrame.displayName = 'SwatchFrame';

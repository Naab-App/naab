import { type ReactNode, forwardRef } from 'react';
import * as SliderPrimitive from '@radix-ui/react-slider';
import { cn } from '@/utils/common/cn';
import { hapticTap } from '@/utils/common/haptics';

const Slider = forwardRef<
  React.ComponentRef<typeof SliderPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root> & {
    disablePositionTransition?: boolean;
    trackOverlay?: ReactNode;
  }
>(function Slider(props, ref) {
  const {
    className,
    onValueCommit,
    disablePositionTransition,
    trackOverlay,
    ...rest
  } = props;

  const rangeClassName = cn(
    'absolute z-0 h-full bg-primary',
    !disablePositionTransition &&
      'transition-[left,right,top,bottom] duration-200 ease-out group-has-[:active]:duration-0'
  );

  return (
    <SliderPrimitive.Root
      ref={ref}
      className={cn(
        'group relative flex min-h-10 w-full cursor-pointer px-3 touch-none select-none items-center data-[disabled]:cursor-not-allowed data-[orientation=vertical]:min-h-0 data-[orientation=vertical]:min-w-10',
        '[&>span:has([role=slider])]:z-20',
        !disablePositionTransition &&
          '[&>span:has([role=slider])]:transition-[left,right,top,bottom] [&>span:has([role=slider])]:duration-200 [&>span:has([role=slider])]:ease-out',
        !disablePositionTransition &&
          'group-has-[:active]:[&>span:has([role=slider])]:duration-0',
        className
      )}
      onValueCommit={(value) => {
        onValueCommit?.(value);
        hapticTap('selection');
      }}
      {...rest}
    >
      {trackOverlay ? (
        <div className="relative flex min-h-10 w-full min-w-0 flex-1 items-center">
          <SliderPrimitive.Track className="absolute inset-x-0 top-1/2 z-[1] h-1.5 -translate-y-1/2 overflow-hidden rounded-full bg-primary/20">
            <SliderPrimitive.Range className={rangeClassName} />
          </SliderPrimitive.Track>
          <div className="pointer-events-none absolute inset-0 z-[2] flex items-center">
            {trackOverlay}
          </div>
        </div>
      ) : (
        <SliderPrimitive.Track className="relative h-1.5 w-full grow overflow-hidden rounded-full bg-primary/20">
          <SliderPrimitive.Range className={rangeClassName} />
        </SliderPrimitive.Track>
      )}
      <SliderPrimitive.Thumb className="block size-4.5 origin-center rounded-full border border-primary/50 bg-background shadow-sm transition-transform duration-200 ease-out group-hover:scale-125 group-has-[:active]:duration-0 group-has-[:active]:scale-90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 disabled:scale-100" />
    </SliderPrimitive.Root>
  );
});

export { Slider };

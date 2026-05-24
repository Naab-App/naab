import type * as React from 'react';
import { Slider as SliderPrimitive } from 'radix-ui';
import { cn } from '@/utils/common/cn';
import { hapticTap } from '@/utils/common/haptics';

const POSITION_TRANSITION_CLASS =
  'transition-[left,right,top,bottom] duration-200 ease-out group-has-[:active]:duration-0';

const THUMB_WRAPPER_TRANSITION_CLASS =
  '[&>span:has([role=slider])]:transition-[left,right,top,bottom] [&>span:has([role=slider])]:duration-200 [&>span:has([role=slider])]:ease-out group-has-[:active]:[&>span:has([role=slider])]:duration-0';

const THUMB_CLASS_NAME =
  'block size-4.5 origin-center rounded-full border border-primary/50 bg-background shadow-sm transition-transform duration-200 ease-out group-hover:scale-125 group-has-[:active]:duration-0 group-has-[:active]:scale-90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 disabled:scale-100';

interface SliderProps extends React.ComponentProps<typeof SliderPrimitive.Root> {
  disablePositionTransition?: boolean;
}

function Slider(props: SliderProps) {
  const {
    className,
    onValueCommit,
    disablePositionTransition,
    ...rootProps
  } = props;

  const rangeClassName = cn(
    'absolute z-0 h-full bg-primary',
    !disablePositionTransition && POSITION_TRANSITION_CLASS
  );

  return (
    <SliderPrimitive.Root
      data-slot="slider"
      className={cn(
        'group relative flex min-h-10 w-full cursor-pointer px-3 touch-none select-none items-center data-[disabled]:cursor-not-allowed data-[orientation=vertical]:min-h-0 data-[orientation=vertical]:min-w-10',
        '[&>span:has([role=slider])]:z-20',
        !disablePositionTransition && THUMB_WRAPPER_TRANSITION_CLASS,
        className
      )}
      onValueCommit={(value) => {
        onValueCommit?.(value);
        hapticTap('selection');
      }}
      {...rootProps}
    >
      <SliderPrimitive.Track className="relative h-1.5 w-full grow overflow-hidden rounded-full bg-primary/20">
        <SliderPrimitive.Range className={rangeClassName} />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb className={THUMB_CLASS_NAME} />
    </SliderPrimitive.Root>
  );
}

export { Slider };

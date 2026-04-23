'use client';

import type * as React from 'react';
import { Separator as SeparatorPrimitive } from 'radix-ui';
import { cn } from '@/utils/common/cn';

export interface SeparatorProps extends React.ComponentProps<
  typeof SeparatorPrimitive.Root
> {
  text?: string;
  textClassName?: string;
  containerClassName?: string;
}

function Separator(props: SeparatorProps) {
  const {
    containerClassName,
    className,
    orientation = 'horizontal',
    decorative = true,
    text,
    ...separatorProps
  } = props;

  return (
    <div className={cn(text && 'relative h-6', containerClassName)}>
      {text && (
        <p className="bg-background-base text-text-tertiary text-xs absolute start-1/2 -translate-x-1/2 rtl:translate-x-1/2 translate-y-[-13%] px-2 whitespace-nowrap select-none">
          {text}
        </p>
      )}
      <SeparatorPrimitive.Root
        data-slot="separator-root"
        decorative={decorative}
        orientation={orientation}
        className={cn(
          'bg-border shrink-0 data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full data-[orientation=vertical]:h-full data-[orientation=vertical]:w-px',
          text && 'my-[5px]',
          className
        )}
        {...separatorProps}
      />
    </div>
  );
}

export { Separator };

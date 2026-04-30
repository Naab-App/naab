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
    textClassName,
    ...separatorProps
  } = props;
  const separatorClassName = cn(
    'bg-border shrink-0 data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full data-[orientation=vertical]:h-full data-[orientation=vertical]:w-px',
    className
  );

  if (text && orientation === 'horizontal') {
    return (
      <div
        className={cn(
          'flex h-6 w-full items-center gap-3',
          containerClassName
        )}
      >
        <SeparatorPrimitive.Root
          data-slot="separator-root"
          decorative={decorative}
          orientation={orientation}
          className={cn(separatorClassName, 'flex-1')}
          {...separatorProps}
        />
        <p
          className={cn(
            'shrink-0 whitespace-nowrap text-xs text-text-tertiary select-none',
            textClassName
          )}
        >
          {text}
        </p>
        <SeparatorPrimitive.Root
          data-slot="separator-root"
          decorative
          orientation={orientation}
          className={cn(separatorClassName, 'flex-1')}
        />
      </div>
    );
  }

  return (
    <div className={cn(text && 'relative h-6', containerClassName)}>
      {text && (
        <p
          className={cn(
            'absolute start-1/2 -translate-x-1/2 translate-y-[-13%] whitespace-nowrap text-xs text-text-tertiary select-none rtl:translate-x-1/2',
            textClassName
          )}
        >
          {text}
        </p>
      )}
      <SeparatorPrimitive.Root
        data-slot="separator-root"
        decorative={decorative}
        orientation={orientation}
        className={cn(separatorClassName, text && 'my-[5px]')}
        {...separatorProps}
      />
    </div>
  );
}

export { Separator };

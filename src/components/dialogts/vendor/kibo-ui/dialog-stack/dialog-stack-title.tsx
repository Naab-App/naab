'use client';

import type { HTMLAttributes } from 'react';
import { cn } from '@/utils/common/cn';

export type DialogStackTitleProps = HTMLAttributes<HTMLHeadingElement>;

export function DialogStackTitle(props: DialogStackTitleProps) {
  const { children, className, ...titleProps } = props;

  return (
    <h2
      className={cn(
        'min-w-0 truncate text-lg leading-[1.5] font-medium text-start',
        className
      )}
      {...titleProps}
    >
      {children}
    </h2>
  );
}

'use client';

import type { HTMLAttributes } from 'react';
import { cn } from '@/utils/common/cn';

export type DialogStackFooterProps = HTMLAttributes<HTMLDivElement>;

export function DialogStackFooter(props: DialogStackFooterProps) {
  const { children, className, ...footerProps } = props;

  return (
    <div
      className={cn(
        'flex flex-col-reverse gap-2 sm:flex-row sm:justify-end',
        className
      )}
      {...footerProps}
    >
      {children}
    </div>
  );
}

'use client';

import type { HTMLAttributes } from 'react';
import { cn } from '@/utils/common/cn';

export type DialogStackHeaderProps = HTMLAttributes<HTMLDivElement>;

export function DialogStackHeader(props: DialogStackHeaderProps) {
  const { className, ...headerProps } = props;

  return (
    <div
      className={cn('flex flex-col gap-2 text-center sm:text-start', className)}
      {...headerProps}
    />
  );
}

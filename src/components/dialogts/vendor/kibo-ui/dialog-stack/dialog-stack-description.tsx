'use client';

import type { HTMLAttributes } from 'react';
import { cn } from '@/utils/common/cn';

export type DialogStackDescriptionProps = HTMLAttributes<HTMLParagraphElement>;

export function DialogStackDescription(props: DialogStackDescriptionProps) {
  const { children, className, ...descriptionProps } = props;

  return (
    <p
      className={cn('text-muted-foreground text-sm text-start', className)}
      {...descriptionProps}
    >
      {children}
    </p>
  );
}

import type { PropsWithChildren } from 'react';
import { cn } from '@/utils/common/cn';

interface AuthPageWrapperProps extends PropsWithChildren {
  className?: string;
}

export function AuthPageWrapper(props: AuthPageWrapperProps) {
  return (
    <div
      className={cn(
        'relative flex w-full flex-col gap-y-4 rounded-lg px-4 sm:w-96 sm:gap-y-6 sm:px-0',
        props.className
      )}
    >
      {props.children}
    </div>
  );
}

import type { ComponentPropsWithoutRef, ElementType, ReactNode } from 'react';
import type { TruncateTextElement } from '@/@types/common/components/truncate-text';
import { cn } from '@/utils/common/cn';

type TruncateTextProps<T extends TruncateTextElement = 'span'> = Omit<
  ComponentPropsWithoutRef<T>,
  'children'
> & {
  children: ReactNode;
  as?: T;
};

export function TruncateText<T extends TruncateTextElement = 'span'>(
  props: TruncateTextProps<T>
) {
  const { as, children, className, dir, ...rest } = props;
  const Component = (as ?? 'span') as ElementType;

  return (
    <Component
      {...rest}
      dir={dir ?? 'auto'}
      className={cn(
        'block min-w-0 max-w-full truncate [unicode-bidi:isolate]',
        className
      )}
    >
      {children}
    </Component>
  );
}

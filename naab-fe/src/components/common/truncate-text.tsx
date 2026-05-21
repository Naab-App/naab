import type { ComponentPropsWithoutRef, ElementType, ReactNode } from 'react';
import type { TruncateTextElement } from '@/@types/common/components/truncate-text';
import { useTruncateText } from '@/hooks/common/truncate-text';
import { cn } from '@/utils/common/cn';

type TruncateTextProps<T extends TruncateTextElement = 'span'> = Omit<
  ComponentPropsWithoutRef<T>,
  'children'
> & {
  children: ReactNode;
  as?: T;
  title?: string;
};

export function TruncateText<T extends TruncateTextElement = 'span'>(
  props: TruncateTextProps<T>
) {
  const { as, children, className, dir, title, ...rest } = props;
  const Component = (as ?? 'span') as ElementType;
  const truncateText = useTruncateText({
    children,
    title
  });

  return (
    <Component
      {...rest}
      ref={truncateText.elementRef}
      title={truncateText.title}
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

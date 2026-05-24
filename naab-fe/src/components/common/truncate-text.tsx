import type { ComponentPropsWithoutRef, ElementType, ReactNode } from 'react';
import type { TruncateTextElement } from '@/@types/common/components/truncate-text';
import { useTruncateText } from '@/hooks/common/truncate-text';
import { cn } from '@/utils/common/cn';

interface TruncateTextProps
  extends Omit<ComponentPropsWithoutRef<'span'>, 'children'> {
  children: ReactNode;
  as?: TruncateTextElement;
}

export function TruncateText(props: TruncateTextProps) {
  const { as, children, className, dir, title, ...rest } = props;
  const truncateText = useTruncateText({ children, title });
  const Tag = (as ?? 'span') as ElementType;

  return (
    <Tag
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
    </Tag>
  );
}

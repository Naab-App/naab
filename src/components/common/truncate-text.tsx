import { type ComponentPropsWithoutRef, type ElementType, useMemo } from 'react';

import { cn } from '@/utils/common';
import { isLtrOnlyText } from '@/lib/text-direction';
import { useDirection } from '@/hooks/common/use-direction';

type TruncateTextElement =
  | 'span'
  | 'p'
  | 'div'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'h4'
  | 'h5'
  | 'h6'
  | 'label'
  | 'a';

type TruncateTextProps<T extends TruncateTextElement = 'span'> =
  Omit<ComponentPropsWithoutRef<T>, 'children'> & {
    children: React.ReactNode;
    as?: T;
  };

export function TruncateText<T extends TruncateTextElement = 'span'>(
  props: TruncateTextProps<T>
) {
  const Component = (props.as ?? 'span') as ElementType;
  const documentDir = useDirection();

  const dir = useMemo(() => {
    if (documentDir === 'ltr') return undefined;
    return isLtrOnlyText(props.children) ? 'ltr' : undefined;
  }, [props.children, documentDir]);

  return (
    <Component
      {...props}
      dir={dir}
      className={cn('block truncate w-fit', dir === 'ltr' && 'truncate-ltr', props.className)}
    >
      {props.children}
    </Component>
  );
}

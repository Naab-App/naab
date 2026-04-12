import {
  type ComponentPropsWithoutRef,
  type ElementType,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import { isLtrOnlyText } from '@/lib/text-direction';
import { useDirection } from '@/hooks/common/use-direction';
import { cn } from '@/utils/common/cn';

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
  | 'a'
  | 'button';

type TruncateTextProps<T extends TruncateTextElement = 'span'> = Omit<
  ComponentPropsWithoutRef<T>,
  'children'
> & {
  children: React.ReactNode;
  as?: T;
  disableTooltip?: boolean;
};

function nativeTitleFromChildren(
  isTruncated: boolean,
  children: React.ReactNode
): string | undefined {
  if (!isTruncated) return undefined;
  if (typeof children === 'string' || typeof children === 'number') {
    return String(children);
  }

  return undefined;
}

export function TruncateText<T extends TruncateTextElement = 'span'>(
  props: TruncateTextProps<T>
) {
  const { disableTooltip, title: titleProp, ...rest } = props;
  const Component = (props.as ?? 'span') as ElementType;
  const documentDir = useDirection();
  const ref = useRef<HTMLElement>(null);
  const [isTruncated, setIsTruncated] = useState(false);

  const checkTruncation = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const next = el.scrollWidth > el.clientWidth;
    setIsTruncated((prev) => (prev === next ? prev : next));
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    checkTruncation();

    const observer = new ResizeObserver(checkTruncation);
    observer.observe(el);

    return () => observer.disconnect();
  }, [checkTruncation]);

  const dir = useMemo(() => {
    if (documentDir === 'ltr') return undefined;
    if (typeof props.children !== 'string') return undefined;

    return isLtrOnlyText(props.children) ? 'ltr' : undefined;
  }, [props.children, documentDir]);

  const mergedTitle =
    titleProp !== undefined
      ? titleProp
      : disableTooltip
        ? undefined
        : nativeTitleFromChildren(isTruncated, props.children);

  return (
    <Component
      {...rest}
      ref={ref}
      dir={dir}
      title={mergedTitle}
      className={cn(
        'block min-w-0 w-fit max-w-fit truncate',
        dir === 'ltr' && 'truncate-ltr',
        props.className
      )}
    >
      {props.children}
    </Component>
  );
}

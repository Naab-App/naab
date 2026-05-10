import {
  type ComponentPropsWithoutRef,
  type ElementType,
  forwardRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import type { ForwardedRef, ReactElement, ReactNode } from 'react';
import type { TruncateTextElement } from '@/@types/common/components/truncate-text';
import { useDirection } from '@/hooks/common/direction';
import { cn } from '@/utils/common/cn';
import { getTextDirection } from '@/utils/common/text-direction';

type TruncateTextProps<T extends TruncateTextElement = 'span'> = Omit<
  ComponentPropsWithoutRef<T>,
  'children'
> & {
  children: ReactNode;
  as?: T;
  disableTooltip?: boolean;
};

function nativeTitleFromChildren(
  isTruncated: boolean,
  children: ReactNode
): string | undefined {
  if (!isTruncated) return undefined;
  if (typeof children === 'string' || typeof children === 'number') {
    return String(children);
  }

  return undefined;
}

function TruncateTextInner<T extends TruncateTextElement = 'span'>(
  props: TruncateTextProps<T>,
  forwardedRef: ForwardedRef<HTMLElement | null>
) {
  const { disableTooltip, title: titleProp, ...rest } = props;
  const Component = (props.as ?? 'span') as ElementType;
  const documentDir = useDirection();
  const localRef = useRef<HTMLElement | null>(null);
  const [isTruncated, setIsTruncated] = useState(false);

  const setRefs = useCallback(
    (instance: HTMLElement | null) => {
      localRef.current = instance;
      if (typeof forwardedRef === 'function') {
        forwardedRef(instance);
      } else if (forwardedRef) {
        forwardedRef.current = instance;
      }
    },
    [forwardedRef]
  );

  const checkTruncation = useCallback(() => {
    const el = localRef.current;
    if (!el) return;
    const next = el.scrollWidth > el.clientWidth;
    setIsTruncated((prev) => (prev === next ? prev : next));
  }, []);

  useEffect(() => {
    const el = localRef.current;
    if (!el) return;

    checkTruncation();

    const observer = new ResizeObserver(checkTruncation);
    observer.observe(el);

    return () => observer.disconnect();
  }, [checkTruncation, props.children]);

  const dir = useMemo(() => {
    if (typeof props.children !== 'string') return undefined;
    const textDir = getTextDirection(props.children);

    return textDir === documentDir ? undefined : textDir;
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
      ref={setRefs}
      dir={dir}
      title={mergedTitle}
      className={cn(
        'block min-w-0 w-fit max-w-fit truncate',
        dir === 'ltr' && 'truncate-ltr',
        dir === 'rtl' && 'truncate-rtl',
        props.className
      )}
    >
      {props.children}
    </Component>
  );
}

const TruncateTextBase = forwardRef(TruncateTextInner);

TruncateTextBase.displayName = 'TruncateText';

export const TruncateText = TruncateTextBase as <
  T extends TruncateTextElement = 'span'
>(
  props: TruncateTextProps<T> & { ref?: ForwardedRef<HTMLElement | null> }
) => ReactElement | null;

import {
  type ComponentPropsWithoutRef,
  type ElementType,
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  useState
} from 'react';
import type { ForwardedRef, ReactElement, ReactNode } from 'react';
import type { TruncateTextElement } from '@/@types/common/components/truncate-text';
import { cn } from '@/utils/common/cn';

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
  const {
    as,
    children,
    className,
    disableTooltip,
    title: titleProp,
    ...rest
  } = props;
  const Component = (as ?? 'span') as ElementType;
  const localRef = useRef<HTMLElement | null>(null);
  const contentRef = useRef<HTMLSpanElement | null>(null);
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
    const el = contentRef.current;
    if (!el) return;
    const next = el.scrollWidth > el.clientWidth;
    setIsTruncated((prev) => (prev === next ? prev : next));
  }, []);

  useEffect(() => {
    const contentEl = contentRef.current;
    if (!contentEl) return;

    checkTruncation();

    const observer = new ResizeObserver(checkTruncation);
    observer.observe(contentEl);

    const outerEl = localRef.current;
    if (outerEl && outerEl !== contentEl) {
      observer.observe(outerEl);
    }

    return () => observer.disconnect();
  }, [checkTruncation, children]);

  const mergedTitle =
    titleProp !== undefined
      ? titleProp
      : disableTooltip
        ? undefined
        : nativeTitleFromChildren(isTruncated, children);

  return (
    <Component
      {...rest}
      ref={setRefs}
      title={mergedTitle}
      className={cn(
        'block min-w-0 max-w-full overflow-hidden text-start',
        className
      )}
    >
      <span
        ref={contentRef}
        dir="auto"
        className="inline-block max-w-full overflow-hidden text-ellipsis whitespace-nowrap align-bottom [unicode-bidi:isolate]"
      >
        {children}
      </span>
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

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
import {
  Tooltip,
  TooltipPopup,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';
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
  | 'a';

type TruncateTextProps<T extends TruncateTextElement = 'span'> = Omit<
  ComponentPropsWithoutRef<T>,
  'children'
> & {
  children: React.ReactNode;
  as?: T;
  disableTooltip?: boolean;
};

export function TruncateText<T extends TruncateTextElement = 'span'>(
  props: TruncateTextProps<T>
) {
  const { disableTooltip, title: _title, ...rest } = props;
  const Component = (props.as ?? 'span') as ElementType;
  const documentDir = useDirection();
  const ref = useRef<HTMLElement>(null);
  const [isTruncated, setIsTruncated] = useState(false);

  const checkTruncation = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setIsTruncated(el.scrollWidth > el.clientWidth);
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

  if (disableTooltip || !isTruncated) {
    return (
      <Component
        {...rest}
        ref={ref}
        dir={dir}
        className={cn(
          'block min-w-0 max-w-fit truncate w-fit',
          dir === 'ltr' && 'truncate-ltr',
          props.className
        )}
      >
        {props.children}
      </Component>
    );
  }

  return (
    <TooltipProvider delay={500}>
      <Tooltip>
        <TooltipTrigger
          render={
            <Component
              {...rest}
              ref={ref}
              dir={dir}
              className={cn(
                'block min-w-0 max-w-fit truncate w-fit',
                dir === 'ltr' && 'truncate-ltr',
                props.className
              )}
            >
              {props.children}
            </Component>
          }
        />
        <TooltipPopup>{props.children}</TooltipPopup>
      </Tooltip>
    </TooltipProvider>
  );
}

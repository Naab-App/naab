import type { TruncateTextProps } from '@/@types/common/components/truncate-text';
import { useTruncateText } from '@/hooks/common/truncate-text';
import { cn } from '@/utils/common/cn';

const TRUNCATE_TEXT_CLASSNAME =
  'block min-w-0 max-w-full truncate [unicode-bidi:isolate]';

export function TruncateText(props: TruncateTextProps) {
  const truncateText = useTruncateText({
    children: props.children,
    title: props.title
  });
  const className = cn(TRUNCATE_TEXT_CLASSNAME, props.className);
  const dir = props.dir ?? 'auto';

  if (props.as === 'p') {
    const {
      as: _as,
      children,
      className: _className,
      dir: _dir,
      title: _title,
      ...rest
    } = props;

    return (
      <p
        {...rest}
        ref={truncateText.assignElementRef}
        title={truncateText.title}
        dir={dir}
        className={className}
      >
        {children}
      </p>
    );
  }

  const {
    as: _as,
    children,
    className: _className,
    dir: _dir,
    title: _title,
    ...rest
  } = props;

  return (
    <span
      {...rest}
      ref={truncateText.assignElementRef}
      title={truncateText.title}
      dir={dir}
      className={className}
    >
      {children}
    </span>
  );
}

export type {
  TruncateTextElement,
  TruncateTextProps
} from '@/@types/common/components/truncate-text';

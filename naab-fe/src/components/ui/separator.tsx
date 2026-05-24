import type * as React from 'react';
import { Separator as SeparatorPrimitive } from 'radix-ui';
import { cn } from '@/utils/common/cn';

interface SeparatorProps extends React.ComponentProps<
  typeof SeparatorPrimitive.Root
> {
  text?: string;
  textClassName?: string;
  containerClassName?: string;
}

const SEPARATOR_LINE_CLASS =
  'bg-border shrink-0 data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full data-[orientation=vertical]:h-full data-[orientation=vertical]:w-px';

const SEPARATOR_TEXT_CLASS =
  'shrink-0 whitespace-nowrap text-xs text-text-tertiary select-none';

function SeparatorRoot(lineProps: {
  decorative: boolean;
  orientation: NonNullable<SeparatorProps['orientation']>;
  className: string;
  rootProps?: React.ComponentProps<typeof SeparatorPrimitive.Root>;
}) {
  return (
    <SeparatorPrimitive.Root
      data-slot="separator-root"
      decorative={lineProps.decorative}
      orientation={lineProps.orientation}
      className={lineProps.className}
      {...lineProps.rootProps}
    />
  );
}

function Separator(props: SeparatorProps) {
  const orientation = props.orientation ?? 'horizontal';
  const decorative = props.decorative ?? true;
  const {
    containerClassName,
    className,
    text,
    textClassName,
    ...separatorProps
  } = props;
  const lineClassName = cn(SEPARATOR_LINE_CLASS, className);
  const textClass = cn(SEPARATOR_TEXT_CLASS, textClassName);

  if (text && orientation === 'horizontal') {
    return (
      <div
        className={cn('flex h-6 w-full items-center gap-3', containerClassName)}
      >
        <SeparatorRoot
          decorative={decorative}
          orientation={orientation}
          className={cn(lineClassName, 'flex-1')}
          rootProps={separatorProps}
        />
        <p className={textClass}>{text}</p>
        <SeparatorRoot
          decorative={decorative}
          orientation={orientation}
          className={cn(lineClassName, 'flex-1')}
        />
      </div>
    );
  }

  return (
    <div className={cn(text && 'relative h-6', containerClassName)}>
      {text && (
        <p
          className={cn(
            textClass,
            'absolute start-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rtl:translate-x-1/2'
          )}
        >
          {text}
        </p>
      )}
      <SeparatorRoot
        decorative={decorative}
        orientation={orientation}
        className={cn(lineClassName, text && 'my-1.5')}
        rootProps={separatorProps}
      />
    </div>
  );
}

export { Separator };

import type * as React from 'react';
import { type VariantProps, cva } from 'class-variance-authority';
import { cn } from '@/utils/common/cn';

const cardVariants = cva(
  'group/card text-text-primary flex flex-col rounded-xl border shadow-xs bg-(--background-card)',
  {
    variants: {
      gap: {
        default: 'gap-2.5 md:gap-4',
        relaxed: 'gap-3',
        dashboard: 'gap-y-3 md:gap-y-4',
        dashboardCompact: 'gap-y-1.5 md:gap-y-3',
        dashboardDense: 'gap-y-2 md:gap-y-4',
        dashboardLoose: 'gap-y-1.5 md:gap-y-4',
        micro: 'gap-0.5 md:gap-4'
      },
      padding: {
        default: 'py-3 px-3 md:py-4 md:px-5',
        roomy: 'p-5',
        compact: 'px-4 py-2.5',
        flushXTop: 'pt-2 px-0 pb-0'
      }
    },
    defaultVariants: {
      gap: 'default',
      padding: 'default'
    }
  }
);

type CardVariantProps = VariantProps<typeof cardVariants>;

type CardProps = Omit<React.ComponentProps<'div'>, keyof CardVariantProps> &
  CardVariantProps;

function Card(props: CardProps) {
  const { className, gap, padding, ...restProps } = props;

  return (
    <div
      data-slot="card"
      className={cn(cardVariants({ gap, padding }), className)}
      {...restProps}
    />
  );
}

function CardHeader(props: React.ComponentProps<'div'>) {
  const className = props.className;
  const restProps = { ...props };
  delete restProps.className;

  return (
    <div
      data-slot="card-header"
      className={cn('@container/card-header items-start gap-2', className)}
      {...restProps}
    />
  );
}

function CardTitle(props: React.ComponentProps<'div'>) {
  const className = props.className;
  const restProps = { ...props };
  delete restProps.className;

  return (
    <div
      data-slot="card-title"
      className={cn('text-text-primary text-base font-semibold', className)}
      {...restProps}
    />
  );
}

function CardDescription(props: React.ComponentProps<'div'>) {
  const className = props.className;
  const restProps = { ...props };
  delete restProps.className;

  return (
    <div
      data-slot="card-description"
      className={cn('text-text-tertiary text-sm font-normal', className)}
      {...restProps}
    />
  );
}

function CardAction(props: React.ComponentProps<'div'>) {
  const className = props.className;
  const restProps = { ...props };
  delete restProps.className;

  return (
    <div
      data-slot="card-action"
      className={cn(
        'col-start-2 row-span-2 row-start-1 self-start justify-self-end',
        className
      )}
      {...restProps}
    />
  );
}

function CardContent(props: React.ComponentProps<'div'>) {
  const restProps = { ...props };
  delete restProps.className;

  return (
    <div data-slot="card-content" className={props.className} {...restProps} />
  );
}

function CardFooter(props: React.ComponentProps<'div'>) {
  const className = props.className;
  const restProps = { ...props };
  delete restProps.className;

  return (
    <div
      data-slot="card-footer"
      className={cn('flex items-center [.border-t]:pt-6', className)}
      {...restProps}
    />
  );
}

export {
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardAction,
  CardDescription,
  CardContent
};

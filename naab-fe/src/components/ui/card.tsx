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
        dashboardDense: 'gap-y-2 md:gap-y-4'
      },
      padding: {
        default: 'py-3 px-3 md:py-4 md:px-5',
        compact: 'px-4 py-2.5'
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

function cardSlot(
  slot: string,
  defaultClassName: string | undefined,
  props: React.ComponentProps<'div'>
) {
  const restProps = { ...props };
  delete restProps.className;

  return (
    <div
      data-slot={slot}
      className={cn(defaultClassName, props.className)}
      {...restProps}
    />
  );
}

function CardHeader(props: React.ComponentProps<'div'>) {
  return cardSlot(
    'card-header',
    '@container/card-header items-start gap-2',
    props
  );
}

function CardTitle(props: React.ComponentProps<'div'>) {
  return cardSlot(
    'card-title',
    'text-text-primary text-base font-semibold',
    props
  );
}

function CardDescription(props: React.ComponentProps<'div'>) {
  return cardSlot(
    'card-description',
    'text-text-tertiary text-sm font-normal',
    props
  );
}

function CardContent(props: React.ComponentProps<'div'>) {
  return cardSlot('card-content', undefined, props);
}

function CardFooter(props: React.ComponentProps<'div'>) {
  return cardSlot('card-footer', 'flex items-center [.border-t]:pt-6', props);
}

export {
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardDescription,
  CardContent
};

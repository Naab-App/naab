import type * as React from 'react';

import { cn } from '@/utils/common';

function Card(props: React.ComponentProps<'div'>) {
  const className = props.className;
  const restProps = { ...props };
  delete restProps.className;
  return (
    <div
      data-slot="card"
      className={cn(
        'group/card text-text-primary flex flex-col gap-2.5 md:gap-4 rounded-xl border py-3 px-3 md:py-4 md:px-5 shadow-xs bg-(--background-card)',
        className
      )}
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
      className={cn(
        '@container/card-header grid auto-rows-min grid-rows-[auto_auto] items-start gap-2 has-data-[slot=card-action]:grid-cols-[1fr_auto] [.border-b]:pb-6',
        className
      )}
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
      className={cn('leading-[1.5] font-semibold', className)}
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
      className={cn('text-muted-foreground text-sm', className)}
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

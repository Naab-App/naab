import type { ReactNode } from 'react';
import { cn } from '@/utils/common/cn';

const emptyMediaBase =
  'flex shrink-0 items-center justify-center [&_svg]:pointer-events-none [&_svg]:shrink-0';

const emptyMediaIcon =
  "relative flex size-9 shrink-0 items-center justify-center rounded-md border bg-card text-foreground shadow-black/5 shadow-sm before:pointer-events-none before:absolute before:inset-0 before:rounded-[calc(var(--radius-md)-1px)] before:shadow-[0_1px_--theme(--color-black/4%)] [&_svg:not([class*='size-'])]:size-4.5";

const iconShadowLayer =
  'pointer-events-none absolute bottom-px scale-84 shadow-none';

function emptyMediaClass(variant: 'default' | 'icon') {
  return cn(emptyMediaBase, variant === 'icon' && emptyMediaIcon);
}

function Empty(props: { children: ReactNode; className?: string }) {
  return (
    <div
      data-slot="empty"
      className={cn(
        'flex min-w-0 flex-1 flex-col items-center justify-center gap-4 text-balance rounded-xl border-dashed p-4 text-center md:gap-6 md:p-12',
        props.className
      )}
    >
      {props.children}
    </div>
  );
}

function EmptyHeader(props: { children: ReactNode }) {
  return (
    <div
      data-slot="empty-header"
      className="flex max-w-sm flex-col items-center text-center"
    >
      {props.children}
    </div>
  );
}

function EmptyMedia(props: {
  children: ReactNode;
  variant?: 'default' | 'icon';
}) {
  const variant = props.variant ?? 'default';

  return (
    <div
      data-slot="empty-media"
      data-variant={variant}
      className="relative mb-5"
    >
      {variant === 'icon'
        ? (
            [
              '-translate-x-0.5 -rotate-10 origin-bottom-left',
              'translate-x-0.5 rotate-10 origin-bottom-right'
            ] as const
          ).map((positionClass, index) => (
            <div
              key={index}
              data-decorative
              className={cn(
                emptyMediaClass('icon'),
                iconShadowLayer,
                positionClass
              )}
            />
          ))
        : null}
      <div className={emptyMediaClass(variant)}>{props.children}</div>
    </div>
  );
}

function EmptyTitle(props: { children: ReactNode }) {
  return (
    <div
      data-slot="empty-title"
      className="font-heading text-xl leading-[1.35]"
    >
      {props.children}
    </div>
  );
}

function EmptyDescription(props: { children: ReactNode }) {
  return (
    <div
      data-slot="empty-description"
      className="hidden text-muted-foreground text-sm/relaxed md:block [&>a:hover]:text-primary [&>a]:underline [&>a]:underline-offset-4 [[data-slot=empty-title]+&]:mt-1"
    >
      {props.children}
    </div>
  );
}

export { Empty, EmptyHeader, EmptyTitle, EmptyDescription, EmptyMedia };

import type * as React from 'react';
import { CaretRightIcon, DotsThreeIcon } from '@phosphor-icons/react';
import { Slot as SlotPrimitive } from 'radix-ui';
import { cn } from '@/utils/common/cn';

const Slot = SlotPrimitive.Root;

function Breadcrumb(props: React.ComponentProps<'nav'>) {
  const { ...breadcrumbProps } = props;

  return (
    <nav aria-label="breadcrumb" data-slot="breadcrumb" {...breadcrumbProps} />
  );
}

function BreadcrumbList(props: React.ComponentProps<'ol'>) {
  const { className, ...breadcrumbListProps } = props;

  return (
    <ol
      data-slot="breadcrumb-list"
      className={cn(
        'text-muted-foreground flex flex-wrap items-center gap-1.5 text-sm break-words sm:gap-2.5',
        className
      )}
      {...breadcrumbListProps}
    />
  );
}

function BreadcrumbItem(props: React.ComponentProps<'li'>) {
  const { className, ...breadcrumbItemProps } = props;

  return (
    <li
      data-slot="breadcrumb-item"
      className={cn('inline-flex items-center gap-1.5', className)}
      {...breadcrumbItemProps}
    />
  );
}

function BreadcrumbLink(
  props: React.ComponentProps<'a'> & {
    asChild?: boolean;
  }
) {
  const { asChild, className, ...linkProps } = props;
  const Comp = asChild ? Slot : 'a';

  return (
    <Comp
      data-slot="breadcrumb-link"
      className={cn('hover:text-foreground transition-colors', className)}
      {...(linkProps as React.ComponentPropsWithoutRef<typeof Comp>)}
    />
  );
}

function BreadcrumbPage(props: React.ComponentProps<'span'>) {
  const { className, ...breadcrumbPageProps } = props;

  return (
    <span
      data-slot="breadcrumb-page"
      role="link"
      aria-disabled="true"
      aria-current="page"
      className={cn('text-foreground font-normal', className)}
      {...breadcrumbPageProps}
    />
  );
}

function BreadcrumbSeparator(props: React.ComponentProps<'li'>) {
  const { children, className, ...separatorProps } = props;

  return (
    <li
      data-slot="breadcrumb-separator"
      role="presentation"
      aria-hidden="true"
      className={cn('[&>svg]:size-3.5', className)}
      {...separatorProps}
    >
      {children ?? <CaretRightIcon />}
    </li>
  );
}

function BreadcrumbEllipsis(props: React.ComponentProps<'span'>) {
  const { className, ...ellipsisProps } = props;

  return (
    <span
      data-slot="breadcrumb-ellipsis"
      role="presentation"
      aria-hidden="true"
      className={cn('flex size-9 items-center justify-center', className)}
      {...ellipsisProps}
    >
      <DotsThreeIcon className="size-4" />
      <span className="sr-only">More</span>
    </span>
  );
}

export {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
  BreadcrumbEllipsis
};

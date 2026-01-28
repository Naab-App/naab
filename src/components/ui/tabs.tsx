'use client';

import { Tabs as TabsPrimitive } from '@base-ui/react/tabs';

import { cn } from '@/utils/common';

type TabsVariant = 'default' | 'underline';

interface TabsProps extends TabsPrimitive.Root.Props { }

interface TabsListProps extends TabsPrimitive.List.Props {
  variant?: TabsVariant;
}

interface TabsTabProps extends TabsPrimitive.Tab.Props { }

interface TabsPanelProps extends TabsPrimitive.Panel.Props { }

function Tabs(props: TabsProps) {
  const { className, ...rest } = props;

  return (
    <TabsPrimitive.Root
      className={cn(
        'flex flex-col gap-1.5 data-[orientation=vertical]:flex-row sm:gap-2',
        className
      )}
      data-slot="tabs"
      {...rest}
    />
  );
}

function TabsList(props: TabsListProps) {
  const { variant = 'default', className, children, ...rest } = props;

  return (
    <TabsPrimitive.List
      className={cn(
        'relative z-0 flex w-full items-center justify-center gap-x-0.5 text-text-secondary sm:w-fit',
        'data-[orientation=vertical]:flex-col',
        variant === 'default'
          ? 'rounded-md bg-background-elevated p-0.5 sm:rounded-lg'
          : 'data-[orientation=vertical]:px-1 data-[orientation=horizontal]:py-1 *:data-[slot=tabs-trigger]:hover:bg-background-elevated',
        className
      )}
      data-slot="tabs-list"
      {...rest}
    >
      {children}
      <TabsPrimitive.Indicator
        className={cn(
          '-translate-y-(--active-tab-bottom) absolute inset-inline-start-0 bottom-0 h-(--active-tab-height) w-(--active-tab-width) translate-x-(--active-tab-left) transition-[width,translate] duration-200 ease-in-out',
          variant === 'underline'
            ? 'data-[orientation=vertical]:-translate-x-px z-10 bg-primary data-[orientation=horizontal]:h-0.5 data-[orientation=vertical]:w-0.5 data-[orientation=horizontal]:translate-y-px'
            : '-z-1 rounded bg-background-base shadow-xs sm:rounded-md'
        )}
        data-slot="tab-indicator"
      />
    </TabsPrimitive.List>
  );
}

function TabsTab(props: TabsTabProps) {
  const { className, ...rest } = props;

  return (
    <TabsPrimitive.Tab
      className={cn(
        'flex shrink-0 grow cursor-pointer items-center justify-center whitespace-nowrap rounded border border-transparent text-xs font-medium outline-none transition-[color,background-color,box-shadow] focus-visible:ring-2 focus-visible:ring-primary data-disabled:pointer-events-none data-disabled:opacity-64 sm:rounded-md sm:text-sm',
        'hover:text-text-secondary data-active:text-text-primary',
        'h-7 gap-1 px-2 sm:h-8.5 sm:gap-1.5 sm:px-3.5',
        'data-[orientation=vertical]:w-full data-[orientation=vertical]:justify-start',
        "[&_svg]:-mx-0.5 [&_svg:not([class*='size-'])]:size-3.5 [&_svg]:pointer-events-none [&_svg]:shrink-0 sm:[&_svg:not([class*='size-'])]:size-4",
        className
      )}
      data-slot="tabs-trigger"
      {...rest}
    />
  );
}

function TabsPanel(props: TabsPanelProps) {
  const { className, ...rest } = props;

  return (
    <TabsPrimitive.Panel
      className={cn('flex-1 outline-none', className)}
      data-slot="tabs-content"
      {...rest}
    />
  );
}

export {
  Tabs,
  TabsList,
  TabsTab,
  TabsTab as TabsTrigger,
  TabsPanel,
  TabsPanel as TabsContent,
};

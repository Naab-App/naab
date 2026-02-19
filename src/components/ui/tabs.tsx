'use client';

import { useEffect, useRef, useState } from 'react';
import { Tabs as TabsPrimitive } from '@base-ui/react/tabs';
import { motion } from 'motion/react';
import { cn } from '@/utils/common/cn';

type TabsVariant = 'default' | 'underline';

interface IndicatorPosition {
  left: number;
  width: number;
  height: number;
  bottom: number;
}

const INDICATOR_TRANSITION = {
  type: 'spring' as const,
  stiffness: 500,
  damping: 35
};

function Tabs(props: TabsPrimitive.Root.Props) {
  const { className, ...rootProps } = props;

  return (
    <TabsPrimitive.Root
      className={cn(
        'flex flex-col gap-2 data-[orientation=vertical]:flex-row',
        className
      )}
      data-slot="tabs"
      {...rootProps}
    />
  );
}

function TabsList(
  props: TabsPrimitive.List.Props & {
    variant?: TabsVariant;
    animated?: boolean;
  }
) {
  const {
    variant = 'default',
    animated = true,
    className,
    children,
    ...listProps
  } = props;

  const listRef = useRef<HTMLDivElement>(null);
  const [indicatorPosition, setIndicatorPosition] =
    useState<IndicatorPosition | null>(null);

  useEffect(() => {
    const listElement = listRef.current;
    if (!listElement) return;

    const updateIndicatorPosition = () => {
      const activeTab = listElement.querySelector(
        '[data-slot="tabs-trigger"][data-active]'
      ) as HTMLElement | null;

      if (!activeTab) {
        setIndicatorPosition(null);

        return;
      }

      const listRect = listElement.getBoundingClientRect();
      const tabRect = activeTab.getBoundingClientRect();

      setIndicatorPosition({
        left: tabRect.left - listRect.left,
        width: tabRect.width,
        height: tabRect.height,
        bottom: listRect.bottom - tabRect.bottom
      });
    };

    updateIndicatorPosition();

    const observer = new MutationObserver(updateIndicatorPosition);
    observer.observe(listElement, {
      attributes: true,
      subtree: true,
      attributeFilter: ['data-active']
    });

    const resizeObserver = new ResizeObserver(updateIndicatorPosition);
    resizeObserver.observe(listElement);

    return () => {
      observer.disconnect();
      resizeObserver.disconnect();
    };
  }, []);

  return (
    <TabsPrimitive.List
      ref={listRef}
      className={cn(
        'relative z-0 flex w-fit items-center justify-center gap-x-0.5 text-text-secondary',
        'data-[orientation=vertical]:flex-col',
        variant === 'default'
          ? 'overflow-hidden rounded-lg bg-background-elevated p-0.5'
          : 'data-[orientation=vertical]:px-1 data-[orientation=horizontal]:py-1 *:data-[slot=tabs-trigger]:hover:bg-background-elevated',
        className
      )}
      data-slot="tabs-list"
      {...listProps}
    >
      {children}
      {indicatorPosition && (
        <motion.div
          className={cn(
            'absolute bottom-0 left-0',
            variant === 'underline'
              ? 'z-10 h-0.5 bg-primary'
              : '-z-1 rounded-md bg-background-base shadow-xs'
          )}
          initial={false}
          animate={{
            x: indicatorPosition.left,
            y: -indicatorPosition.bottom,
            width: indicatorPosition.width,
            height:
              variant === 'underline' ? undefined : indicatorPosition.height
          }}
          transition={animated ? INDICATOR_TRANSITION : { duration: 0 }}
          data-slot="tab-indicator"
        />
      )}
    </TabsPrimitive.List>
  );
}

function TabsTab(props: TabsPrimitive.Tab.Props) {
  const { className, ...tabProps } = props;

  return (
    <TabsPrimitive.Tab
      className={cn(
        "[&_svg]:-mx-0.5 flex shrink-0 grow cursor-pointer items-center justify-center whitespace-nowrap rounded-md border border-transparent font-medium text-sm outline-none transition-[color,background-color,box-shadow] focus-visible:ring-2 focus-visible:ring-primary data-disabled:pointer-events-none data-disabled:opacity-64 [&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0",
        'hover:text-text-secondary data-active:text-text-primary',
        'h-8 gap-1 px-3 sm:h-8.5 sm:gap-1.5 sm:px-3.5',
        'data-[orientation=vertical]:w-full data-[orientation=vertical]:justify-start',
        className
      )}
      data-slot="tabs-trigger"
      {...tabProps}
    />
  );
}

function TabsPanel(props: TabsPrimitive.Panel.Props) {
  const { className, ...panelProps } = props;

  return (
    <TabsPrimitive.Panel
      className={cn('flex-1 outline-none', className)}
      data-slot="tabs-content"
      {...panelProps}
    />
  );
}

export {
  Tabs,
  TabsList,
  TabsTab,
  TabsTab as TabsTrigger,
  TabsPanel,
  TabsPanel as TabsContent
};

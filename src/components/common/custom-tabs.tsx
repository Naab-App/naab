import * as React from 'react';
import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { useThrottler } from '@tanstack/react-pacer';
import { motion } from 'motion/react';
import { TruncateText } from '@/components/common/truncate-text';
import { useTabIndicator } from '@/hooks/common/custom-tabs';
import { useHorizontalScrollHints } from '@/hooks/common/use-horizontal-scroll-hints';
import { cn } from '@/utils/common/cn';

export interface Tab {
  label: string;
  value: string;
}

interface TabsProps {
  tabs: Tab[];
  activeTab: string;
  onTabChange: (value: string) => void;
  onTabHover?: (value: string) => void;
  onTabPrefetch?: (value: string) => Promise<void> | void;
  isDisabled?: boolean;
  allLabel?: string;
  showAllTab?: boolean;
  tabMinWidth?: number;
  tabMaxWidth?: number;
  noNegativeMargin?: boolean;
}

const INDICATOR_TRANSITION = {
  type: 'spring' as const,
  stiffness: 500,
  damping: 35
};
const HOVER_PREFETCH_THROTTLE_MS = 120;

export function Tabs(props: TabsProps) {
  const showAllTab = props.showAllTab ?? false;
  const allTabs: Tab[] = showAllTab
    ? [{ label: props.allLabel || 'All', value: 'all' }, ...props.tabs]
    : props.tabs;
  const hasWidthConstraints = props.tabMinWidth || props.tabMaxWidth;

  const scrollContainerRef = React.useRef<HTMLDivElement>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const tabIndicator = useTabIndicator({
    activeTab: props.activeTab,
    containerRef
  });
  const scrollHints = useHorizontalScrollHints(scrollContainerRef);
  const inFlightPrefetches = React.useRef<Map<string, Promise<void>>>(
    new Map()
  );
  const prefetchTab = React.useCallback(
    (value: string) => {
      if (!props.onTabPrefetch || value === props.activeTab) {
        return Promise.resolve();
      }
      const existingPrefetch = inFlightPrefetches.current.get(value);
      if (existingPrefetch) {
        return existingPrefetch;
      }
      const prefetchPromise = Promise.resolve(props.onTabPrefetch(value))
        .catch(() => undefined)
        .finally(() => {
          inFlightPrefetches.current.delete(value);
        });
      inFlightPrefetches.current.set(value, prefetchPromise);

      return prefetchPromise;
    },
    [props.activeTab, props.onTabPrefetch]
  );
  const hoverPrefetchThrottler = useThrottler(
    (value: string) => {
      void prefetchTab(value);
    },
    {
      wait: HOVER_PREFETCH_THROTTLE_MS,
      leading: true,
      trailing: true
    },
    () => null
  );
  const handleTabHover = React.useCallback(
    (value: string) => {
      hoverPrefetchThrottler.maybeExecute(value);
      props.onTabHover?.(value);
    },
    [hoverPrefetchThrottler, props.onTabHover]
  );

  return (
    <div className="relative">
      <div
        ref={scrollContainerRef}
        className={cn(
          'border-b border-border-default overflow-x-auto hide-scrollbar mb-px max-md:mb-2',
          !props.noNegativeMargin && '-ms-4'
        )}
      >
        <div
          ref={containerRef}
          className={cn('relative flex', !hasWidthConstraints && 'min-w-max')}
        >
          {allTabs.map((tab) => {
            const isSelected = props.activeTab === tab.value;

            return (
              <button
                key={tab.value}
                ref={(element) => tabIndicator.registerTab(tab.value, element)}
                type="button"
                onClick={() => props.onTabChange(tab.value)}
                onMouseEnter={() => handleTabHover(tab.value)}
                onFocus={() => handleTabHover(tab.value)}
                disabled={props.isDisabled}
                style={{
                  minWidth: props.tabMinWidth
                    ? `${props.tabMinWidth}px`
                    : undefined,
                  maxWidth: props.tabMaxWidth
                    ? `${props.tabMaxWidth}px`
                    : undefined
                }}
                className={cn(
                  'relative px-4 py-3.25 text-sm font-medium transition-colors cursor-pointer text-start',
                  props.isDisabled && 'cursor-wait',
                  isSelected
                    ? 'text-primary'
                    : 'text-text-secondary hover:text-text-primary'
                )}
              >
                <TruncateText>{tab.label}</TruncateText>
              </button>
            );
          })}
          {tabIndicator.indicatorStyle && (
            <motion.div
              className="absolute bottom-0 h-0.5 bg-primary"
              initial={false}
              animate={{
                left: tabIndicator.indicatorStyle.left,
                width: tabIndicator.indicatorStyle.width
              }}
              transition={
                tabIndicator.shouldAnimate
                  ? INDICATOR_TRANSITION
                  : { duration: 0 }
              }
            />
          )}
        </div>
      </div>
      <div
        aria-hidden
        className={cn(
          'pointer-events-none absolute inset-y-0 start-0 z-10 flex w-8 items-center justify-start ps-1 transition-opacity duration-300',
          scrollHints.showLeft ? 'opacity-100' : 'opacity-0'
        )}
      >
        <CaretLeftIcon
          className="size-3.5 text-text-secondary animate-scroll-hint-left"
          weight="bold"
        />
      </div>
      <div
        aria-hidden
        className={cn(
          'pointer-events-none absolute inset-y-0 end-0 z-10 flex w-8 items-center justify-end pe-1 transition-opacity duration-300',
          scrollHints.showRight ? 'opacity-100' : 'opacity-0'
        )}
      >
        <CaretRightIcon
          className="size-3.5 text-text-secondary animate-scroll-hint-right"
          weight="bold"
        />
      </div>
    </div>
  );
}

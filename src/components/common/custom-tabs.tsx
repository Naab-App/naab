import * as React from 'react';
import type { Tab } from '@/@types/common/components/custom-tabs';
import { motion } from 'motion/react';
import { TruncateText } from '@/components/common/truncate-text';
import { useTabIndicator } from '@/hooks/common/custom-tabs';
import { useMouseImmediatePress } from '@/hooks/common/mouse-immediate-press';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import { cn } from '@/utils/common/cn';

export type { Tab } from '@/@types/common/components/custom-tabs';

interface TabsProps {
  tabs: Tab[];
  activeTab: string;
  onTabChange: (value: string) => void;
  onTabHover?: (value: string) => void;
  onTabPrefetch?: (value: string) => Promise<void> | void;
  prefetchOnHover?: boolean;
  isDisabled?: boolean;
  allLabel?: string;
  showAllTab?: boolean;
  tabMinWidth?: number;
  tabMaxWidth?: number;
  noNegativeMargin?: boolean;
  /** Matches parent horizontal padding so the tab strip bleeds to both edges (default assumes px-4). */
  inlineBleedClassName?: string;
}

const INDICATOR_TRANSITION = {
  type: 'spring' as const,
  stiffness: 500,
  damping: 35
};

export function Tabs(props: TabsProps) {
  const reduceMotion = useUserPreferencesStore(
    (state) => state.appearance.reduceMotion
  );
  const showAllTab = props.showAllTab ?? false;
  const allTabs: Tab[] = showAllTab
    ? [{ label: props.allLabel || 'All', value: 'all' }, ...props.tabs]
    : props.tabs;
  const hasWidthConstraints = props.tabMinWidth || props.tabMaxWidth;

  const scrollContainerRef = React.useRef<HTMLDivElement>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const tabIndicator = useTabIndicator({
    activeTab: props.activeTab,
    containerRef,
    scrollContainerRef,
    pressPreviewEnabled: !reduceMotion
  });
  const mouseImmediatePress = useMouseImmediatePress();

  return (
    <div className="relative">
      <div
        ref={scrollContainerRef}
        className={cn(
          'border-b border-border-default overflow-x-auto hide-scrollbar mb-px max-md:mb-2',
          !props.noNegativeMargin && (props.inlineBleedClassName ?? '-mx-4')
        )}
      >
        <div
          ref={containerRef}
          className={cn('relative flex', !hasWidthConstraints && 'min-w-max')}
        >
          {allTabs.map((tab) => {
            const isSelected = props.activeTab === tab.value;
            const press = mouseImmediatePress.bindPress((_event) =>
              props.onTabChange(tab.value)
            );

            return (
              <button
                key={tab.value}
                ref={(element) => tabIndicator.registerTab(tab.value, element)}
                type="button"
                onClick={press.onClick}
                onPointerDown={(event) => {
                  tabIndicator.handlePointerDown(tab.value, event);
                  press.onPointerDown(event);
                }}
                onPointerUp={press.onPointerUp}
                onPointerCancel={press.onPointerCancel}
                onMouseEnter={() => props.onTabHover?.(tab.value)}
                onFocus={() => props.onTabHover?.(tab.value)}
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
                  'relative cursor-pointer border-0 bg-transparent px-4 py-3.25 text-start text-sm font-medium shadow-none transition-colors select-none',
                  'hover:bg-transparent focus-visible:bg-transparent focus-visible:outline-none focus-visible:ring-0 active:bg-transparent',
                  '[-webkit-tap-highlight-color:transparent] [touch-action:manipulation]',
                  props.isDisabled && 'cursor-wait',
                  isSelected
                    ? 'text-primary'
                    : 'text-text-secondary hover:bg-transparent hover:text-text-primary'
                )}
              >
                <TruncateText>{tab.label}</TruncateText>
              </button>
            );
          })}
          {tabIndicator.indicatorStyle && (
            <motion.div
              className="pointer-events-none absolute bottom-0 z-10 h-0.5 bg-primary"
              initial={false}
              animate={{
                left: tabIndicator.indicatorStyle.left,
                width: tabIndicator.indicatorStyle.width
              }}
              transition={
                tabIndicator.shouldAnimate && !reduceMotion
                  ? INDICATOR_TRANSITION
                  : { duration: 0 }
              }
            />
          )}
        </div>
      </div>
    </div>
  );
}

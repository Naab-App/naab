import * as React from 'react';
import { motion } from 'motion/react';
import { TruncateText } from '@/components/common/truncate-text';
import { useTabIndicator } from '@/hooks/common/custom-tabs';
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

export function Tabs(props: TabsProps) {
  const showAllTab = props.showAllTab ?? false;
  const allTabs: Tab[] = showAllTab
    ? [{ label: props.allLabel || 'All', value: 'all' }, ...props.tabs]
    : props.tabs;
  const hasWidthConstraints = props.tabMinWidth || props.tabMaxWidth;

  const containerRef = React.useRef<HTMLDivElement>(null);
  const tabIndicator = useTabIndicator({
    activeTab: props.activeTab,
    containerRef
  });

  return (
    <div
      className={cn(
        'border-b border-border-default overflow-x-auto hide-scrollbar w-[110%] mb-px max-md:mb-2',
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
              onMouseDown={(e) => {
                if (e.button === 0) {
                  props.onTabChange(tab.value);
                }
              }}
              onClick={(e) => {
                if (e.detail === 0) {
                  props.onTabChange(tab.value);
                }
              }}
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
  );
}

import * as React from 'react';
import type {
  CustomTabsProps,
  Tab
} from '@/@types/common/components/custom-tabs';
import { motion } from 'motion/react';
import { TruncateText } from '@/components/common/truncate-text';
import { useTabIndicator } from '@/hooks/common/custom-tabs';
import { useMouseImmediatePress } from '@/hooks/common/mouse-immediate-press';
import { cn } from '@/utils/common/cn';

const INDICATOR_TRANSITION = {
  type: 'spring' as const,
  stiffness: 500,
  damping: 35
};

function resolveDisplayTabs(props: CustomTabsProps): Tab[] {
  if (!props.showAllTab) {
    return props.tabs;
  }

  return [{ label: props.allLabel, value: 'all' }, ...props.tabs];
}

interface CustomTabButtonProps {
  tab: Tab;
  isSelected: boolean;
  isDisabled?: boolean;
  tabMinWidth?: number;
  tabMaxWidth?: number;
  onTabChange: (value: string) => void;
  onTabHover?: (value: string) => void;
  tabIndicator: ReturnType<typeof useTabIndicator>;
  mouseImmediatePress: ReturnType<typeof useMouseImmediatePress>;
}

function CustomTabButton(props: CustomTabButtonProps) {
  const press = props.mouseImmediatePress.bindPress(() =>
    props.onTabChange(props.tab.value)
  );

  return (
    <button
      ref={(element) => props.tabIndicator.registerTab(props.tab.value, element)}
      type="button"
      onClick={press.onClick}
      onPointerDown={(event) => {
        props.tabIndicator.handlePointerDown(props.tab.value, event);
        press.onPointerDown(event);
      }}
      onPointerUp={press.onPointerUp}
      onPointerCancel={press.onPointerCancel}
      onMouseEnter={() => props.onTabHover?.(props.tab.value)}
      onFocus={() => props.onTabHover?.(props.tab.value)}
      disabled={props.isDisabled}
      style={{
        minWidth:
          props.tabMinWidth != null ? `${props.tabMinWidth}px` : undefined,
        maxWidth:
          props.tabMaxWidth != null ? `${props.tabMaxWidth}px` : undefined
      }}
      className={cn(
        'relative scroll-ms-2 scroll-me-2 cursor-pointer border-0 bg-transparent px-4 py-3.25 text-start text-sm font-medium shadow-none transition-colors select-none',
        'hover:bg-transparent focus-visible:bg-transparent focus-visible:outline-none focus-visible:ring-0 active:bg-transparent',
        '[-webkit-tap-highlight-color:transparent] [touch-action:manipulation]',
        props.isDisabled && 'cursor-wait',
        props.isSelected
          ? 'text-primary'
          : 'text-text-secondary hover:bg-transparent hover:text-text-primary'
      )}
    >
      <TruncateText>{props.tab.label}</TruncateText>
    </button>
  );
}

function TabsComponent(props: CustomTabsProps) {
  const displayTabs = resolveDisplayTabs(props);
  const hasWidthConstraints =
    props.tabMinWidth != null || props.tabMaxWidth != null;

  const scrollContainerRef = React.useRef<HTMLDivElement>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const tabIndicator = useTabIndicator({
    activeTab: props.activeTab,
    containerRef,
    scrollContainerRef
  });
  const mouseImmediatePress = useMouseImmediatePress();

  return (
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
        {displayTabs.map((tab) => (
          <CustomTabButton
            key={tab.value}
            tab={tab}
            isSelected={props.activeTab === tab.value}
            isDisabled={props.isDisabled}
            tabMinWidth={props.tabMinWidth}
            tabMaxWidth={props.tabMaxWidth}
            onTabChange={props.onTabChange}
            onTabHover={props.onTabHover}
            tabIndicator={tabIndicator}
            mouseImmediatePress={mouseImmediatePress}
          />
        ))}
        {tabIndicator.indicatorStyle && (
          <motion.div
            className="pointer-events-none absolute bottom-0 z-10 h-0.5 bg-primary"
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

export const Tabs = React.memo(TabsComponent);

import { cn } from '@/utils/common';

export interface Tab {
  label: string;
  value: string;
}

interface TabsProps {
  tabs: Tab[];
  activeTab: string;
  onTabChange: (value: string) => void;
  allLabel?: string;
  showAllTab?: boolean;
  tabMinWidth?: number;
  tabMaxWidth?: number;
}

export function Tabs(props: TabsProps) {
  const showAllTab = props.showAllTab ?? false;
  const allTabs: Tab[] = showAllTab
    ? [{ label: props.allLabel || 'All', value: 'all' }, ...props.tabs]
    : props.tabs;
  const hasWidthConstraints = props.tabMinWidth || props.tabMaxWidth;
  return (
    <div className="border-b border-border-default overflow-x-auto hide-scrollbar -ms-4 w-[110%] mb-px max-md:mb-2">
      <div className={cn('flex', !hasWidthConstraints && 'min-w-max')}>
        {allTabs.map((tab) => {
          const isSelected = props.activeTab === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              title={hasWidthConstraints ? tab.label : undefined}
              onClick={() => props.onTabChange(tab.value)}
              style={{
                minWidth: props.tabMinWidth
                  ? `${props.tabMinWidth}px`
                  : undefined,
                maxWidth: props.tabMaxWidth
                  ? `${props.tabMaxWidth}px`
                  : undefined
              }}
              className={cn(
                'relative px-4 py-3.25 text-sm font-medium transition-colors border-b-2 -mb-px cursor-pointer',
                hasWidthConstraints ? 'truncate' : 'whitespace-nowrap',
                isSelected
                  ? 'text-primary border-primary'
                  : 'text-text-secondary border-transparent hover:text-text-primary'
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

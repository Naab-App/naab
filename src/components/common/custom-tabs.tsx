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
}

export function Tabs(props: TabsProps) {
  const showAllTab = props.showAllTab ?? false;
  const allTabs: Tab[] = showAllTab
    ? [{ label: props.allLabel || 'All', value: 'all' }, ...props.tabs]
    : props.tabs;
  return (
    <div className="border-b border-border-default overflow-x-auto hide-scrollbar">
      <div className="flex min-w-max">
        {allTabs.map((tab) => {
          const isSelected = props.activeTab === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => props.onTabChange(tab.value)}
              className={cn(
                'relative px-2 md:px-4 py-1.5 md:py-3.25 text-xs md:text-sm font-medium transition-colors border-b-2 -mb-px cursor-pointer whitespace-nowrap',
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

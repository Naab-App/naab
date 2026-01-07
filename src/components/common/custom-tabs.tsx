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

interface TabsComponentProps {
  props: TabsProps;
}

export function Tabs(props: TabsComponentProps) {
  const tabsProps = props.props;
  const showAllTab = tabsProps.showAllTab ?? false;

  const allTabs: Tab[] = showAllTab
    ? [{ label: tabsProps.allLabel || 'All', value: 'all' }, ...tabsProps.tabs]
    : tabsProps.tabs;

  return (
    <div className="-mx-6 px-6 border-b border-border-default">
      <div className="flex">
        {allTabs.map((tab) => {
          const isSelected = tabsProps.activeTab === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              onMouseDown={(event) => {
                if (event.button === 0) {
                  tabsProps.onTabChange(tab.value);
                }
              }}
              className={cn(
                'relative px-4 py-3.25 text-sm font-medium transition-colors border-b-2 -mb-px cursor-pointer',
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

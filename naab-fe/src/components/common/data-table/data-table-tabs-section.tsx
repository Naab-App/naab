import type { ReactNode } from 'react';
import type { Tab } from '@/@types/common/components/custom-tabs';
import { Tabs } from '@/components/common/custom-tabs';
import { cn } from '@/utils/common/cn';

interface DataTableTabsSectionProps {
  tabs: Tab[];
  activeTab: string;
  onTabChange: (value: string) => void;
  tabsContainerClassName?: string;
  inlineBleedClassName?: string;
  children: ReactNode;
}

export function DataTableTabsSection(props: DataTableTabsSectionProps) {
  return (
    <div className="flex flex-col flex-1 min-h-0 w-full">
      <div
        className={cn('px-4 md:pt-4 shrink-0', props.tabsContainerClassName)}
      >
        <Tabs
          tabs={props.tabs}
          activeTab={props.activeTab}
          onTabChange={props.onTabChange}
          inlineBleedClassName={props.inlineBleedClassName}
        />
      </div>
      {props.children}
    </div>
  );
}

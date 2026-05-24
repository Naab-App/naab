import type { ComponentProps, ReactNode } from 'react';
import { Tabs } from '@/components/common/custom-tabs';
import { cn } from '@/utils/common/cn';

type DataTableTabsProps = Pick<
  ComponentProps<typeof Tabs>,
  'tabs' | 'activeTab' | 'onTabChange' | 'inlineBleedClassName'
>;

interface DataTableTabsSectionProps extends DataTableTabsProps {
  tabsContainerClassName?: string;
  children: ReactNode;
}

export function DataTableTabsSection(props: DataTableTabsSectionProps) {
  const { tabsContainerClassName, children, ...tabsProps } = props;

  return (
    <div className="flex min-h-0 flex-1 w-full flex-col">
      <div className={cn('shrink-0 px-4 md:pt-4', tabsContainerClassName)}>
        <Tabs {...tabsProps} />
      </div>
      {children}
    </div>
  );
}

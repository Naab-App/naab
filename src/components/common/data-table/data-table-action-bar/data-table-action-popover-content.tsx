import { lazy } from 'react';
import type { AdvancedFiltersResultHook } from '@/hooks/common/advanced-filters';
import type { ColumnSettingsResultHook } from '@/hooks/common/column-settings';
import { DeferredLazyRender } from '@/components/common/deferred-lazy-render';
import {
  DynamicPopoverContent,
  DynamicPopoverPanel
} from '@/components/ui/dynamic-popover/dynamic-popover-content';

const LazyAdvancedFilterPanelContent = lazy(() =>
  import('@/components/common/data-table/advanced-filters/advanced-filter-panel-content').then(
    (module) => ({
      default: module.AdvancedFilterPanelContent
    })
  )
);

const LazyColumnSettingsPopoverContent = lazy(() =>
  import('@/components/common/data-table/column-settings-popover/column-settings-popover-content').then(
    (module) => ({
      default: module.ColumnSettingsPopoverContent
    })
  )
);

interface DataTableActionPopoverContentProps {
  activePanel: string | null;
  advancedFilters?: AdvancedFiltersResultHook;
  columnSettings?: ColumnSettingsResultHook;
}

export function DataTableActionPopoverContent(
  props: DataTableActionPopoverContentProps
) {
  return (
    <DynamicPopoverContent align="end" sideOffset={8}>
      {props.advancedFilters && (
        <DynamicPopoverPanel
          panelId="filters"
          className="flex h-auto max-h-[50dvh] w-max max-w-[calc(100vw-2rem)] flex-col overflow-hidden sm:max-w-4xl"
        >
          <DeferredLazyRender
            isOpen={props.activePanel === 'filters'}
            keepMountedAfterOpen
          >
            <LazyAdvancedFilterPanelContent
              advancedFilters={props.advancedFilters}
            />
          </DeferredLazyRender>
        </DynamicPopoverPanel>
      )}
      {props.columnSettings && (
        <DynamicPopoverPanel
          panelId="columns"
          className="w-[calc(100vw-2rem)] overflow-hidden md:w-70"
        >
          <DeferredLazyRender
            isOpen={props.activePanel === 'columns'}
            keepMountedAfterOpen
          >
            <LazyColumnSettingsPopoverContent
              columnSettings={props.columnSettings}
            />
          </DeferredLazyRender>
        </DynamicPopoverPanel>
      )}
    </DynamicPopoverContent>
  );
}

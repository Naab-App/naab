import { AdvancedFilterBuilder } from '@/components/common/data-table/advanced-filters/advanced-filter-builder';
import { useDynamicPopover } from '@/components/ui/dynamic-popover/dynamic-popover-context';
import type { AdvancedFiltersResultHook } from '@/hooks/common/advanced-filters';

interface AdvancedFilterPanelContentProps {
  advancedFilters: AdvancedFiltersResultHook;
}

export function AdvancedFilterPanelContent(
  props: AdvancedFilterPanelContentProps
) {
  const { close } = useDynamicPopover();

  return (
    <AdvancedFilterBuilder
      advancedFilters={props.advancedFilters}
      onClose={close}
    />
  );
}

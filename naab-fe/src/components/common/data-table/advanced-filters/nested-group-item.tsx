import type { FilterGroup } from '@/@types/common/advanced-filters';
import { FilterConnector } from './filter-connector';
import { FilterGroupContent } from './filter-group-content';
import { GroupActionsMenu } from './group-actions-menu';
import type { AdvancedFiltersResultHook } from '@/hooks/common/advanced-filters';

interface NestedGroupItemProps {
  advancedFilters: AdvancedFiltersResultHook;
  group: FilterGroup;
  parentGroupId: string;
  parentConnector: FilterGroup['connector'];
  isFirst: boolean;
  isConnectorEditable: boolean;
  depth: number;
  autoFocusFirstValue?: boolean;
}

export function NestedGroupItem(props: NestedGroupItemProps) {
  return (
    <div className="grid min-w-0 grid-cols-[auto_1fr_auto] items-start gap-x-2.5">
      <FilterConnector
        connector={props.parentConnector}
        isFirst={props.isFirst}
        isEditable={props.isConnectorEditable}
        onConnectorChange={(connector) =>
          props.advancedFilters.updateGroupConnector(
            props.parentGroupId,
            connector
          )
        }
      />
      <FilterGroupContent
        advancedFilters={props.advancedFilters}
        group={props.group}
        depth={props.depth + 1}
        autoFocusFirstValue={props.autoFocusFirstValue}
      />
      <GroupActionsMenu
        advancedFilters={props.advancedFilters}
        groupId={props.group.id}
        parentGroupId={props.parentGroupId}
      />
    </div>
  );
}

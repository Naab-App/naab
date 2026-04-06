import type {
  FilterConnector as FilterConnectorType,
  FilterGroup
} from '@/@types/common/advanced-filters';
import { FilterConnector } from './filter-connector';
import { FilterGroupContent } from './filter-group-content';
import { GroupActionsMenu } from './group-actions-menu';
import type { UseAdvancedFiltersReturn } from '@/hooks/common/use-advanced-filters';

interface NestedGroupItemProps {
  advancedFilters: UseAdvancedFiltersReturn;
  group: FilterGroup;
  parentGroupId: string;
  parentConnector: FilterConnectorType;
  isFirst: boolean;
  isConnectorEditable: boolean;
  depth: number;
  autoFocusFirstValue?: boolean;
}

export function NestedGroupItem(props: NestedGroupItemProps) {
  return (
    <div className="flex items-start gap-2.5 min-w-0">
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
      <div className="flex-1 min-w-0">
        <FilterGroupContent
          advancedFilters={props.advancedFilters}
          group={props.group}
          parentGroupId={props.parentGroupId}
          depth={props.depth + 1}
          autoFocusFirstValue={props.autoFocusFirstValue}
        />
      </div>
      <GroupActionsMenu
        advancedFilters={props.advancedFilters}
        groupId={props.group.id}
        parentGroupId={props.parentGroupId}
      />
    </div>
  );
}

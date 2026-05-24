import {
  MAX_NESTING_DEPTH,
  type FilterGroup
} from '@/@types/common/advanced-filters';
import { AddFilterButton } from './add-filter-button';
import { FilterRuleRow } from './filter-rule-row';
import { NestedGroupItem } from './nested-group-item';
import type { AdvancedFiltersResultHook } from '@/hooks/common/advanced-filters';
import { cn } from '@/utils/common/cn';

interface FilterGroupContentProps {
  advancedFilters: AdvancedFiltersResultHook;
  group: FilterGroup;
  depth: number;
  autoFocusFirstValue?: boolean;
}

export function FilterGroupContent(props: FilterGroupContentProps) {
  const canAddGroup = props.depth < MAX_NESTING_DEPTH;

  return (
    <div
      className={cn(
        'flex flex-col gap-2.5 min-w-0',
        props.depth > 0 &&
          'border border-border-default rounded-xl p-4 bg-background-elevated/30'
      )}
    >
      {props.group.items.map((item, index) => {
        const focusFirstValue = props.autoFocusFirstValue && index === 0;
        const childProps = {
          advancedFilters: props.advancedFilters,
          parentGroupId: props.group.id,
          isFirst: index === 0,
          isConnectorEditable: index === 1,
          parentConnector: props.group.connector,
          depth: props.depth
        };

        if (item.type === 'rule') {
          return (
            <FilterRuleRow
              key={item.id}
              {...childProps}
              rule={item}
              isFirstValueFocusTarget={focusFirstValue}
            />
          );
        }

        return (
          <NestedGroupItem
            key={item.id}
            {...childProps}
            group={item}
            autoFocusFirstValue={focusFirstValue}
          />
        );
      })}
      <AddFilterButton
        canAddGroup={canAddGroup}
        onAddRule={() => props.advancedFilters.addRule(props.group.id)}
        onAddGroup={
          canAddGroup
            ? () => props.advancedFilters.addGroup(props.group.id)
            : undefined
        }
      />
    </div>
  );
}

import type { FilterGroup } from '@/@types/common/advanced-filters';
import { MAX_NESTING_DEPTH } from '@/@types/common/advanced-filters';
import { AddFilterButton } from './add-filter-button';
import { FilterRuleRow } from './filter-rule-row';
import { NestedGroupItem } from './nested-group-item';
import type { UseAdvancedFiltersReturn } from '@/hooks/common/use-advanced-filters';
import { cn } from '@/utils/common/cn';

interface FilterGroupContentProps {
  advancedFilters: UseAdvancedFiltersReturn;
  group: FilterGroup;
  parentGroupId?: string;
  depth: number;
  autoFocusFirstValue?: boolean;
}

export function FilterGroupContent(props: FilterGroupContentProps) {
  const { advancedFilters, group, depth, autoFocusFirstValue } = props;
  const canAddGroup = depth < MAX_NESTING_DEPTH;
  const isNested = depth > 0;

  return (
    <div
      className={cn(
        'flex flex-col gap-2.5 min-w-0',
        isNested &&
          'border border-border-default rounded-xl p-4 bg-background-elevated/30'
      )}
    >
      {group.items.map((item, index) => {
        const focusFirstValue = !!autoFocusFirstValue && index === 0;

        if (item.type === 'rule') {
          return (
            <FilterRuleRow
              key={item.id}
              advancedFilters={advancedFilters}
              rule={item}
              parentGroupId={group.id}
              isFirst={index === 0}
              isConnectorEditable={index === 1}
              parentConnector={group.connector}
              depth={depth}
              isFirstValueFocusTarget={focusFirstValue}
            />
          );
        }

        return (
          <NestedGroupItem
            key={item.id}
            advancedFilters={advancedFilters}
            group={item}
            parentGroupId={group.id}
            parentConnector={group.connector}
            isFirst={index === 0}
            isConnectorEditable={index === 1}
            depth={depth}
            autoFocusFirstValue={focusFirstValue}
          />
        );
      })}
      <AddFilterButton
        canAddGroup={canAddGroup}
        onAddRule={() => advancedFilters.addRule(group.id)}
        onAddGroup={
          canAddGroup ? () => advancedFilters.addGroup(group.id) : undefined
        }
      />
    </div>
  );
}

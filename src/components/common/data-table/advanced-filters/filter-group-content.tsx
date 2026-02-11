import {
  CaretDownIcon,
  CopyIcon,
  DotsThreeIcon,
  PlusIcon,
  TrashIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import type {
  FilterConnector as FilterConnectorType,
  FilterGroup
} from '@/@types/common/advanced-filters';
import { MAX_NESTING_DEPTH } from '@/@types/common/advanced-filters';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/menu';
import type { UseAdvancedFiltersReturn } from '@/hooks/common/use-advanced-filters';
import { cn } from '@/utils/common';

import { FilterConnector } from './filter-connector';
import { FilterRuleRow } from './filter-rule-row';

interface FilterGroupContentProps {
  advancedFilters: UseAdvancedFiltersReturn;
  group: FilterGroup;
  parentGroupId?: string;
  depth: number;
}

export function FilterGroupContent(props: FilterGroupContentProps) {
  const canAddGroup = props.depth < MAX_NESTING_DEPTH;
  const isNested = props.depth > 0;

  return (
    <div
      className={cn(
        'flex flex-col gap-2.5',
        isNested &&
          'border border-border-default rounded-xl p-4 bg-background-elevated/30'
      )}
    >
      {props.group.items.map((item, index) => {
        if (item.type === 'rule') {
          return (
            <FilterRuleRow
              key={item.id}
              advancedFilters={props.advancedFilters}
              rule={item}
              parentGroupId={props.group.id}
              isFirst={index === 0}
              parentConnector={props.group.connector}
              depth={props.depth}
            />
          );
        }
        return (
          <NestedGroupItem
            key={item.id}
            advancedFilters={props.advancedFilters}
            group={item}
            parentGroupId={props.group.id}
            parentConnector={props.group.connector}
            isFirst={index === 0}
            depth={props.depth}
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

interface NestedGroupItemProps {
  advancedFilters: UseAdvancedFiltersReturn;
  group: FilterGroup;
  parentGroupId: string;
  parentConnector: FilterConnectorType;
  isFirst: boolean;
  depth: number;
}

function NestedGroupItem(props: NestedGroupItemProps) {
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center gap-2.5">
        <FilterConnector
          connector={props.parentConnector}
          isFirst={props.isFirst}
          onConnectorChange={(connector) =>
            props.advancedFilters.updateGroupConnector(
              props.parentGroupId,
              connector
            )
          }
        />
        <div className="flex-1" />
        <GroupActionsMenu
          advancedFilters={props.advancedFilters}
          groupId={props.group.id}
          parentGroupId={props.parentGroupId}
        />
      </div>
      <FilterGroupContent
        advancedFilters={props.advancedFilters}
        group={props.group}
        parentGroupId={props.parentGroupId}
        depth={props.depth + 1}
      />
    </div>
  );
}

interface GroupActionsMenuProps {
  advancedFilters: UseAdvancedFiltersReturn;
  groupId: string;
  parentGroupId: string;
}

function GroupActionsMenu(props: GroupActionsMenuProps) {
  const { t } = useTranslation();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          'flex items-center justify-center size-8 rounded-md shrink-0',
          'text-text-tertiary hover:text-text-primary hover:bg-background-elevated transition-colors'
        )}
      >
        <DotsThreeIcon weight="bold" className="size-4.5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem
          className="text-error"
          onClick={() =>
            props.advancedFilters.removeItem(props.groupId, props.parentGroupId)
          }
        >
          <TrashIcon className="size-4" />
          {t('common.advancedFilter.remove')}
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() =>
            props.advancedFilters.duplicateItem(
              props.groupId,
              props.parentGroupId
            )
          }
        >
          <CopyIcon className="size-4" />
          {t('common.advancedFilter.duplicate')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

interface AddFilterButtonProps {
  canAddGroup: boolean;
  onAddRule: () => void;
  onAddGroup?: () => void;
}

function AddFilterButton(props: AddFilterButtonProps) {
  const { t } = useTranslation();

  if (!props.canAddGroup) {
    return (
      <Button
        variant="ghost"
        size="sm"
        className="w-fit h-8 text-sm text-text-tertiary hover:text-text-primary gap-1.5 px-2.5"
        onClick={props.onAddRule}
      >
        <PlusIcon className="size-4" weight="bold" />
        {t('common.advancedFilter.addFilterRule')}
      </Button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="sm"
            className="w-fit h-8 text-sm text-text-tertiary hover:text-text-primary gap-1.5 px-2.5"
          />
        }
      >
        <PlusIcon className="size-4" weight="bold" />
        {t('common.advancedFilter.addFilterRule')}
        <CaretDownIcon className="size-3.5" weight="bold" />
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem onClick={props.onAddRule}>
          <PlusIcon className="size-4" />
          {t('common.advancedFilter.addFilterRule')}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={props.onAddGroup}>
          <PlusIcon className="size-4" />
          {t('common.advancedFilter.addFilterGroup')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

import { CopyIcon, DotsThreeIcon, TrashIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/menu';
import type { AdvancedFiltersResultHook } from '@/hooks/common/advanced-filters';
import { cn } from '@/utils/common/cn';

interface GroupActionsMenuProps {
  advancedFilters: AdvancedFiltersResultHook;
  groupId: string;
  parentGroupId: string;
}

export function GroupActionsMenu(props: GroupActionsMenuProps) {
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
          <TruncateText>{t('common.advancedFilter.remove')}</TruncateText>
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
          <TruncateText>{t('common.advancedFilter.duplicate')}</TruncateText>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

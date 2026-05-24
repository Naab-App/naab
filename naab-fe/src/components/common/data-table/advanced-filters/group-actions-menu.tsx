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

const menuTriggerClassName = cn(
  'flex size-8 shrink-0 items-center justify-center rounded-md',
  'text-text-tertiary transition-colors hover:bg-background-elevated hover:text-text-primary'
);

interface GroupActionsMenuProps {
  advancedFilters: Pick<
    AdvancedFiltersResultHook,
    'removeItem' | 'duplicateItem'
  >;
  groupId: string;
  parentGroupId: string;
}

export function GroupActionsMenu(props: GroupActionsMenuProps) {
  const { t } = useTranslation();
  const itemIds = [props.groupId, props.parentGroupId] as const;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={menuTriggerClassName}>
        <DotsThreeIcon weight="bold" className="size-4.5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem
          className="text-error"
          onClick={() => props.advancedFilters.removeItem(...itemIds)}
        >
          <TrashIcon className="size-4" />
          <TruncateText>{t('common.advancedFilter.remove')}</TruncateText>
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => props.advancedFilters.duplicateItem(...itemIds)}
        >
          <CopyIcon className="size-4" />
          <TruncateText>{t('common.advancedFilter.duplicate')}</TruncateText>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

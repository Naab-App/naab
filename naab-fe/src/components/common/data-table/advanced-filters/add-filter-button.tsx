import { CaretDownIcon, PlusIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/menu';

interface AddFilterButtonProps {
  canAddGroup: boolean;
  onAddRule: () => void;
  onAddGroup?: () => void;
}

export function AddFilterButton(props: AddFilterButtonProps) {
  const { t } = useTranslation();

  if (!props.canAddGroup) {
    return (
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-12 shrink-0" />
        <div className="flex-1 min-w-0">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="w-fit h-8 text-sm text-text-tertiary hover:text-text-primary gap-1.5 px-2.5 whitespace-nowrap"
            prefixIcon={PlusIcon}
            prefixIconProps={{ className: 'size-4', weight: 'bold' }}
            onClick={props.onAddRule}
          >
            <TruncateText>
              {t('common.advancedFilter.addFilterRule')}
            </TruncateText>
          </Button>
        </div>
        <div className="size-8 shrink-0" />
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2.5 min-w-0">
      <div className="w-12 shrink-0" />
      <div className="flex-1 min-w-0">
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="w-fit h-8 text-sm text-text-tertiary hover:text-text-primary gap-1.5 px-2.5 whitespace-nowrap"
                prefixIcon={PlusIcon}
                prefixIconProps={{ className: 'size-4', weight: 'bold' }}
                suffixIcon={CaretDownIcon}
                suffixIconProps={{ className: 'size-3.5', weight: 'bold' }}
              />
            }
          >
            <TruncateText>
              {t('common.advancedFilter.addFilterRule')}
            </TruncateText>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem onClick={props.onAddRule}>
              <PlusIcon className="size-4" />
              <TruncateText>
                {t('common.advancedFilter.addFilterRule')}
              </TruncateText>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={props.onAddGroup}>
              <PlusIcon className="size-4" />
              <TruncateText>
                {t('common.advancedFilter.addFilterGroup')}
              </TruncateText>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="size-8 shrink-0" />
    </div>
  );
}

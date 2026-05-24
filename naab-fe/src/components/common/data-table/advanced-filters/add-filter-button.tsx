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

const ADD_FILTER_BTN_CLASS =
  'w-fit h-8 text-sm text-text-tertiary hover:text-text-primary gap-1.5 px-2.5 whitespace-nowrap';

const PLUS_ICON_PROPS = { className: 'size-4', weight: 'bold' as const };

export function AddFilterButton(props: AddFilterButtonProps) {
  const { t } = useTranslation();
  const ruleLabel = t('common.advancedFilter.addFilterRule');

  const buttonProps = {
    type: 'button' as const,
    variant: 'ghost' as const,
    size: 'sm' as const,
    className: ADD_FILTER_BTN_CLASS,
    prefixIcon: PlusIcon,
    prefixIconProps: PLUS_ICON_PROPS
  };

  return (
    <div className="flex items-center gap-2.5 min-w-0">
      <div className="w-12 shrink-0" />
      <div className="flex-1 min-w-0">
        {props.canAddGroup ? (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  {...buttonProps}
                  suffixIcon={CaretDownIcon}
                  suffixIconProps={{ className: 'size-3.5', weight: 'bold' }}
                />
              }
            >
              <TruncateText>{ruleLabel}</TruncateText>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onClick={props.onAddRule}>
                <PlusIcon className="size-4" />
                <TruncateText>{ruleLabel}</TruncateText>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={props.onAddGroup}>
                <PlusIcon className="size-4" />
                <TruncateText>
                  {t('common.advancedFilter.addFilterGroup')}
                </TruncateText>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <Button {...buttonProps} onClick={props.onAddRule}>
            <TruncateText>{ruleLabel}</TruncateText>
          </Button>
        )}
      </div>
      <div className="size-8 shrink-0" />
    </div>
  );
}

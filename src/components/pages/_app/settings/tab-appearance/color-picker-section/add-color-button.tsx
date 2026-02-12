import { PlusIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { cn } from '@/utils/common';

interface AddColorButtonProps {
  isCustomColorLimitReached: boolean;
  maxCustomColors: number;
  onClick: () => void;
  onRegisterAnchor: (anchorKey: string, element: HTMLElement | null) => void;
}

export function AddColorButton(props: AddColorButtonProps) {
  const { t } = useTranslation();
  return (
    <Tooltip open={props.isCustomColorLimitReached ? undefined : false}>
      <TooltipTrigger
        render={
          <div
            ref={(element) => {
              props.onRegisterAnchor('add-new', element);
            }}
          />
        }
      >
        <Button
          type="button"
          variant="ghost"
          size="equal"
          roundness="full"
          onClick={props.onClick}
          className={cn(
            'size-8 p-0 border-2 border-dashed transition-all duration-200',
            props.isCustomColorLimitReached
              ? 'border-border-default text-text-tertiary opacity-60 cursor-not-allowed'
              : 'border-border-default hover:border-text-secondary hover:scale-110'
          )}
          title={t('settings.appearance.systemColor.custom')}
        >
          <PlusIcon className="size-4 text-text-tertiary" weight="bold" />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="top" variant="error">
        {t('settings.appearance.systemColor.maxColorsReached', {
          count: props.maxCustomColors
        })}
      </TooltipContent>
    </Tooltip>
  );
}

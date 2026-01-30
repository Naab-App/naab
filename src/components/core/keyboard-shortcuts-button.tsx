import { KeyboardIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Kbd, KbdGroup } from '@/components/ui/kbd';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { useIsTablePage } from '@/hooks/core/use-is-table-page';
import { useDialogsStore } from '@/stores/dialogs';
import { cn } from '@/utils/common';

export function KeyboardShortcutsButton() {
  const { t } = useTranslation();
  const openFn = useDialogsStore((state) => state.open);
  const open = () => openFn('keyboardShortcuts');
  const isTablePage = useIsTablePage();

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger
          render={(props) => (
            <Button
              {...props}
              variant="outline"
              size="equal"
              className={cn(
                'hidden md:inline-flex md:fixed end-4 z-40 size-10 rounded-full shadow-lg hover:shadow-xl transition-shadow',
                isTablePage ? 'bottom-20' : 'bottom-4'
              )}
              onClick={open}
            >
              <KeyboardIcon className="size-5" weight="duotone" />
            </Button>
          )}
        />
        <TooltipContent side="top" sideOffset={8}>
          <span className="flex items-center gap-1.5">
            {t('keyboardShortcuts.button.tooltip')}
            <KbdGroup>
              <Kbd>Ctrl</Kbd>
              <Kbd>.</Kbd>
            </KbdGroup>
          </span>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

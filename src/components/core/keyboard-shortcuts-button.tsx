import { KeyboardIcon } from '@phosphor-icons/react';
import { useRouterState } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Kbd, KbdGroup } from '@/components/ui/kbd';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { useKeyboardShortcutsDialogStore } from '@/stores/keyboard-shortcuts-dialog';

const AUTH_ROUTES = [
  '/sign-in',
  '/sign-up',
  '/verify-email',
  '/create-clinic',
  '/select-clinic',
  '/accept-invitation'
];

function isAuthRoute(pathname: string): boolean {
  return AUTH_ROUTES.some((route) => pathname.startsWith(route));
}

export function KeyboardShortcutsButton() {
  const { t } = useTranslation();
  const open = useKeyboardShortcutsDialogStore((state) => state.open);
  const pathname = useRouterState({
    select: (state) => state.location.pathname
  });

  if (isAuthRoute(pathname)) {
    return null;
  }

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger
          render={(props) => (
            <Button
              {...props}
              variant="outline"
              size="equal"
              className="hidden md:fixed bottom-4 end-4 z-40 size-10 rounded-full shadow-lg hover:shadow-xl transition-shadow"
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

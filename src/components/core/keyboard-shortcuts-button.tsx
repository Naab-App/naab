import { KeyboardIcon } from '@phosphor-icons/react';

import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { useKeyboardShortcutsDialogStore } from '@/stores/keyboard-shortcuts-dialog';

export function KeyboardShortcutsButton() {
  const open = useKeyboardShortcutsDialogStore((state) => state.open);

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger
          render={(props) => (
            <Button
              {...props}
              variant="outline"
              size="icon"
              className="fixed bottom-4 start-4 z-40 size-10 rounded-full shadow-lg hover:shadow-xl transition-shadow"
              onClick={open}
            >
              <KeyboardIcon className="size-5" weight="duotone" />
            </Button>
          )}
        />
        <TooltipContent side="top" sideOffset={8}>
          <span className="flex items-center gap-1.5">
            Keyboard Shortcuts
            <kbd className="rounded bg-background-muted px-1.5 py-0.5 text-xs font-medium">
              Ctrl + .
            </kbd>
          </span>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

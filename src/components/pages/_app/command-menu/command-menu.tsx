import { MagnifyingGlassIcon } from '@phosphor-icons/react';
import * as Dialog from '@radix-ui/react-dialog';
import { Command } from 'cmdk';

import { CommandItem } from './command-item';
import { useCommandMenu } from '@/hooks/pages/_app/command-menu/command-menu';

interface CommandMenuProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CommandMenu(props: CommandMenuProps) {
  const {
    inputRef,
    search,
    setSearch,
    quickActions,
    handleSelect,
    toggleOpen
  } = useCommandMenu(props.open, props.onOpenChange);

  return (
    <Dialog.Root open={props.open} onOpenChange={toggleOpen}>
      <Dialog.Portal>
        <Dialog.Overlay
          onClick={() => toggleOpen(false)}
          className="fixed inset-0 z-60 bg-background-overlay/80 backdrop-blur-md"
        />
        <Dialog.Content
          aria-label="مركز الأوامر"
          className="fixed left-1/2 top-1/2 z-70 w-[min(640px,calc(100%-1.5rem))] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-2xl border border-border-default bg-background-base shadow-[0_18px_60px_rgba(15,23,42,0.08),0_4px_20px_rgba(0,0,0,0.04)]"
        >
          <Command label="مركز الأوامر" className="w-full">
            <div className="p-4 pt-4 pb-3 text-text-primary">
              <div className="flex items-center gap-3 rounded-xl border border-border-default bg-background-surface p-3">
                <MagnifyingGlassIcon
                  className="size-4 text-text-tertiary"
                  weight="regular"
                />
                <Command.Input
                  ref={inputRef}
                  value={search}
                  onValueChange={setSearch}
                  autoFocus
                  placeholder="ابحث عن إجراء سريع…"
                  className="w-full bg-transparent text-[15px] text-text-primary placeholder:text-text-tertiary outline-none"
                />
              </div>
              <Command.Separator className="my-3 border-t border-border-default" />
              <Command.List className="max-h-[60vh] overflow-auto">
                <Command.Empty className="px-3 py-2 text-sm text-text-secondary">
                  لا توجد نتائج لـ &quot;{search}&quot;
                </Command.Empty>

                <Command.Group
                  heading="إجراءات سريعة"
                  className="space-y-1"
                  // @ts-expect-error headingClassName is not in the types but supported by cmkd-radix integration
                  headingClassName="px-1 py-1 text-[12px] font-semibold text-text-tertiary"
                >
                  {quickActions.map((action) => (
                    <CommandItem
                      key={action.value}
                      action={action}
                      onSelect={handleSelect}
                    />
                  ))}
                </Command.Group>
              </Command.List>
            </div>
          </Command>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

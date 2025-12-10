import { MagnifyingGlassIcon } from '@phosphor-icons/react';

import { useCommandMenu } from '../command-menu/command-menu-provider';
import { Input } from '@/components/ui/input';
import { Kbd, KbdGroup } from '@/components/ui/kbd';
import type { SidebarHook } from '@/hooks/pages/_app';
import { cn } from '@/utils/common';

interface GlobalSearchProps {
  sidebar: SidebarHook;
}

export function GlobalSearch(props: GlobalSearchProps) {
  const commandMenu = useCommandMenu();

  return (
    <Input
      size="lg"
      className={cn(
        'text-sm justify-start transition-all duration-300',
        props.sidebar.isOpen ? 'gap-x-1.5' : 'gap-x-2 cursor-pointer'
      )}
      placeholder="ابحث عن أي شيء بسرعة"
      aria-keyshortcuts="Alt+K"
      aria-label="فتح لوحة الأوامر"
      onClick={commandMenu.openMenu}
      onFocus={commandMenu.openMenu}
      prefixIcon={<MagnifyingGlassIcon className="size-4" weight="regular" />}
      suffixIcon={
        <KbdGroup
          className={cn(
            'p-0.5 flex flex-1 items-center justify-start transition-opacity duration-300',
            props.sidebar.isOpen ? 'opacity-100' : 'opacity-0'
          )}
        >
          <Kbd>Alt</Kbd>
          <Kbd>K</Kbd>
        </KbdGroup>
      }
    />
  );
}

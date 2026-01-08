import { MagnifyingGlassIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Input } from '@/components/ui/input';
import { Kbd, KbdGroup } from '@/components/ui/kbd';
import type { SidebarHook } from '@/hooks/pages/_app';
import { useCommandPaletteStore } from '@/stores/command-palette';
import { cn } from '@/utils/common';

interface GlobalSearchProps {
  sidebar: SidebarHook;
}

export function GlobalSearch(props: GlobalSearchProps) {
  const { t } = useTranslation();
  const openCommandPalette = useCommandPaletteStore((state) => state.open);

  return (
    <div onClick={openCommandPalette} className="cursor-pointer">
      <Input
        size="lg"
        className={cn(
          'text-sm justify-start transition-all duration-300 pointer-events-none',
          props.sidebar.isOpen ? 'gap-x-1.5' : 'gap-x-2'
        )}
        placeholder={t('sidebar.globalSearch.placeholder')}
        aria-keyshortcuts="Ctrl+K"
        aria-label={t('sidebar.globalSearch.ariaLabel')}
        aria-labelledby="global-search-label"
        readOnly
        prefixIcon={<MagnifyingGlassIcon className="size-4" weight="regular" />}
        suffixIcon={
          <KbdGroup
            className={cn(
              'p-0.5 flex flex-1 items-center justify-start transition-opacity duration-300',
              props.sidebar.isOpen ? 'opacity-100' : 'opacity-0'
            )}
          >
            <Kbd>Ctrl</Kbd>
            <Kbd>K</Kbd>
          </KbdGroup>
        }
        id="global-search-label"
      />
    </div>
  );
}

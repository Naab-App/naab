import { MagnifyingGlassIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Input } from '@/components/ui/input';
import { Kbd, KbdGroup } from '@/components/ui/kbd';
import { Tooltip, TooltipPopup, TooltipTrigger } from '@/components/ui/tooltip';
import { useDirection } from '@/hooks/common/use-direction';
import type { SidebarHook } from '@/hooks/pages/_app/sidebar';
import { useDialogsStore } from '@/stores/dialogs/store';
import { cn } from '@/utils/common/cn';

interface GlobalSearchProps {
  sidebar: SidebarHook;
}

export function GlobalSearch(props: GlobalSearchProps) {
  const { t } = useTranslation();
  const direction = useDirection();
  const openFn = useDialogsStore((state) => state.open);
  const { sidebar } = props;
  const tooltipSide = direction === 'rtl' ? 'left' : 'right';

  const searchTrigger = (
    <div
      role="button"
      tabIndex={0}
      className="cursor-pointer"
      onClick={(event) => {
        if (event.button !== 0) {
          return;
        }
        event.preventDefault();
        openFn('commandPalette');
      }}
      onKeyDown={(event) =>
        (event.key === 'Enter' || event.key === ' ') &&
        (event.preventDefault(), openFn('commandPalette'))
      }
    >
      <Input
        size="lg"
        className={cn(
          'text-sm justify-start transition-[padding,width] duration-300'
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
              sidebar.isOpen ? 'opacity-100' : 'opacity-0'
            )}
          >
            <Kbd keyId="mod" />
            <Kbd keyId="k" />
          </KbdGroup>
        }
        id="global-search-label"
      />
    </div>
  );

  return (
    <Tooltip disabled={sidebar.isOpen}>
      <TooltipTrigger className="w-full" render={searchTrigger} />
      <TooltipPopup
        side={tooltipSide}
        sideOffset={8}
        className="max-w-xs whitespace-normal"
      >
        {t('sidebar.globalSearch.ariaLabel')}
      </TooltipPopup>
    </Tooltip>
  );
}

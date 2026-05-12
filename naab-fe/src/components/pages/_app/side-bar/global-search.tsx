import type { MouseEvent } from 'react';
import { MagnifyingGlassIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { DynamicTooltipTrigger } from '@/components/common/dynamic-tooltip-stable';
import { Button } from '@/components/ui/button';
import { Kbd, KbdGroup } from '@/components/ui/kbd';
import { useTouchScreen } from '@/hooks/common/touch-screen';
import type { SidebarHook } from '@/hooks/pages/_app/sidebar';
import { useDialogsStore } from '@/stores/dialogs/store';

interface GlobalSearchProps {
  sidebar: SidebarHook;
}

export function GlobalSearch(props: GlobalSearchProps) {
  const { t } = useTranslation();
  const openFn = useDialogsStore((state) => state.open);
  const touchScreen = useTouchScreen();
  const { sidebar } = props;

  const handleOpen = (event: MouseEvent<HTMLButtonElement>) => {
    if (event.button !== 0) {
      return;
    }
    event.preventDefault();
    openFn('commandPalette');
  };

  const searchTrigger = (
    <Button
      type="button"
      variant="input"
      layout="full"
      className="overflow-hidden"
      inputSidebarExpanded={sidebar.isOpen}
      prefixIcon={MagnifyingGlassIcon}
      prefixIconProps={{ weight: 'regular', className: 'size-4' }}
      suffixIcon={
        <KbdGroup className="shrink-0">
          <Kbd keyId="mod" />
          <Kbd keyId="k" />
        </KbdGroup>
      }
      onMouseDown={touchScreen.isPrimaryTouch ? undefined : handleOpen}
      onClick={handleOpen}
    >
      {t('sidebar.globalSearch.placeholder')}
    </Button>
  );

  return (
    <DynamicTooltipTrigger
      className="w-full"
      disabled={sidebar.isOpen}
      label={t('sidebar.globalSearch.ariaLabel')}
      render={searchTrigger}
    />
  );
}

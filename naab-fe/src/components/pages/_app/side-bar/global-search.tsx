import { MagnifyingGlassIcon } from '@phosphor-icons/react';
import { DynamicTooltipTrigger } from '@/components/common/dynamic-tooltip-stable';
import { Button } from '@/components/ui/button';
import { Kbd, KbdGroup } from '@/components/ui/kbd';
import { useGlobalSearch } from '@/hooks/pages/_app/side-bar/global-search';
import type { SidebarHook } from '@/hooks/pages/_app/sidebar';

interface GlobalSearchProps {
  sidebar: SidebarHook;
}

export function GlobalSearch(props: GlobalSearchProps) {
  const globalSearch = useGlobalSearch();

  const searchTrigger = (
    <Button
      type="button"
      variant="input"
      layout="full"
      className="overflow-hidden"
      inputSidebarExpanded={props.sidebar.isOpen}
      prefixIcon={MagnifyingGlassIcon}
      prefixIconProps={{ weight: 'regular', className: 'size-4' }}
      suffixIcon={
        <KbdGroup className="shrink-0">
          <Kbd keyId="mod" />
          <Kbd keyId="k" />
        </KbdGroup>
      }
      onMouseDown={
        globalSearch.touchScreen.isPrimaryTouch
          ? undefined
          : globalSearch.handleOpen
      }
      onClick={globalSearch.handleOpen}
    >
      {globalSearch.placeholder}
    </Button>
  );

  return (
    <DynamicTooltipTrigger
      className="w-full"
      disabled={props.sidebar.isOpen}
      label={globalSearch.tooltipLabel}
      render={searchTrigger}
    />
  );
}

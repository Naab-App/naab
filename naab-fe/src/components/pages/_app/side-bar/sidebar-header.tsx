import { NaabLogo } from '@/assets/common/naab-logo';
import { NaabTypographyLogo } from '@/assets/common/naab-typography-logo';
import { DynamicTooltipTrigger } from '@/components/common/dynamic-tooltip-stable';
import { IconButton } from '@/components/ui/icon-button';
import { useSidebarHeader } from '@/hooks/pages/_app/side-bar/sidebar-header';
import type { SidebarHook } from '@/hooks/pages/_app/sidebar';
import { cn } from '@/utils/common/cn';

interface SideBarHeaderProps {
  sidebar: SidebarHook;
}

export function SideBarHeader(props: SideBarHeaderProps) {
  const sidebarHeader = useSidebarHeader(props);
  const ExpandIcon = sidebarHeader.ExpandIcon;
  const CollapseIcon = sidebarHeader.CollapseIcon;

  const headerTrigger = (
    <div
      className="group/header flex justify-between items-center py-1 overflow-hidden cursor-pointer w-full"
      onClick={sidebarHeader.sidebar.toggleOpen}
    >
      <div className="p-0.5 flex flex-1 items-center justify-start gap-x-3">
        <div
          className={cn(
            'relative flex size-10 rounded-2xl bg-secondary text-secondary-foreground justify-center items-center',
            sidebarHeader.isCollapsedVisual &&
              'group-hover/header:bg-secondary-hover group-active/header:bg-secondary-active'
          )}
        >
          <span
            className={cn(
              'absolute inset-0 flex items-center justify-center transition-opacity duration-300 ease-out',
              sidebarHeader.showExpandIcon
                ? 'opacity-100'
                : 'pointer-events-none opacity-0'
            )}
          >
            <span className="inline-flex">
              <ExpandIcon weight="regular" className="size-4" />
            </span>
          </span>
          <NaabLogo
            size={30}
            containerClassName={cn(
              'transition-opacity duration-300',
              sidebarHeader.showLogo ? 'opacity-100' : 'opacity-0'
            )}
          />
        </div>
        <NaabTypographyLogo size={63} />
      </div>
      <IconButton
        variant="ghost"
        size="equal"
        className="p-0.5 text-text-secondary pointer-events-none"
        icon={CollapseIcon}
        iconProps={{
          className: 'size-4.5',
          weight: 'regular'
        }}
        tooltip={false}
      />
    </div>
  );

  return (
    <DynamicTooltipTrigger
      className="w-full"
      disabled={sidebarHeader.tooltipDisabled}
      label={sidebarHeader.sidebarActionLabel}
      render={headerTrigger}
    />
  );
}

import {
  CaretDoubleLeftIcon,
  CaretDoubleRightIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { NaabLogo } from '@/assets/common/naab-logo';
import { NaabTypographyLogo } from '@/assets/common/naab-typography-logo';
import { IconButton } from '@/components/ui/icon-button';
import { Tooltip, TooltipPopup, TooltipTrigger } from '@/components/ui/tooltip';
import { useDirection } from '@/hooks/common/direction';
import type { SidebarHook } from '@/hooks/pages/_app/sidebar';
import { cn } from '@/utils/common/cn';

interface SideBarHeaderProps {
  sidebar: SidebarHook;
}

export function SideBarHeader(props: SideBarHeaderProps) {
  const { t } = useTranslation();
  const isExpanded = props.sidebar.isOpen || props.sidebar.isTablet;
  const direction = useDirection();
  const isRtl = direction === 'rtl';
  const tooltipSide = isRtl ? 'left' : 'right';

  const ExpandIcon = isRtl ? CaretDoubleLeftIcon : CaretDoubleRightIcon;
  const CollapseIcon = isRtl ? CaretDoubleRightIcon : CaretDoubleLeftIcon;

  const headerTrigger = (
    <div
      className="group/header flex justify-between items-center p-1 overflow-hidden cursor-pointer w-full"
      onClick={props.sidebar.toggleOpen}
    >
      <div className="p-0.5 flex flex-1 items-center justify-start gap-x-3">
        <div className="relative flex size-10 rounded-2xl bg-secondary text-secondary-foreground justify-center items-center">
          <ExpandIcon
            weight="bold"
            className={cn(
              'absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 transition-opacity duration-300',
              props.sidebar.isOpen || props.sidebar.isTablet
                ? 'opacity-0'
                : 'opacity-100'
            )}
          />
          <NaabLogo
            size={30}
            containerClassName={cn(
              'transition-opacity duration-300',
              props.sidebar.isOpen || props.sidebar.isTablet
                ? 'opacity-100'
                : 'opacity-0'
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
          className: cn(
            'size-4.5 transition-transform duration-300',
            isExpanded &&
              'group-hover/header:rtl:translate-x-0.5 group-hover/header:ltr:-translate-x-0.5'
          ),
          weight: 'regular'
        }}
        tooltip={false}
      />
    </div>
  );

  return (
    <Tooltip disabled={props.sidebar.isOpen}>
      <TooltipTrigger className="w-full" render={headerTrigger} />
      <TooltipPopup
        side={tooltipSide}
        sideOffset={8}
        className="max-w-xs whitespace-normal"
      >
        {t('sidebar.expandSidebar')}
      </TooltipPopup>
    </Tooltip>
  );
}

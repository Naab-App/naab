import {
  CaretDoubleLeftIcon,
  CaretDoubleRightIcon,
  ToothIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import type { SidebarHook } from '@/hooks/pages/_app';
import { cn } from '@/utils/common';

interface SideBarHeaderProps {
  sidebar: SidebarHook;
}

export function SideBarHeader(props: SideBarHeaderProps) {
  const { t } = useTranslation();

  return (
    <div className="flex justify-between items-center p-1 overflow-hidden">
      <div className="p-0.5 flex flex-1 items-center justify-start gap-x-2">
        <div
          className={cn(
            'relative flex size-8 rounded-2xl bg-secondary text-secondary-foreground justify-center items-center',
            !props.sidebar.isOpen &&
              'cursor-pointer hover:bg-secondary-hover active:bg-secondary-active'
          )}
          onClick={!props.sidebar.isOpen ? props.sidebar.toggleOpen : undefined}
        >
          <CaretDoubleLeftIcon
            weight="bold"
            className={cn(
              'absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 transition-all duration-300',
              props.sidebar.isOpen ? 'opacity-0' : 'opacity-100'
            )}
          />
          <ToothIcon
            className={cn(
              'size-5.5 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 transition-all duration-300',
              props.sidebar.isOpen ? 'opacity-100' : 'opacity-0'
            )}
            weight="fill"
          />
        </div>
        <p
          className={cn(
            'font-medium whitespace-nowrap transition-opacity duration-300',
            props.sidebar.isOpen ? 'opacity-100' : 'opacity-0'
          )}
        >
          {t('sidebar.brandName')}
        </p>
      </div>
      <Button
        variant="ghost"
        size="equal"
        className="p-0.5 text-text-secondary"
        prefixIcon={CaretDoubleRightIcon}
        prefixIconProps={{ className: 'size-4.5', weight: 'regular' }}
        onClick={props.sidebar.toggleOpen}
      />
    </div>
  );
}

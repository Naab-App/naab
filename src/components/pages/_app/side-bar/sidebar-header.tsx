import {
  CaretDoubleLeftIcon,
  CaretDoubleRightIcon,
  ToothIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import type { SidebarHook } from '@/hooks/pages/_app';
import { cn } from '@/utils/common';
import { NaabLogo } from '@/assets/common/naab-logo';
import { NaabTypographyLogo } from '@/assets/common/naab-typography-logo';

interface SideBarHeaderProps {
  sidebar: SidebarHook;
}

export function SideBarHeader(props: SideBarHeaderProps) {
  const { t } = useTranslation();

  return (
    <div
      className="flex justify-between items-center p-1 overflow-hidden cursor-pointer w-full"
      onClick={props.sidebar.toggleOpen}
    >
      <div className="p-0.5 flex flex-1 items-center justify-start gap-x-3">
        <div className="relative flex size-10 rounded-2xl bg-secondary text-secondary-foreground justify-center items-center">
          <CaretDoubleLeftIcon
            weight="bold"
            className={cn(
              'absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 transition-all duration-300',
              props.sidebar.isOpen ? 'opacity-0' : 'opacity-100'
            )}
          />
          <NaabLogo size={30}  containerClassName={cn(
          'transition-all duration-300',
          props.sidebar.isOpen ? 'opacity-100' : 'opacity-0'
        )} />
        </div>
        <NaabTypographyLogo size={63} />
      </div>
      <Button
        variant="ghost"
        size="equal"
        className="p-0.5 text-text-secondary pointer-events-none"
        prefixIcon={CaretDoubleRightIcon}
        prefixIconProps={{ className: 'size-4.5', weight: 'regular' }}
      />
    </div>
  );
}

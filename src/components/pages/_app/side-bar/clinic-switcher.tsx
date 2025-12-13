import { BuildingOfficeIcon, GearIcon } from '@phosphor-icons/react';

import { Button } from '@/components/ui/button';
import useAuth from '@/hooks/_auth';
import type { SidebarHook } from '@/hooks/pages/_app';
import { cn } from '@/utils/common';

interface ClinicSwitcherProps {
  sidebar: SidebarHook;
}

export function ClinicSwitcher(props: ClinicSwitcherProps) {
  const auth = useAuth();

  return (
    <div
      className={cn(
        'flex gap-x-3 justify-end items-center border-t bg-background-base py-3 transition-all duration-300 mt-auto',
        props.sidebar.isOpen ? 'px-3' : 'px-4'
      )}
    >
      <div className="flex gap-x-3 items-center flex-1">
        <div className="bg-background-elevated p-2 rounded-full">
          <BuildingOfficeIcon
            className="size-6 text-text-secondary"
            weight="regular"
          />
        </div>
        <div
          className={cn(
            'flex flex-col gap-x-1 whitespace-nowrap transition-opacity duration-300',
            props.sidebar.isOpen ? 'opacity-100' : 'opacity-0'
          )}
        >
          <p className="text-sm">عيادة الدكتور محمد</p>
          <p className="text-xs text-text-tertiary">د. محمد أحمد</p>
        </div>
      </div>
      <Button
        variant="ghost"
        size="equal"
        className="text-text-secondary"
        onClick={auth.toggleTheme}
        prefixIcon={GearIcon}
        prefixIconProps={{ className: 'size-5', weight: 'regular' }}
      />
    </div>
  );
}

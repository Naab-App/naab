import { ClockIcon, XIcon } from '@phosphor-icons/react';

import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip';
import type { SidebarHook } from '@/hooks/pages/_app';
import { cn } from '@/utils/common';

interface NextAppointmentProps {
  sidebar: SidebarHook;
}

export function NextAppointment(props: NextAppointmentProps) {
  const card = (
    <div
      className={cn(
        'flex items-center mt-auto rounded-xl bg-secondary p-3 overflow-hidden group/appointment transition-colors duration-300',
        !props.sidebar.isOpen &&
          'cursor-pointer hover:bg-secondary-hover active:bg-secondary-active'
      )}
    >
      <div className="flex flex-1/4 items-center gap-x-1">
        <div className="relative size-5 text-secondary-foreground shrink-0">
          <ClockIcon
            className={cn(
              'size-5 absolute top-0 left-0 transition-opacity duration-150',
              props.sidebar.isOpen
                ? 'opacity-100'
                : 'opacity-100 group-hover/appointment:opacity-0'
            )}
            weight="regular"
          />
          <XIcon
            className={cn(
              'size-5 absolute top-0 left-0 transition-opacity duration-150',
              props.sidebar.isOpen
                ? 'opacity-0'
                : 'opacity-0 group-hover/appointment:opacity-100'
            )}
            weight="regular"
          />
        </div>
        <p
          className={cn(
            'text-sm flex whitespace-nowrap transition-opacity duration-300',
            props.sidebar.isOpen ? 'opacity-100' : 'opacity-0'
          )}
        >
          <span className="font-medium block mt-px">30:00&nbsp;</span>
          متبقي للموعد القادم
        </p>
      </div>
      <Button
        size="equal"
        variant="ghost"
        className="p-1"
        prefixIcon={
          <XIcon
            className="size-3 text-secondary-foreground"
            weight="regular"
          />
        }
      />
    </div>
  );
  if (!props.sidebar.isOpen) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>{card}</TooltipTrigger>
        <TooltipContent side="left">30:00 متبقي للموعد القادم</TooltipContent>
      </Tooltip>
    );
  }
  return card;
}

import type { CalendarEvent } from '@/@types/common/big-calendar';
import { ToothIcon } from '@phosphor-icons/react';
import { format } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';

import { useCalendarContext } from '../calendar-context';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/utils/common';

interface MonthEventBadgeProps {
  event: CalendarEvent;
  className?: string;
}

export function MonthEventBadge(props: MonthEventBadgeProps) {
  const { i18n } = useTranslation();
  const calendar = useCalendarContext();

  const locale = i18n.language === 'ar' ? ar : enUS;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      calendar.onEventPress?.(props.event);
    }
  };

  const handleClick = () => {
    calendar.onEventPress?.(props.event);
  };

  return (
    <div
      role="button"
      tabIndex={0}
      className={cn(
        'mx-1 flex py-1.5 select-none rounded-md px-1.5 text-xs cursor-pointer',
        'text-primary bg-primary/10 border border-primary/15',
        'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring',
        props.className
      )}
      onKeyDown={handleKeyDown}
      onClick={handleClick}
    >
      <div className="flex flex-col gap-0.5 w-full">
        <div className="flex gap-x-1 w-full justify-between">
          <p className="flex-1 truncate font-semibold">{props.event.title}</p>
          <div className="size-4.5 rounded-lg bg-primary/80 flex justify-center items-center">
            <ToothIcon weight="fill" color="white" />
          </div>
        </div>
        <span className="text-text-secondary">
          {format(new Date(props.event.startDate), 'h:mm a', { locale })} -{' '}
          {format(new Date(props.event.endDate), 'h:mm a', { locale })}
        </span>
        <div className="mt-2">
          <Badge variant="outline">خلع سن</Badge>
        </div>
      </div>
    </div>
  );
}

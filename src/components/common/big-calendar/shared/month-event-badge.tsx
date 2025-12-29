import type { CSSProperties } from 'react';

import type { CalendarEvent } from '@/@types/common/big-calendar';
import { ToothIcon } from '@phosphor-icons/react';
import { format, parseISO } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';

import { useCalendarContext } from '../calendar-context';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/utils/common';

interface MonthEventBadgeProps {
  event: CalendarEvent;
  className?: string;
  style?: CSSProperties;
}

export function MonthEventBadge(props: MonthEventBadgeProps) {
  const { i18n } = useTranslation();
  const calendar = useCalendarContext();

  const locale = i18n.language === 'ar' ? ar : enUS;
  const start = parseISO(props.event.startDate);
  const end = parseISO(props.event.endDate);
  const isSelected = calendar.isEventSelected(props.event.id);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      calendar.onEventPress?.(props.event);
    }
  };

  const handleClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.ctrlKey) {
      event.preventDefault();
      calendar.toggleEventSelection(props.event);
      return;
    }
    calendar.clearSelectedEvents();
    calendar.onEventPress?.(props.event);
  };

  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={isSelected}
      className={cn(
        'relative mx-1 flex h-full py-1.5 select-none rounded-md px-1.5 text-xs cursor-pointer',
        'text-primary border border-primary/15',
        isSelected ? 'bg-primary-light-active' : 'bg-primary-light',
        'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring',
        props.className
      )}
      style={props.style}
      onKeyDown={handleKeyDown}
      onClick={handleClick}
    >
      <div className="flex flex-col gap-0.5 w-full overflow-hidden">
        <div className="flex gap-x-1 w-full justify-between">
          <p className="flex-1 truncate font-semibold">{props.event.title}</p>
          <div className="size-4.5 rounded-lg bg-primary/80 flex justify-center items-center">
            <ToothIcon weight="fill" color="white" />
          </div>
        </div>
        <span className="text-text-secondary">
          {format(start, 'h:mm a', { locale })} -{' '}
          {format(end, 'h:mm a', { locale })}
        </span>
        <div className="mt-2">
          <Badge variant="outline">خلع سن</Badge>
        </div>
      </div>
      <span className="pointer-events-none absolute inset-x-2 bottom-0 rounded-b border-b-2 border-dashed border-primary/50 opacity-0 group-hover:opacity-100" />
    </div>
  );
}

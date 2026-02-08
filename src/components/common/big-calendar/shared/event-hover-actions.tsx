import type { CalendarEvent } from '@/@types/common/big-calendar';
import { CheckCircleIcon, EyeIcon, UserIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { useCalendarContext } from '../calendar-context';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { cn } from '@/utils/common';

interface EventHoverActionsProps {
  event: CalendarEvent;
}

interface ActionButtonProps {
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
  variant?: 'default' | 'confirm';
}

function ActionButton(props: ActionButtonProps) {
  const handlePointerDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
  };

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    props.onClick();
  };

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            type="button"
            aria-label={props.label}
            className={cn(
              'flex size-7 items-center justify-center rounded-md transition-colors',
              'hover:bg-foreground/10 active:bg-foreground/15',
              'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring',
              props.variant === 'confirm' && 'text-green-600 dark:text-green-400'
            )}
            onPointerDown={handlePointerDown}
            onClick={handleClick}
          />
        }
      >
        {props.icon}
      </TooltipTrigger>
      <TooltipContent side="top">{props.label}</TooltipContent>
    </Tooltip>
  );
}

export function EventHoverActions(props: EventHoverActionsProps) {
  const { t } = useTranslation();
  const calendar = useCalendarContext();

  const isDragging = calendar.activeEventId !== null;
  const hasActions =
    calendar.onEventPress ||
    calendar.onEventConfirm ||
    calendar.onViewPatientPress;

  if (isDragging || !hasActions) {
    return null;
  }

  const isReadOnly = props.event.isReadOnly ?? false;
  const hasPatient = Boolean(props.event.patientId);

  const handleViewDetails = () => {
    calendar.onEventPress?.(props.event);
  };

  const handleConfirm = () => {
    calendar.onEventConfirm?.(props.event);
  };

  const handleViewPatient = () => {
    calendar.onViewPatientPress?.(props.event);
  };

  return (
    <TooltipProvider>
      <div
        className={cn(
          'absolute -top-1 end-0 z-30 flex items-center gap-0.5 rounded-lg',
          'border bg-background/95 px-0.5 py-0.5 shadow-md backdrop-blur-sm',
          'opacity-0 transition-opacity duration-150',
          'group-hover/badge:opacity-100',
          'pointer-events-none group-hover/badge:pointer-events-auto'
        )}
      >
        {calendar.onEventPress && (
          <ActionButton
            label={t('bigCalendar.eventActions.viewDetails')}
            icon={<EyeIcon className="size-3.5" weight="bold" />}
            onClick={handleViewDetails}
          />
        )}
        {calendar.onEventConfirm && !isReadOnly && (
          <ActionButton
            label={t('bigCalendar.eventActions.confirm')}
            icon={<CheckCircleIcon className="size-3.5" weight="bold" />}
            onClick={handleConfirm}
            variant="confirm"
          />
        )}
        {calendar.onViewPatientPress && hasPatient && (
          <ActionButton
            label={t('bigCalendar.eventActions.viewPatient')}
            icon={<UserIcon className="size-3.5" weight="bold" />}
            onClick={handleViewPatient}
          />
        )}
      </div>
    </TooltipProvider>
  );
}

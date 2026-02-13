import { useCallback, useState } from 'react';

import {
  CaretRightIcon,
  ClockIcon,
  ReceiptIcon,
  ToothIcon,
  TrashIcon,
  UserIcon
} from '@phosphor-icons/react';
import { differenceInHours, format } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';

import {
  CountDown,
  type CountDownSegment,
  TruncateText
} from '@/components/common';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger
} from '@/components/ui/context-menu';
import type { TodayVisit } from '@/hooks/pages/_app/dashboard';
import { cn } from '@/utils/common';

const LATE_TOGGLEABLE_STATUSES = [
  'draft',
  'scheduled',
  'confirmed',
  'in_progress',
  'completed',
  'late'
];

interface VisitProps {
  visit: TodayVisit;
  onClick: (visit: TodayVisit) => void;
  onShowDetails?: (visit: TodayVisit) => void;
  onViewPatient?: (visit: TodayVisit) => void;
  onMarkComplete?: (visit: TodayVisit) => void;
  onMarkLate?: (visit: TodayVisit) => void;
  onPayInvoice?: (visit: TodayVisit) => void;
  onDelete?: (visit: TodayVisit) => void;
}

export function Visit(props: VisitProps) {
  const { i18n, t } = useTranslation();
  const locale = i18n.language === 'ar' ? ar : enUS;
  const visit = props.visit;
  const [isContextMenuOpen, setIsContextMenuOpen] = useState(false);

  const [hasHoursSegment, setHasHoursSegment] = useState(
    () => differenceInHours(visit.startTime, new Date()) > 0
  );

  const handleDisplaySegmentsChange = useCallback(
    (segments: CountDownSegment[]) => {
      const nextHasHours = segments.some(
        (segment) => segment.label === 'Hours'
      );
      setHasHoursSegment((prev) =>
        prev === nextHasHours ? prev : nextHasHours
      );
    },
    []
  );

  const handleClick = () => {
    props.onClick(visit);
  };

  const formattedTime = format(visit.startTime, 'h:mm a', { locale });
  const now = new Date();
  const isPast = visit.startTime < now;
  const isCurrent = visit.startTime <= now && visit.endTime > now;
  const timeLabel = isCurrent
    ? t('dashboard.todayVisits.happeningNow', 'happening now')
    : formattedTime;
  const dentistLabel =
    visit.dentistName ||
    t('dashboard.todayVisits.unknownDentist', 'Unknown dentist');
  const patientLabel =
    visit.patientName || t('bigCalendar.unknownPatient', 'Unknown Patient');
  const canShowDetails = Boolean(props.onShowDetails && visit.id);
  const canViewPatient = Boolean(props.onViewPatient && visit.patientId);
  const canToggleLate =
    Boolean(props.onMarkLate || props.onMarkComplete) &&
    Boolean(visit.id) &&
    LATE_TOGGLEABLE_STATUSES.includes(visit.status) &&
    !visit.isReadOnly;
  const isLate = visit.status === 'late';
  const canPayInvoice =
    Boolean(props.onPayInvoice) &&
    Boolean(visit.invoiceId) &&
    visit.invoiceStatus !== 'paid' &&
    visit.invoiceStatus !== 'cancelled';
  const canDelete = Boolean(props.onDelete) && !visit.isReadOnly;
  const hasAnyAction =
    canShowDetails ||
    canViewPatient ||
    canToggleLate ||
    canPayInvoice ||
    canDelete;

  const handleToggleLate = () => {
    if (props.onMarkLate) {
      props.onMarkLate(visit);
      return;
    }
    props.onMarkComplete?.(visit);
  };
  const keepHoverState = isContextMenuOpen;

  const visitCard = (
    <Card
      className="group px-4 py-2.5 cursor-pointer bg-background-base hover:bg-background-surface transition-colors"
      onClick={handleClick}
    >
      <CardContent className="flex gap-x-3 items-center p-0">
        <div
          className={cn(
            'relative flex justify-center items-center h-11 w-[73px] transition-all duration-250 rounded-3xl px-4 overflow-hidden',
            isPast && !isCurrent && 'bg-muted',
            isCurrent && 'bg-secondary',
            !isPast && !isCurrent && 'bg-secondary group-hover:bg-error-bg',
            !isPast && !isCurrent && keepHoverState && 'bg-error-bg',
            hasHoursSegment && !isPast && !isCurrent && 'group-hover:w-[90px]',
            hasHoursSegment &&
              !isPast &&
              !isCurrent &&
              keepHoverState &&
              'w-[90px]'
          )}
        >
          <p
            className={cn(
              'absolute transition-all duration-250 font-medium text-base',
              isPast && !isCurrent && 'text-muted-foreground translate-y-0',
              isCurrent && 'text-secondary-foreground translate-y-0',
              !isPast &&
                !isCurrent &&
                !keepHoverState &&
                'translate-y-0 group-hover:-translate-y-8 text-secondary-foreground',
              !isPast &&
                !isCurrent &&
                keepHoverState &&
                '-translate-y-8 text-secondary-foreground'
            )}
          >
            {timeLabel}
          </p>
          {!isPast && !isCurrent && (
            <CountDown
              targetDate={visit.startTime}
              className={cn(
                'absolute transition-all duration-250 text-error text-sm',
                keepHoverState
                  ? 'translate-y-0'
                  : 'translate-y-8.5 group-hover:translate-y-0'
              )}
              onDisplaySegmentsChange={handleDisplaySegmentsChange}
            />
          )}
        </div>
        <div className="flex flex-col ms-1 min-w-0 flex-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <TruncateText
              as="p"
              className="text-text-primary text-base max-w-full"
            >
              {patientLabel}
            </TruncateText>
            {isLate && (
              <Badge variant="error" className="px-1.5 py-0 text-[10px]">
                {t('bigCalendar.late')}
              </Badge>
            )}
          </div>
          <p className="flex gap-x-1 items-center text-text-tertiary text-sm min-w-0">
            <UserIcon className="size-4 shrink-0" />
            <TruncateText className="max-w-full">{dentistLabel}</TruncateText>
          </p>
        </div>
        <div className="ms-auto shrink-0">
          <CaretRightIcon className="size-5 text-text-tertiary rtl:rotate-180" />
        </div>
      </CardContent>
    </Card>
  );

  if (!hasAnyAction) {
    return visitCard;
  }

  return (
    <ContextMenu onOpenChange={setIsContextMenuOpen}>
      <ContextMenuTrigger asChild>{visitCard}</ContextMenuTrigger>
      <ContextMenuContent>
        {canShowDetails && (
          <ContextMenuItem
            icon={<ToothIcon weight="bold" />}
            onSelect={() => props.onShowDetails?.(visit)}
          >
            {t('bigCalendar.eventActions.showDetails')}
          </ContextMenuItem>
        )}
        {canViewPatient && (
          <ContextMenuItem
            icon={<UserIcon weight="bold" />}
            onSelect={() => props.onViewPatient?.(visit)}
          >
            {t('bigCalendar.eventActions.viewPatient')}
          </ContextMenuItem>
        )}
        {canToggleLate && (
          <ContextMenuItem
            icon={<ClockIcon weight="bold" />}
            onSelect={handleToggleLate}
          >
            {t(
              isLate
                ? 'bigCalendar.eventActions.markOnTime'
                : 'bigCalendar.eventActions.markLate'
            )}
          </ContextMenuItem>
        )}
        {canPayInvoice && (
          <ContextMenuItem
            icon={<ReceiptIcon weight="bold" />}
            onSelect={() => props.onPayInvoice?.(visit)}
          >
            {t('bigCalendar.eventActions.payInvoice')}
          </ContextMenuItem>
        )}
        {canDelete && (
          <>
            <ContextMenuSeparator />
            <ContextMenuItem
              icon={<TrashIcon weight="bold" />}
              destructive
              onSelect={() => props.onDelete?.(visit)}
            >
              {t('bigCalendar.eventActions.deleteAppointment')}
            </ContextMenuItem>
          </>
        )}
      </ContextMenuContent>
    </ContextMenu>
  );
}

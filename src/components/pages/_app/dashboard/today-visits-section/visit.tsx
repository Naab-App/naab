import { useCallback, useState } from 'react';

import { CaretRightIcon, UserIcon } from '@phosphor-icons/react';
import { differenceInHours, format } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';

import {
  CountDown,
  type CountDownSegment,
  TruncateText
} from '@/components/common';
import { Card, CardContent } from '@/components/ui/card';
import type { TodayVisit } from '@/hooks/pages/_app/dashboard';
import { cn } from '@/utils/common';

interface VisitProps {
  visit: TodayVisit;
  onClick: (visit: TodayVisit) => void;
}

export function Visit(props: VisitProps) {
  const { i18n, t } = useTranslation();
  const locale = i18n.language === 'ar' ? ar : enUS;
  const visit = props.visit;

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

  return (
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
            hasHoursSegment && !isPast && !isCurrent && 'group-hover:w-[90px]'
          )}
        >
          <p
            className={cn(
              'absolute transition-all duration-250 font-medium text-base',
              isPast && !isCurrent && 'text-muted-foreground translate-y-0',
              isCurrent && 'text-secondary-foreground translate-y-0',
              !isPast &&
                !isCurrent &&
                'translate-y-0 group-hover:-translate-y-8 text-secondary-foreground'
            )}
          >
            {timeLabel}
          </p>
          {!isPast && !isCurrent && (
            <CountDown
              targetDate={visit.startTime}
              className="absolute transition-all duration-250 translate-y-8.5 group-hover:translate-y-0 text-error text-sm"
              onDisplaySegmentsChange={handleDisplaySegmentsChange}
            />
          )}
        </div>
        <div className="flex flex-col ms-1 min-w-0 flex-1">
          <TruncateText
            as="p"
            className="text-text-primary text-base max-w-full"
          >
            {patientLabel}
          </TruncateText>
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
}

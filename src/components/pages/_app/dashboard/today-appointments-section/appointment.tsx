import { useCallback, useState } from 'react';

import { CaretLeftIcon, FlowerTulipIcon } from '@phosphor-icons/react';
import { differenceInHours } from 'date-fns';
import { useTranslation } from 'react-i18next';

import { CountDown, type CountDownSegment } from '@/components/common';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/utils/common';

const COUNTDOWN_TARGET = new Date('2025-12-10T19:00:00Z');

export function Appointment() {
  const { t } = useTranslation();
  const [hasHoursSegment, setHasHoursSegment] = useState(
    () => differenceInHours(COUNTDOWN_TARGET, new Date()) > 0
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

  return (
    <Card className="group px-4 cursor-pointer bg-background-base">
      <CardContent className="flex gap-x-3 items-center">
        <div
          className={cn(
            'relative flex justify-center items-center h-11 w-[73px] transition-all duration-250 bg-secondary group-hover:bg-error-bg rounded-3xl px-4 overflow-hidden',
            hasHoursSegment && 'group-hover:w-[90px]'
          )}
        >
          <p className="absolute transition-all duration-250 translate-y-0 group-hover:-translate-y-7 text-secondary-foreground font-medium">
            13:35
          </p>
          <CountDown
            targetDate={COUNTDOWN_TARGET}
            className="absolute transition-all duration-250 translate-y-8.5 group-hover:translate-y-0 text-error"
            onDisplaySegmentsChange={handleDisplaySegmentsChange}
          />
        </div>
        <div className="flex flex-col ms-1">
          <p className="text-text-primary text-base">
            {t('dashboard.todayAppointments.sample.name')}
          </p>
          <p className="flex gap-x-0.5 items-center text-text-tertiary text-sm">
            <span>
              <FlowerTulipIcon />
            </span>
            {t('dashboard.todayAppointments.sample.session')}
          </p>
        </div>
        <div className="ms-auto">
          <CaretLeftIcon className="size-5 text-text-tertiary" />
        </div>
      </CardContent>
    </Card>
  );
}

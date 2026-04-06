import { CaretRightIcon, UserIcon } from '@phosphor-icons/react';
import { ar, enUS } from 'date-fns/locale';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { VisitContextActions } from '@/components/pages/_app/dashboard/today-visits-section/visit-context-actions';
import { VisitTimeIndicator } from '@/components/pages/_app/dashboard/today-visits-section/visit-time-indicator';
import {
  getVisitActionState,
  getVisitDisplayLabels,
  getVisitTimingState
} from '@/components/pages/_app/dashboard/today-visits-section/visit.helpers';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuTrigger
} from '@/components/ui/context-menu';
import { useMouseImmediatePress } from '@/hooks/common/use-mouse-immediate-press';
import type {
  TodayVisit,
  TodayVisitsSectionHook
} from '@/hooks/pages/_app/dashboard/today-visits-section';
import { useVisit } from '@/hooks/pages/_app/dashboard/visit';
import { cn } from '@/utils/common/cn';

interface VisitProps {
  visit: TodayVisit;
  todayVisits: TodayVisitsSectionHook;
}

export function Visit(props: VisitProps) {
  const { i18n, t } = useTranslation();
  const { visit, todayVisits } = props;
  const locale = i18n.language === 'ar' ? ar : enUS;
  const {
    setIsContextMenuOpen,
    hasHoursSegment,
    handleDisplaySegmentsChange,
    keepHoverState
  } = useVisit({ visit, todayVisits });
  const timing = getVisitTimingState({
    visit,
    now: new Date(),
    locale,
    happeningNowLabel: t('dashboard.todayVisits.happeningNow')
  });
  const labels = getVisitDisplayLabels({
    visit,
    unknownPatientLabel: t('bigCalendar.unknownPatient'),
    unknownDentistLabel: t('dashboard.todayVisits.unknownDentist')
  });
  const actions = getVisitActionState({ visit, todayVisits });
  const isLate = (visit.raw.lateByMinutes ?? 0) > 0;
  const { bindPress } = useMouseImmediatePress();
  const visitPress = useMemo(
    () => bindPress(() => todayVisits.handleVisitClick(visit)),
    [bindPress, todayVisits, visit]
  );

  if (!actions.hasAnyAction) {
    return (
      <Card
        padding="compact"
        className="group cursor-pointer bg-background-base hover:bg-background-surface transition-colors"
        onPointerEnter={() => todayVisits.handleVisitHover(visit)}
        onPointerDown={visitPress.onPointerDown}
        onPointerUp={visitPress.onPointerUp}
        onPointerCancel={visitPress.onPointerCancel}
        onClick={visitPress.onClick}
      >
        <CardContent className="flex gap-x-3 items-center p-0">
          <VisitTimeIndicator
            startTime={visit.startTime}
            timeLabel={timing.timeLabel}
            keepHoverState={keepHoverState}
            hasHoursSegment={hasHoursSegment}
            timing={timing}
            onDisplaySegmentsChange={handleDisplaySegmentsChange}
          />
          <div className="flex flex-col ms-1 min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <TruncateText
                as="p"
                className="text-text-primary text-base"
              >
                {labels.patientLabel}
              </TruncateText>
              {isLate && (
                <Badge variant="error" size="sm">
                  {t('bigCalendar.late')}
                </Badge>
              )}
            </div>
            <p className="flex gap-x-1 items-center text-text-tertiary text-sm min-w-0">
              <UserIcon className="size-4 shrink-0" />
              <TruncateText>
                {labels.dentistLabel}
              </TruncateText>
            </p>
          </div>
          <div className="ms-auto shrink-0">
            <CaretRightIcon className="size-5 text-text-tertiary rtl:rotate-180" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <ContextMenu onOpenChange={setIsContextMenuOpen}>
      <ContextMenuTrigger asChild>
        <Card
          padding="compact"
          className={cn(
            'group cursor-pointer transition-colors',
            keepHoverState
              ? 'bg-background-surface'
              : 'bg-background-base hover:bg-background-surface'
          )}
          onPointerEnter={() => todayVisits.handleVisitHover(visit)}
          onPointerDown={visitPress.onPointerDown}
          onPointerUp={visitPress.onPointerUp}
          onPointerCancel={visitPress.onPointerCancel}
          onClick={visitPress.onClick}
        >
          <CardContent className="flex gap-x-3 items-center p-0">
            <VisitTimeIndicator
              startTime={visit.startTime}
              timeLabel={timing.timeLabel}
              keepHoverState={keepHoverState}
              hasHoursSegment={hasHoursSegment}
              timing={timing}
              onDisplaySegmentsChange={handleDisplaySegmentsChange}
            />
            <div className="flex flex-col ms-1 min-w-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <TruncateText
                  as="p"
                  className="text-text-primary text-base"
                >
                  {labels.patientLabel}
                </TruncateText>
                {isLate && (
                  <Badge variant="error" size="sm">
                    {t('bigCalendar.late')}
                  </Badge>
                )}
              </div>
              <p className="flex gap-x-1 items-center text-text-tertiary text-sm min-w-0">
                <UserIcon className="size-4 shrink-0" />
                <TruncateText>
                  {labels.dentistLabel}
                </TruncateText>
              </p>
            </div>
            <div className="ms-auto shrink-0">
              <CaretRightIcon className="size-5 text-text-tertiary rtl:rotate-180" />
            </div>
          </CardContent>
        </Card>
      </ContextMenuTrigger>
      <ContextMenuContent>
        <VisitContextActions
          visit={visit}
          todayVisits={todayVisits}
          actions={actions}
        />
      </ContextMenuContent>
    </ContextMenu>
  );
}

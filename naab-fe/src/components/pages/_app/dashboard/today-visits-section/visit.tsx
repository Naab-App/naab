import { CaretRightIcon, UserIcon } from '@phosphor-icons/react';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { VisitContextActions } from '@/components/pages/_app/dashboard/today-visits-section/visit-context-actions';
import { VisitTimeIndicator } from '@/components/pages/_app/dashboard/today-visits-section/visit-time-indicator';
import {
  getVisitActionState,
  getVisitTimingState
} from '@/components/pages/_app/dashboard/today-visits-section/visit.helpers';
import { Card, CardContent } from '@/components/ui/card';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuTrigger
} from '@/components/ui/context-menu';
import { useMouseImmediatePress } from '@/hooks/common/mouse-immediate-press';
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
  const locale = i18n.language === 'ar' ? ar : enUS;
  const visitState = useVisit({
    visit: props.visit,
    todayVisits: props.todayVisits
  });
  const timing = getVisitTimingState({
    visit: props.visit,
    now: new Date(),
    locale,
    happeningNowLabel: t('dashboard.todayVisits.happeningNow')
  });
  const patientLabel =
    props.visit.patientName || t('bigCalendar.unknownPatient');
  const dentistLabel =
    props.visit.dentistName || t('dashboard.todayVisits.unknownDentist');
  const actions = getVisitActionState({
    visit: props.visit,
    todayVisits: props.todayVisits
  });
  const { bindPress } = useMouseImmediatePress();
  const visitPress = bindPress(() =>
    props.todayVisits.handleVisitClick(props.visit)
  );
  const visitCard = (
    <Card
      {...visitPress}
      padding="compact"
      className={cn(
        'group cursor-pointer transition-colors',
        actions.hasAnyAction && visitState.keepHoverState
          ? 'bg-background-surface'
          : 'bg-background-base hover:bg-background-surface'
      )}
    >
      <CardContent className="flex gap-x-3 items-center p-0">
        <VisitTimeIndicator
          startTime={props.visit.startTime}
          timeLabel={timing.timeLabel}
          keepHoverState={visitState.keepHoverState}
          timing={timing}
        />
        <div className="flex flex-col ms-1 min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <TruncateText as="p" className="text-text-primary text-base">
              {patientLabel}
            </TruncateText>
          </div>
          <p className="flex gap-x-1 items-center text-text-tertiary text-sm min-w-0">
            <UserIcon className="size-4 shrink-0" />
            <TruncateText>{dentistLabel}</TruncateText>
          </p>
        </div>
        <div className="ms-auto shrink-0">
          <CaretRightIcon className="size-5 text-text-tertiary rtl:rotate-180" />
        </div>
      </CardContent>
    </Card>
  );

  if (!actions.hasAnyAction) {
    return visitCard;
  }

  return (
    <ContextMenu onOpenChange={visitState.setIsContextMenuOpen}>
      <ContextMenuTrigger asChild>{visitCard}</ContextMenuTrigger>
      <ContextMenuContent>
        <VisitContextActions
          visit={props.visit}
          todayVisits={props.todayVisits}
          actions={actions}
        />
      </ContextMenuContent>
    </ContextMenu>
  );
}

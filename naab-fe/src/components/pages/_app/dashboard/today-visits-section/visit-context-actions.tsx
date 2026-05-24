import {
  ReceiptIcon,
  ToothIcon,
  TrashIcon,
  UserCheckIcon,
  UserIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import type { VisitActionState } from '@/@types/pages/_app/dashboard/today-visits-section/visit.helpers';
import {
  ContextMenuItem,
  ContextMenuSeparator
} from '@/components/ui/context-menu';
import type {
  TodayVisit,
  TodayVisitsSectionHook
} from '@/hooks/pages/_app/dashboard/today-visits-section';

interface VisitContextActionsProps {
  visit: TodayVisit;
  todayVisits: TodayVisitsSectionHook;
  actions: VisitActionState;
}

export function VisitContextActions(props: VisitContextActionsProps) {
  const { t } = useTranslation();

  return (
    <>
      {props.actions.canShowDetails && (
        <ContextMenuItem
          icon={<ToothIcon weight="duotone" />}
          onSelect={() => props.todayVisits.handleVisitClick(props.visit)}
        >
          {t('bigCalendar.navigateToVisit.confirm')}
        </ContextMenuItem>
      )}
      {props.actions.canTogglePatientArrival && (
        <ContextMenuItem
          icon={
            props.actions.patientArrived ? (
              <UserCheckIcon weight="duotone" />
            ) : (
              <UserIcon weight="duotone" />
            )
          }
          onSelect={() =>
            props.todayVisits.handlePatientArrivalChange(
              props.visit,
              !props.actions.patientArrived
            )
          }
        >
          {props.actions.patientArrived
            ? t('bigCalendar.eventActions.patientNotArrived')
            : t('bigCalendar.eventActions.patientArrived')}
        </ContextMenuItem>
      )}
      {props.actions.canPayInvoice && (
        <ContextMenuItem
          icon={<ReceiptIcon weight="duotone" />}
          onSelect={() => props.todayVisits.handlePayInvoice(props.visit)}
        >
          {t('bigCalendar.eventActions.payInvoice')}
        </ContextMenuItem>
      )}
      {props.actions.canViewPatient && (
        <ContextMenuItem
          icon={<UserIcon weight="duotone" />}
          onSelect={() => props.todayVisits.handleViewPatient(props.visit)}
        >
          {t('bigCalendar.eventActions.viewPatient')}
        </ContextMenuItem>
      )}
      {props.actions.canDelete && (
        <>
          <ContextMenuSeparator />
          <ContextMenuItem
            icon={<TrashIcon weight="duotone" />}
            destructive
            onSelect={() => props.todayVisits.handleDeleteVisit(props.visit)}
          >
            {t('bigCalendar.eventActions.deleteVisit')}
          </ContextMenuItem>
        </>
      )}
    </>
  );
}

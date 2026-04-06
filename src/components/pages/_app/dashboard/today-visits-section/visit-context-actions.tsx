import * as React from 'react';
import {
  ReceiptIcon,
  ToothIcon,
  TrashIcon,
  UserCheckIcon,
  UserIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import type { VisitActionState } from '@/components/pages/_app/dashboard/today-visits-section/visit.helpers';
import {
  ContextMenuItem,
  ContextMenuSeparator
} from '@/components/ui/context-menu';
import type {
  TodayVisit,
  TodayVisitsSectionHook
} from '@/hooks/pages/_app/dashboard/today-visits-section';

interface VisitContextAction {
  key: string;
  icon: React.ReactNode;
  label: string;
  onSelect: () => void;
  destructive?: boolean;
  separatorBefore?: boolean;
}

interface VisitContextActionsProps {
  visit: TodayVisit;
  todayVisits: TodayVisitsSectionHook;
  actions: VisitActionState;
}

function getVisitContextActions(
  visit: TodayVisit,
  todayVisits: TodayVisitsSectionHook,
  actions: VisitActionState,
  t: (key: string) => string
): VisitContextAction[] {
  const items: VisitContextAction[] = [];

  if (actions.canShowDetails) {
    items.push({
      key: 'show-details',
      icon: <ToothIcon weight="duotone" />,
      label: t('bigCalendar.navigateToVisit.confirm'),
      onSelect: () => todayVisits.handleVisitClick(visit)
    });
  }

  if (actions.canTogglePatientArrival) {
    items.push({
      key: 'patient-arrival',
      icon: actions.patientArrived ? (
        <UserCheckIcon weight="duotone" />
      ) : (
        <UserIcon weight="duotone" />
      ),
      label: actions.patientArrived
        ? t('bigCalendar.eventActions.patientNotArrived')
        : t('bigCalendar.eventActions.patientArrived'),
      onSelect: () =>
        todayVisits.handlePatientArrivalChange(visit, !actions.patientArrived)
    });
  }

  if (actions.canPayInvoice) {
    items.push({
      key: 'pay-invoice',
      icon: <ReceiptIcon weight="duotone" />,
      label: t('bigCalendar.eventActions.payInvoice'),
      onSelect: () => todayVisits.handlePayInvoice(visit)
    });
  }

  if (actions.canViewPatient) {
    items.push({
      key: 'view-patient',
      icon: <UserIcon weight="duotone" />,
      label: t('bigCalendar.eventActions.viewPatient'),
      onSelect: () => todayVisits.handleViewPatient(visit)
    });
  }

  if (actions.canDelete) {
    items.push({
      key: 'delete',
      icon: <TrashIcon weight="duotone" />,
      label: t('bigCalendar.eventActions.deleteVisit'),
      onSelect: () => todayVisits.handleDeleteVisit(visit),
      destructive: true,
      separatorBefore: true
    });
  }

  return items;
}

export function VisitContextActions(props: VisitContextActionsProps) {
  const { t } = useTranslation();
  const { visit, todayVisits, actions } = props;
  const items = getVisitContextActions(visit, todayVisits, actions, t);

  if (items.length === 0) {
    return null;
  }

  return (
    <>
      {items.map((item, index) => (
        <React.Fragment key={item.key}>
          {item.separatorBefore && index > 0 ? <ContextMenuSeparator /> : null}
          <ContextMenuItem
            icon={item.icon}
            destructive={item.destructive}
            onSelect={item.onSelect}
          >
            {item.label}
          </ContextMenuItem>
        </React.Fragment>
      ))}
    </>
  );
}

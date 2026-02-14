import * as React from 'react';

import {
  CalendarIcon,
  ClockIcon,
  HospitalIcon,
  UserIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { hooks as visitHooks } from '@/api/visits/hooks';
import type {
  FollowUpItem,
  VariableDefinition
} from '@/hooks/common/use-variable-textarea';
import { useSendSmsDialog as useSendSmsDialogStore } from '@/stores/dialogs';

function formatVisitDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '';
  try {
    return new Intl.DateTimeFormat(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    }).format(new Date(dateStr));
  } catch {
    return dateStr;
  }
}

export function useSendSmsDialog() {
  const { t } = useTranslation();
  const dialog = useSendSmsDialogStore();
  const [message, setMessage] = React.useState('');
  const appliedDefaultRef = React.useRef<string | null>(null);

  const defaultMessage = dialog.payload?.defaultMessage;

  React.useEffect(() => {
    if (
      dialog.isOpen &&
      defaultMessage &&
      appliedDefaultRef.current !== defaultMessage
    ) {
      setMessage(defaultMessage);
      appliedDefaultRef.current = defaultMessage;
    }

    if (!dialog.isOpen) {
      appliedDefaultRef.current = null;
    }
  }, [dialog.isOpen, defaultMessage]);

  const patientId = dialog.payload?.patientId ?? '';

  const visitsQuery = visitHooks.useGetVisits(
    { patientId },
    { enabled: dialog.isOpen && !!patientId }
  );

  const visitFollowUpItems: FollowUpItem[] = React.useMemo(() => {
    const visits = visitsQuery.data?.data ?? [];
    return visits
      .filter((v) => v.scheduledAt)
      .map((v) => ({
        id: v.id,
        label: v.title
          ? `${v.title} \u2014 ${formatVisitDate(v.scheduledAt)}`
          : formatVisitDate(v.scheduledAt)
      }));
  }, [visitsQuery.data]);

  const variables: VariableDefinition[] = React.useMemo(
    () => [
      {
        id: 'patient_name',
        label: t('variableTextarea.variables.patientName', 'Patient Name'),
        icon: React.createElement(UserIcon, { size: 14, weight: 'duotone' })
      },
      {
        id: 'clinic_name',
        label: t('variableTextarea.variables.clinicName', 'Clinic Name'),
        icon: React.createElement(HospitalIcon, {
          size: 14,
          weight: 'duotone'
        })
      },
      {
        id: 'visit_date',
        label: t('variableTextarea.variables.visitDate', 'Visit Date'),
        icon: React.createElement(CalendarIcon, {
          size: 14,
          weight: 'duotone'
        }),
        hasFollowUp: true,
        followUpItems: visitFollowUpItems
      },
      {
        id: 'current_date',
        label: t('variableTextarea.variables.currentDate', 'Current Date'),
        icon: React.createElement(ClockIcon, { size: 14, weight: 'duotone' })
      },
      {
        id: 'last_visit_date',
        label: t('variableTextarea.variables.lastVisitDate', 'Last Visit Date'),
        icon: React.createElement(CalendarIcon, {
          size: 14,
          weight: 'duotone'
        })
      }
    ],
    [t, visitFollowUpItems]
  );

  const handleClose = React.useCallback(() => {
    dialog.close();
    setMessage('');
  }, [dialog]);

  const handleOpenChange = React.useCallback(
    (open: boolean) => {
      if (!open) {
        dialog.close();
        setMessage('');
      }
    },
    [dialog]
  );

  const handleSend = React.useCallback(() => {
    dialog.close();
    setMessage('');
  }, [dialog]);

  return {
    isOpen: dialog.isOpen,
    payload: dialog.payload,
    message,
    setMessage,
    variables,
    handleClose,
    handleOpenChange,
    handleSend
  };
}

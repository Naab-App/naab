import * as React from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { useQuery } from '@/lib/convex/convex-react-bindings';
import {
  CalendarIcon,
  ClockIcon,
  HospitalIcon,
  UserIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import type {
  FollowUpItem,
  VariableDefinition
} from '@/hooks/common/variable-textarea';
import { useSendSmsDialog as useSendSmsDialogStore } from '@/stores/dialogs/selectors';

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
    if (!dialog.isOpen) {
      appliedDefaultRef.current = null;

      return;
    }

    const messageToApply = defaultMessage ?? '';
    if (appliedDefaultRef.current !== messageToApply) {
      setMessage(messageToApply);
      appliedDefaultRef.current = messageToApply;
    }
  }, [dialog.isOpen, defaultMessage]);

  const patientId = dialog.payload?.patientId ?? '';
  const activeClinic = useQuery(convexApi.clinics.getActive, {});
  const visitsData = useQuery(
    convexApi.visits.listDetailed,
    dialog.isOpen && patientId && activeClinic?.id
      ? { clinicId: activeClinic.id, patientId, limit: 500 }
      : 'skip'
  );

  const visitFollowUpItems: FollowUpItem[] = React.useMemo(() => {
    const visits = visitsData?.data ?? [];

    return visits
      .filter((v) => v.scheduledAt)
      .map((v) => ({
        id: v.id,
        label: v.title
          ? `${v.title} \u2014 ${formatVisitDate(v.scheduledAt)}`
          : formatVisitDate(v.scheduledAt)
      }));
  }, [visitsData]);

  const variables: VariableDefinition[] = React.useMemo(
    () => [
      {
        id: 'patient_name',
        label: t('variableTextarea.variables.patientName'),
        icon: React.createElement(UserIcon, { size: 14, weight: 'duotone' })
      },
      {
        id: 'clinic_name',
        label: t('variableTextarea.variables.clinicName'),
        icon: React.createElement(HospitalIcon, {
          size: 14,
          weight: 'duotone'
        })
      },
      {
        id: 'visit_date',
        label: t('variableTextarea.variables.visitDate'),
        icon: React.createElement(CalendarIcon, {
          size: 14,
          weight: 'duotone'
        }),
        hasFollowUp: true,
        followUpItems: visitFollowUpItems
      },
      {
        id: 'current_date',
        label: t('variableTextarea.variables.currentDate'),
        icon: React.createElement(ClockIcon, { size: 14, weight: 'duotone' })
      },
      {
        id: 'last_visit_date',
        label: t('variableTextarea.variables.lastVisitDate'),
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
  }, [dialog]);

  const handleOpenChange = React.useCallback(
    (open: boolean) => {
      if (!open) {
        dialog.close();
      }
    },
    [dialog]
  );

  const handleSend = React.useCallback(() => {
    dialog.close();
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

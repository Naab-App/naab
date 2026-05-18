import * as React from 'react';
import { resolveLocale } from '@/integrations/i18n/config';
import { clinics as clinicHooks } from '@/lib/convex/data/clinics';
import { hooks as dentistsHooks } from '@/lib/convex/data/dentists';
import { hooks as visitsHooks } from '@/lib/convex/data/visits';
import type { VisitListItem } from '@/lib/convex/data/visits/types';
import { CalendarIcon, HospitalIcon, UserIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { usePermissions } from '@/hooks/common/permissions';
import {
  VARIABLE_TOKEN_PARSE_PATTERN,
  type VariableDefinition
} from '@/hooks/common/variable-textarea';
import { useSendSmsDialog as useSendSmsDialogStore } from '@/stores/dialogs/selectors';
import type {
  SendSmsDialogPayload,
  SendSmsDialogRecipient
} from '@/stores/dialogs/store';
import { withLatinNumeralsIfArabic } from '@/utils/common/date-format';

type SmsVisit = Pick<VisitListItem, 'id' | 'scheduledAt'>;

function formatVisitDate(
  language: string,
  dateStr: string | number | null | undefined
): string {
  if (!dateStr) return '';

  const locale = resolveLocale(language);

  try {
    return new Intl.DateTimeFormat(locale, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      calendar: 'gregory',
      ...withLatinNumeralsIfArabic(locale)
    }).format(new Date(dateStr));
  } catch {
    return String(dateStr);
  }
}

function getVisitTime(visit: SmsVisit): number | null {
  if (!visit.scheduledAt) {
    return null;
  }

  const time = new Date(visit.scheduledAt).getTime();

  return Number.isNaN(time) ? null : time;
}

function getUpcomingVisit(visits: SmsVisit[]): SmsVisit | null {
  const now = Date.now();

  return (
    visits
      .filter((visit) => {
        const time = getVisitTime(visit);

        return time !== null && time >= now;
      })
      .sort((left, right) => {
        const leftTime = getVisitTime(left) ?? 0;
        const rightTime = getVisitTime(right) ?? 0;

        return leftTime - rightTime;
      })[0] ?? null
  );
}

function getLastVisit(visits: SmsVisit[]): SmsVisit | null {
  const now = Date.now();

  return (
    visits
      .filter((visit) => {
        const time = getVisitTime(visit);

        return time !== null && time <= now;
      })
      .sort((left, right) => {
        const leftTime = getVisitTime(left) ?? 0;
        const rightTime = getVisitTime(right) ?? 0;

        return rightTime - leftTime;
      })[0] ?? null
  );
}

function normalizeSmsPhone(phone: string): string {
  const trimmed = phone.trim();
  const digits = trimmed.replace(/\D/g, '');

  if (!digits) {
    return '';
  }

  return `${trimmed.startsWith('+') ? '+' : ''}${digits}`;
}

const MOCK_SMS_SEND_MS = 1600;

function getSmsRecipients(
  payload: SendSmsDialogPayload | undefined
): SendSmsDialogRecipient[] {
  if (!payload) {
    return [];
  }
  if (payload.recipients?.length) {
    return payload.recipients;
  }

  return [payload];
}

function resolveSmsMessage(
  message: string,
  options: {
    patientName: string;
    clinicName: string;
    dentistName: string;
    language: string;
    visits: SmsVisit[];
  }
): string {
  const fallbackVisit =
    getUpcomingVisit(options.visits) ?? getLastVisit(options.visits);

  return message.replace(
    new RegExp(
      VARIABLE_TOKEN_PARSE_PATTERN.source,
      VARIABLE_TOKEN_PARSE_PATTERN.flags
    ),
    (_token, variableId, metadata) => {
      switch (variableId) {
        case 'patient_name':
          return options.patientName;
        case 'clinic_name':
          return options.clinicName;
        case 'dentist_name':
          return options.dentistName;
        case 'current_date':
          return formatVisitDate(options.language, new Date().toISOString());
        case 'visit_date': {
          const visit = metadata
            ? options.visits.find((item) => item.id === metadata)
            : fallbackVisit;

          return formatVisitDate(options.language, visit?.scheduledAt);
        }
        case 'last_visit_date':
          return formatVisitDate(
            options.language,
            getLastVisit(options.visits)?.scheduledAt
          );
        case 'next_visit_date':
          return formatVisitDate(
            options.language,
            getUpcomingVisit(options.visits)?.scheduledAt
          );
        default:
          return '';
      }
    }
  );
}

export function useSendSmsDialog() {
  const { t, i18n } = useTranslation();
  const dialog = useSendSmsDialogStore();
  const permissions = usePermissions();
  const [message, setMessage] = React.useState('');
  const [isSending, setIsSending] = React.useState(false);
  const [isPreviewing, setIsPreviewing] = React.useState(false);
  const appliedDefaultRef = React.useRef<string | null>(null);

  const defaultMessage = dialog.payload?.defaultMessage;
  const recipients = React.useMemo(
    () => getSmsRecipients(dialog.payload),
    [dialog.payload]
  );
  const isBulk = recipients.length > 1;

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

  const patientId = isBulk ? '' : (recipients[0]?.patientId ?? '');
  const activeClinicQuery = clinicHooks.useGetActiveClinicSelection({
    enabled: dialog.isOpen
  });
  const currentDentistId = permissions.dentistId ?? '';
  const currentDentistQuery = dentistsHooks.useGetDentist(currentDentistId, {
    enabled: dialog.isOpen && !!currentDentistId
  });
  const visitsQuery = visitsHooks.useGetVisits(
    { patientId, limit: 500 },
    { enabled: dialog.isOpen && !!patientId && !isBulk }
  );
  const visits = React.useMemo(
    () => visitsQuery.data?.data ?? [],
    [visitsQuery.data?.data]
  );
  const previewMessage = React.useMemo(() => {
    const payload = dialog.payload;
    if (!payload) {
      return '';
    }

    return resolveSmsMessage(message, {
      patientName: payload.patientName,
      clinicName: activeClinicQuery.data?.name ?? '',
      dentistName: currentDentistQuery.data?.user?.name ?? '',
      language: i18n.resolvedLanguage ?? i18n.language,
      visits
    });
  }, [
    activeClinicQuery.data?.name,
    currentDentistQuery.data?.user?.name,
    dialog.payload,
    i18n.language,
    i18n.resolvedLanguage,
    message,
    visits
  ]);
  const isPreviewDisabled = !message.trim();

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
        id: 'dentist_name',
        label: t('variableTextarea.variables.dentistName'),
        icon: React.createElement(UserIcon, { size: 14, weight: 'duotone' })
      },
      {
        id: 'last_visit_date',
        label: t('variableTextarea.variables.lastVisitDate'),
        icon: React.createElement(CalendarIcon, {
          size: 14,
          weight: 'duotone'
        })
      },
      {
        id: 'next_visit_date',
        label: t('variableTextarea.variables.nextVisitDate'),
        icon: React.createElement(CalendarIcon, {
          size: 14,
          weight: 'duotone'
        })
      }
    ],
    [t]
  );

  const handleClose = React.useCallback(() => {
    dialog.close();
    setMessage('');
    setIsSending(false);
    setIsPreviewing(false);
  }, [dialog]);

  const handleOpenChange = React.useCallback(
    (open: boolean) => {
      if (!open) {
        dialog.close();
        setMessage('');
        setIsSending(false);
        setIsPreviewing(false);
      }
    },
    [dialog]
  );

  const stopPreview = React.useCallback(() => {
    setIsPreviewing(false);
  }, []);

  const startPreview = React.useCallback(() => {
    if (isPreviewDisabled) {
      return;
    }

    setIsPreviewing(true);
  }, [isPreviewDisabled]);

  const handlePreviewPointerDown = React.useCallback(
    (event: React.PointerEvent<HTMLButtonElement>) => {
      event.preventDefault();
      startPreview();
    },
    [startPreview]
  );

  const handlePreviewKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLButtonElement>) => {
      if (event.repeat || (event.key !== 'Enter' && event.key !== ' ')) {
        return;
      }

      event.preventDefault();
      startPreview();
    },
    [startPreview]
  );

  const handlePreviewKeyUp = React.useCallback(
    (event: React.KeyboardEvent<HTMLButtonElement>) => {
      if (event.key !== 'Enter' && event.key !== ' ') {
        return;
      }

      event.preventDefault();
      stopPreview();
    },
    [stopPreview]
  );

  React.useEffect(() => {
    if (!isPreviewing) {
      return;
    }

    const handleEndPreview = () => setIsPreviewing(false);

    window.addEventListener('blur', handleEndPreview);
    window.addEventListener('pointerup', handleEndPreview);
    window.addEventListener('pointercancel', handleEndPreview);

    return () => {
      window.removeEventListener('blur', handleEndPreview);
      window.removeEventListener('pointerup', handleEndPreview);
      window.removeEventListener('pointercancel', handleEndPreview);
    };
  }, [isPreviewing]);

  const handleSend = React.useCallback(() => {
    if (isSending) {
      return;
    }

    const payload = dialog.payload;
    if (!payload) {
      return;
    }

    const recipients = getSmsRecipients(payload);
    const phones = recipients
      .map((recipient) =>
        normalizeSmsPhone(recipient.patientPhoneRaw ?? recipient.patientPhone)
      )
      .filter(Boolean);

    if (phones.length === 0) {
      toast.error(
        t(
          isBulk ? 'sendSms.noBulkPhones' : 'sendSms.noPhone',
          isBulk
            ? 'Selected patients do not have phone numbers.'
            : 'This patient does not have a phone number.'
        )
      );

      return;
    }

    const resolvedMessage = previewMessage.trim();
    if (!resolvedMessage) {
      return;
    }

    setIsSending(true);
    const toastId = toast.defaultLayer.loading(
      t('sendSms.sending', 'Sending message...'),
      { duration: Number.POSITIVE_INFINITY }
    );
    dialog.close();
    setMessage('');

    window.setTimeout(() => {
      toast.defaultLayer.success(
        t('sendSms.sentSuccess', 'Message sent successfully'),
        { id: toastId, duration: 4000 }
      );
      setIsSending(false);
    }, MOCK_SMS_SEND_MS);
  }, [dialog, isBulk, isSending, previewMessage, t]);

  return {
    isOpen: dialog.isOpen,
    payload: dialog.payload,
    recipients,
    isBulk,
    isSending,
    isPreviewing,
    isPreviewDisabled,
    message,
    previewMessage,
    setMessage,
    variables,
    handleClose,
    handleOpenChange,
    handlePreviewPointerDown,
    handlePreviewKeyDown,
    handlePreviewKeyUp,
    stopPreview,
    handleSend
  };
}

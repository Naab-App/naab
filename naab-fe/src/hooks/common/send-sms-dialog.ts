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

const VARIABLE_TOKEN_REGEX = new RegExp(
  VARIABLE_TOKEN_PARSE_PATTERN.source,
  'g'
);
const MOCK_SMS_SEND_MS = 1600;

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

function getBoundaryVisit(
  visits: SmsVisit[],
  kind: 'upcoming' | 'last'
): SmsVisit | null {
  const now = Date.now();
  const upcoming = kind === 'upcoming';
  let match: SmsVisit | null = null;
  let matchTime = upcoming
    ? Number.POSITIVE_INFINITY
    : Number.NEGATIVE_INFINITY;

  for (const visit of visits) {
    if (!visit.scheduledAt) continue;

    const time = new Date(visit.scheduledAt).getTime();
    if (Number.isNaN(time)) continue;
    if (upcoming ? time < now : time > now) continue;
    if (upcoming ? time < matchTime : time > matchTime) {
      match = visit;
      matchTime = time;
    }
  }

  return match;
}

function normalizeSmsPhone(phone: string): string {
  const trimmed = phone.trim();
  const digits = trimmed.replace(/\D/g, '');

  if (!digits) return '';

  return trimmed.startsWith('+') ? `+${digits}` : digits;
}

function getSmsRecipients(
  payload: SendSmsDialogPayload | undefined
): SendSmsDialogRecipient[] {
  if (!payload) return [];

  return payload.recipients?.length ? payload.recipients : [payload];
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
  const upcoming = getBoundaryVisit(options.visits, 'upcoming');
  const last = getBoundaryVisit(options.visits, 'last');

  return message.replace(VARIABLE_TOKEN_REGEX, (_token, variableId) => {
    switch (variableId) {
      case 'patient_name':
        return options.patientName;
      case 'clinic_name':
        return options.clinicName;
      case 'dentist_name':
        return options.dentistName;
      case 'last_visit_date':
        return formatVisitDate(options.language, last?.scheduledAt);
      case 'next_visit_date':
        return formatVisitDate(options.language, upcoming?.scheduledAt);
      default:
        return '';
    }
  });
}

function variableIcon(Icon: typeof UserIcon) {
  return React.createElement(Icon, { size: 14, weight: 'duotone' });
}

export function useSendSmsDialog() {
  const { t, i18n } = useTranslation();
  const dialog = useSendSmsDialogStore();
  const permissions = usePermissions();
  const [message, setMessage] = React.useState('');
  const [isSending, setIsSending] = React.useState(false);
  const [isPreviewing, setIsPreviewing] = React.useState(false);
  const wasOpenRef = React.useRef(false);

  const recipients = React.useMemo(
    () => getSmsRecipients(dialog.payload),
    [dialog.payload]
  );
  const isBulk = recipients.length > 1;
  const language = i18n.resolvedLanguage ?? i18n.language;
  const defaultMessage = dialog.payload?.defaultMessage;

  React.useEffect(() => {
    const isOpen = dialog.isOpen;

    if (isOpen && !wasOpenRef.current) {
      setMessage(defaultMessage ?? '');
    }

    wasOpenRef.current = isOpen;
  }, [defaultMessage, dialog.isOpen]);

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
  const visits = visitsQuery.data?.data ?? [];
  const previewMessage = React.useMemo(() => {
    const payload = dialog.payload;
    if (!payload) return '';

    return resolveSmsMessage(message, {
      patientName: payload.patientName,
      clinicName: activeClinicQuery.data?.name ?? '',
      dentistName: currentDentistQuery.data?.user?.name ?? '',
      language,
      visits
    });
  }, [
    activeClinicQuery.data?.name,
    currentDentistQuery.data?.user?.name,
    dialog.payload,
    language,
    message,
    visits
  ]);
  const isPreviewDisabled = !message.trim();

  const variables: VariableDefinition[] = React.useMemo(
    () => [
      {
        id: 'patient_name',
        label: t('variableTextarea.variables.patientName'),
        icon: variableIcon(UserIcon)
      },
      {
        id: 'clinic_name',
        label: t('variableTextarea.variables.clinicName'),
        icon: variableIcon(HospitalIcon)
      },
      {
        id: 'dentist_name',
        label: t('variableTextarea.variables.dentistName'),
        icon: variableIcon(UserIcon)
      },
      {
        id: 'last_visit_date',
        label: t('variableTextarea.variables.lastVisitDate'),
        icon: variableIcon(CalendarIcon)
      },
      {
        id: 'next_visit_date',
        label: t('variableTextarea.variables.nextVisitDate'),
        icon: variableIcon(CalendarIcon)
      }
    ],
    [t]
  );

  const resetUiState = React.useCallback(() => {
    setMessage('');
    setIsSending(false);
    setIsPreviewing(false);
  }, []);

  const closeDialog = React.useCallback(() => {
    dialog.close();
    resetUiState();
  }, [dialog, resetUiState]);

  const handleOpenChange = React.useCallback(
    (open: boolean) => {
      if (!open) closeDialog();
    },
    [closeDialog]
  );

  const stopPreview = React.useCallback(() => setIsPreviewing(false), []);

  const handlePreviewPointerDown = React.useCallback(
    (event: React.PointerEvent<HTMLButtonElement>) => {
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      if (!isPreviewDisabled) setIsPreviewing(true);
    },
    [isPreviewDisabled]
  );

  const handlePreviewKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLButtonElement>) => {
      if (!event.repeat && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault();
        if (!isPreviewDisabled) setIsPreviewing(true);
      }
    },
    [isPreviewDisabled]
  );

  const handlePreviewKeyUp = React.useCallback(
    (event: React.KeyboardEvent<HTMLButtonElement>) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        stopPreview();
      }
    },
    [stopPreview]
  );

  const handleSend = React.useCallback(() => {
    if (isSending || !dialog.payload) return;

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
    if (!resolvedMessage) return;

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
  }, [dialog, isBulk, isSending, previewMessage, recipients, t]);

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
    handleOpenChange,
    handlePreviewPointerDown,
    handlePreviewKeyDown,
    handlePreviewKeyUp,
    stopPreview,
    handleSend
  };
}

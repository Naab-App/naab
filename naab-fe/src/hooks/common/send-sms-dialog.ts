import {
  type KeyboardEvent,
  type PointerEvent,
  createElement,
  useCallback,
  useEffect,
  useMemo,
  useState
} from 'react';
import { clinics as clinicHooks } from '@/lib/convex/data/clinics';
import { hooks as dentistsHooks } from '@/lib/convex/data/dentists';
import { hooks as visitsHooks } from '@/lib/convex/data/visits';
import type { VisitResponse } from '@/lib/convex/data/visits/types';
import { CalendarIcon, HospitalIcon, UserIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { usePermissions } from '@/hooks/common/permissions';
import { VARIABLE_TOKEN_PARSE_PATTERN } from '@/hooks/common/variable-textarea';
import type { VariableDefinition } from '@/hooks/common/variable-textarea';
import { useSendSmsDialog as useSendSmsDialogStore } from '@/stores/dialogs/selectors';
import type {
  SendSmsDialogPayload,
  SendSmsDialogRecipient
} from '@/stores/dialogs/store';
import { formatDate } from '@/utils/common/date-format';

type SmsVisit = Pick<VisitResponse, 'id' | 'scheduledAt'>;

const MOCK_SMS_SEND_MS = 1600;
const PREVIEW_END_EVENTS = ['blur', 'pointerup', 'pointercancel'] as const;
const VARIABLE_ICON = { size: 14, weight: 'duotone' } as const;

function getBoundaryVisit(
  visits: SmsVisit[],
  kind: 'upcoming' | 'last'
): SmsVisit | null {
  const now = Date.now();
  const upcoming = kind === 'upcoming';
  let match: SmsVisit | null = null;
  let matchTime = upcoming ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY;

  for (const visit of visits) {
    if (!visit.scheduledAt) continue;
    const time = new Date(visit.scheduledAt).getTime();
    if (Number.isNaN(time)) continue;
    if (upcoming ? time < now : time > now) continue;
    if (upcoming ? time >= matchTime : time <= matchTime) continue;
    match = visit;
    matchTime = time;
  }

  return match;
}

function normalizeSmsPhone(phone: string): string {
  const trimmed = phone.trim();
  const digits = trimmed.replace(/\D/g, '');

  return digits ? `${trimmed.startsWith('+') ? '+' : ''}${digits}` : '';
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

  return message.replace(
    VARIABLE_TOKEN_PARSE_PATTERN,
    (_token, variableId) => {
      switch (variableId) {
        case 'patient_name':
          return options.patientName;
        case 'clinic_name':
          return options.clinicName;
        case 'dentist_name':
          return options.dentistName;
        case 'last_visit_date':
          return last?.scheduledAt
            ? formatDate(options.language, last.scheduledAt)
            : '';
        case 'next_visit_date':
          return upcoming?.scheduledAt
            ? formatDate(options.language, upcoming.scheduledAt)
            : '';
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
  const [message, setMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);

  const defaultMessage = dialog.payload?.defaultMessage;
  const recipients = useMemo(
    () => getSmsRecipients(dialog.payload),
    [dialog.payload]
  );
  const isBulk = recipients.length > 1;
  const language = i18n.resolvedLanguage ?? i18n.language;
  const isPreviewDisabled = !message.trim();

  useEffect(() => {
    if (!dialog.isOpen) return;
    setMessage(defaultMessage ?? '');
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
  const visits = visitsQuery.data?.data ?? [];
  const previewMessage = useMemo(() => {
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

  const variables: VariableDefinition[] = useMemo(
    () => [
      {
        id: 'patient_name',
        label: t('variableTextarea.variables.patientName'),
        icon: createElement(UserIcon, VARIABLE_ICON)
      },
      {
        id: 'clinic_name',
        label: t('variableTextarea.variables.clinicName'),
        icon: createElement(HospitalIcon, VARIABLE_ICON)
      },
      {
        id: 'dentist_name',
        label: t('variableTextarea.variables.dentistName'),
        icon: createElement(UserIcon, VARIABLE_ICON)
      },
      {
        id: 'last_visit_date',
        label: t('variableTextarea.variables.lastVisitDate'),
        icon: createElement(CalendarIcon, VARIABLE_ICON)
      },
      {
        id: 'next_visit_date',
        label: t('variableTextarea.variables.nextVisitDate'),
        icon: createElement(CalendarIcon, VARIABLE_ICON)
      }
    ],
    [t]
  );

  const resetUiState = useCallback(() => {
    setMessage('');
    setIsSending(false);
    setIsPreviewing(false);
  }, []);

  const handleOpenChange = useCallback(
    (open: boolean) => {
      if (!open) {
        dialog.close();
        resetUiState();
      }
    },
    [dialog, resetUiState]
  );

  const stopPreview = useCallback(() => setIsPreviewing(false), []);
  const startPreview = useCallback(() => {
    if (!isPreviewDisabled) setIsPreviewing(true);
  }, [isPreviewDisabled]);

  const handlePreviewPointerDown = useCallback(
    (event: PointerEvent<HTMLButtonElement>) => {
      event.preventDefault();
      startPreview();
    },
    [startPreview]
  );

  const handlePreviewKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>) => {
      if (!event.repeat && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault();
        startPreview();
      }
    },
    [startPreview]
  );

  const handlePreviewKeyUp = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        stopPreview();
      }
    },
    [stopPreview]
  );

  useEffect(() => {
    if (!isPreviewing) return;

    const handleEndPreview = () => setIsPreviewing(false);

    for (const eventName of PREVIEW_END_EVENTS) {
      window.addEventListener(eventName, handleEndPreview);
    }

    return () => {
      for (const eventName of PREVIEW_END_EVENTS) {
        window.removeEventListener(eventName, handleEndPreview);
      }
    };
  }, [isPreviewing]);

  const handleSend = useCallback(() => {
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
    setIsPreviewing(false);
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

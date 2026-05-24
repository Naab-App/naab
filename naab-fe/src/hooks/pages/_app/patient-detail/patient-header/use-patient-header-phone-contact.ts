import {
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState
} from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { COPY_FEEDBACK_MS } from '@/constants/common/copy-control';
import { useTouchScreen } from '@/hooks/common/touch-screen';
import { writeClipboardText } from '@/utils/common/clipboard';

export type PatientHeaderContactAction = 'call' | 'email' | null;

interface UsePatientHeaderPhoneContactOptions {
  patientPhoneRaw: string;
  patientPhoneFormatted: string;
  patientEmail: string;
}

export function usePatientHeaderPhoneContact(
  options: UsePatientHeaderPhoneContactOptions
) {
  const { t } = useTranslation();
  const touchScreen = useTouchScreen();
  const [isPhoneCopied, setIsPhoneCopied] = useState(false);
  const phoneCallPointerTypeRef = useRef<string | null>(null);
  const phoneCopiedTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );

  const hasPhone = !!options.patientPhoneRaw;
  const hasEmail = !!options.patientEmail;
  const contactAction: PatientHeaderContactAction = hasPhone
    ? 'call'
    : hasEmail
      ? 'email'
      : null;
  const phoneActionLabel = touchScreen.hasTouchCapability
    ? t('patientDetail.callAction')
    : t('patientDetail.copyNumberAction');

  useEffect(() => {
    return () => {
      if (phoneCopiedTimeoutRef.current) {
        clearTimeout(phoneCopiedTimeoutRef.current);
      }
    };
  }, []);

  const handlePhoneCallPointerDown = useCallback((event: ReactPointerEvent) => {
    if (event.button !== 0) {
      return;
    }
    phoneCallPointerTypeRef.current = event.pointerType;
  }, []);

  const handlePhoneCallPointerCancel = useCallback(() => {
    phoneCallPointerTypeRef.current = null;
  }, []);

  const handlePhoneCallClick = useCallback(() => {
    if (contactAction !== 'call' || !options.patientPhoneRaw) {
      return;
    }

    const pointerType = phoneCallPointerTypeRef.current;
    phoneCallPointerTypeRef.current = null;

    if (pointerType === 'touch') {
      window.location.href = `tel:${options.patientPhoneRaw}`;

      return;
    }

    void writeClipboardText(options.patientPhoneFormatted).then((didCopy) => {
      if (!didCopy) return;
      toast.success(t('patientDetail.phoneCopied'));
      setIsPhoneCopied(true);
      if (phoneCopiedTimeoutRef.current) {
        clearTimeout(phoneCopiedTimeoutRef.current);
      }
      phoneCopiedTimeoutRef.current = setTimeout(() => {
        setIsPhoneCopied(false);
      }, COPY_FEEDBACK_MS);
    });
  }, [
    contactAction,
    options.patientPhoneFormatted,
    options.patientPhoneRaw,
    t
  ]);

  const handleContactAction = useCallback(() => {
    if (contactAction === 'email') {
      window.location.href = `mailto:${options.patientEmail}`;
    }
  }, [contactAction, options.patientEmail]);

  return {
    contactAction,
    patientPhone: options.patientPhoneFormatted,
    patientEmail: options.patientEmail,
    phoneActionLabel,
    hasPhone,
    isPhoneCopied,
    handlePhoneCallPointerDown,
    handlePhoneCallPointerCancel,
    handlePhoneCallClick,
    handleContactAction
  };
}

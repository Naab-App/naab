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
import { formatIsraelPalestinePhoneForLocalListDisplay } from '@/utils/common/normalize-israel-palestine-phone';

type ContactAction = 'call' | 'email' | null;

interface PatientHeaderContactOptions {
  phoneRaw: string | null | undefined;
  emailRaw: string | null | undefined;
}

export function usePatientHeaderContact(options: PatientHeaderContactOptions) {
  const { t } = useTranslation();
  const [isPhoneCopied, setIsPhoneCopied] = useState(false);
  const phoneCallPointerTypeRef = useRef<string | null>(null);
  const phoneCopiedTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const touchScreen = useTouchScreen();

  const patientPhoneRaw = options.phoneRaw?.trim() ?? '';
  const patientPhone = patientPhoneRaw
    ? formatIsraelPalestinePhoneForLocalListDisplay(patientPhoneRaw)
    : '';
  const patientEmail = options.emailRaw?.trim() ?? '';
  const hasPhone = !!patientPhoneRaw;
  const hasEmail = !!patientEmail;
  const phoneActionLabel = touchScreen.hasTouchCapability
    ? t('patientDetail.callAction')
    : t('patientDetail.copyNumberAction');
  const contactAction: ContactAction = hasPhone
    ? 'call'
    : hasEmail
      ? 'email'
      : null;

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
    if (contactAction !== 'call' || !patientPhoneRaw) {
      return;
    }

    const pointerType = phoneCallPointerTypeRef.current;
    phoneCallPointerTypeRef.current = null;

    if (pointerType === 'touch') {
      window.location.href = `tel:${patientPhoneRaw}`;

      return;
    }

    void writeClipboardText(patientPhone).then((didCopy) => {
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
  }, [contactAction, patientPhone, patientPhoneRaw, t]);

  const handleContactAction = useCallback(() => {
    if (contactAction === 'email') {
      window.location.href = `mailto:${patientEmail}`;
    }
  }, [contactAction, patientEmail]);

  return {
    contactAction,
    patientPhone,
    patientPhoneRaw,
    patientEmail,
    phoneActionLabel,
    hasPhone,
    isPhoneCopied,
    handlePhoneCallPointerDown,
    handlePhoneCallPointerCancel,
    handlePhoneCallClick,
    handleContactAction
  };
}

export type PatientHeaderContactHook = ReturnType<typeof usePatientHeaderContact>;

import {
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useRef
} from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { writeClipboardText } from '@/utils/common/clipboard';

interface UseContactPhoneValueOptions {
  dialRaw: string;
}

export function useContactPhoneValue(options: UseContactPhoneValueOptions) {
  const { t } = useTranslation();
  const pointerTypeRef = useRef<string | null>(null);

  const handlePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLButtonElement>) => {
      if (event.button !== 0) {
        return;
      }
      pointerTypeRef.current = event.pointerType;
    },
    []
  );

  const handlePointerCancel = useCallback(() => {
    pointerTypeRef.current = null;
  }, []);

  const handleClick = useCallback(() => {
    const pointerType = pointerTypeRef.current;
    pointerTypeRef.current = null;

    if (pointerType === 'touch') {
      window.location.href = `tel:${options.dialRaw}`;

      return;
    }

    void writeClipboardText(options.dialRaw).then((didCopy) => {
      if (didCopy) {
        toast.success(t('patientDetail.phoneCopied'));
      }
    });
  }, [options.dialRaw, t]);

  return {
    handlePointerDown,
    handlePointerCancel,
    handleClick
  };
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { COPY_FEEDBACK_MS } from '@/constants/common/copy-control';
import { writeClipboardText } from '@/utils/common/clipboard';

export function useCopyToClipboardFeedback(successMessage: string) {
  const [isCopied, setIsCopied] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const copy = useCallback(
    (text: string | null | undefined) => {
      if (!text) {
        return;
      }
      void writeClipboardText(text).then((didCopy) => {
        if (!didCopy) {
          return;
        }
        toast.success(successMessage);
        setIsCopied(true);
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
        }
        timeoutRef.current = setTimeout(() => {
          setIsCopied(false);
        }, COPY_FEEDBACK_MS);
      });
    },
    [successMessage]
  );

  return {
    isCopied,
    copy
  };
}

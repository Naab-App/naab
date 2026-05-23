import { useCallback, useEffect, useRef } from 'react';

export function useFilePickerFocusReset() {
  const filePickerFocusCleanupRef = useRef<(() => void) | null>(null);

  const clearPendingFilePickerFocusReset = useCallback(() => {
    filePickerFocusCleanupRef.current?.();
    filePickerFocusCleanupRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      clearPendingFilePickerFocusReset();
    };
  }, [clearPendingFilePickerFocusReset]);

  const triggerFileInput = useCallback(
    (options: {
      canUpload: boolean;
      fileInputRef: React.RefObject<HTMLInputElement | null>;
      fileTriggerRef: React.RefObject<HTMLDivElement | null>;
    }) => {
      if (!options.canUpload) return;
      const input = options.fileInputRef.current;
      if (!input) return;

      clearPendingFilePickerFocusReset();

      const handleWindowFocus = () => {
        clearPendingFilePickerFocusReset();
        window.setTimeout(() => {
          options.fileTriggerRef.current?.blur();
        }, 0);
      };

      window.addEventListener('focus', handleWindowFocus);
      filePickerFocusCleanupRef.current = () => {
        window.removeEventListener('focus', handleWindowFocus);
      };

      input.click();
    },
    [clearPendingFilePickerFocusReset]
  );

  return {
    triggerFileInput
  };
}

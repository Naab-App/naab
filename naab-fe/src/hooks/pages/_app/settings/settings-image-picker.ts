import { useCallback, useId } from 'react';

interface UseSettingsImagePickerOptions {
  disabled: boolean;
}

export function useSettingsImagePicker(options: UseSettingsImagePickerOptions) {
  const inputId = useId();

  const handlePickFile = useCallback(() => {
    if (options.disabled) {
      return;
    }

    const element = document.getElementById(inputId);
    if (!(element instanceof HTMLInputElement)) {
      return;
    }

    element.click();
  }, [options.disabled, inputId]);

  return {
    inputId,
    handlePickFile
  };
}

import { scheduleFocusFirstFormError } from '@/utils/common/form-error-focus';

let cleanupGlobalFormErrorFocus: (() => void) | null = null;

export function installGlobalFormErrorFocus(): () => void {
  if (cleanupGlobalFormErrorFocus) {
    return cleanupGlobalFormErrorFocus;
  }

  const handleSubmit = (event: Event) => {
    const formElement =
      event.target instanceof HTMLFormElement ? event.target : null;
    if (
      !formElement ||
      formElement.getAttribute('data-error-autofocus') === 'false'
    ) {
      return;
    }

    queueMicrotask(() => {
      scheduleFocusFirstFormError(formElement);
    });
  };

  document.addEventListener('submit', handleSubmit);

  const uninstall = () => {
    document.removeEventListener('submit', handleSubmit);
    cleanupGlobalFormErrorFocus = null;
  };

  cleanupGlobalFormErrorFocus = uninstall;

  return uninstall;
}

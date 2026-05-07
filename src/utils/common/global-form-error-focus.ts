import { scheduleFocusFirstFormError } from '@/utils/common/form-error-focus';

let cleanupGlobalFormErrorFocus: (() => void) | null = null;

function getSubmittedForm(event: Event): HTMLFormElement | null {
  const target = event.target;

  return target instanceof HTMLFormElement ? target : null;
}

export function installGlobalFormErrorFocus(): () => void {
  if (cleanupGlobalFormErrorFocus) {
    return cleanupGlobalFormErrorFocus;
  }

  const handleSubmit = (event: Event) => {
    const formElement = getSubmittedForm(event);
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

  document.addEventListener('submit', handleSubmit, false);

  cleanupGlobalFormErrorFocus = () => {
    document.removeEventListener('submit', handleSubmit, false);
    cleanupGlobalFormErrorFocus = null;
  };

  return cleanupGlobalFormErrorFocus;
}

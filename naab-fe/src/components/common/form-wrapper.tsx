import {
  type FormEventHandler,
  useCallback,
  useEffect,
  useRef,
  useState
} from 'react';
import type { FieldError, FieldValues, UseFormReturn } from 'react-hook-form';
import { useFormContext, useFormState } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import {
  Form as ReactHookForm,
  type RetainedSubmitErrors,
  RetainedSubmitErrorsProvider
} from '@/components/ui/form';
import { resolveAutoFocus } from '@/utils/common/can-auto-focus';
import {
  focusFirstFormError,
  scheduleFocusFirstFormError
} from '@/utils/common/form-error-focus';
import { collectFieldErrorEntries } from '@/utils/common/form-error-tree';

function getFormErrorFocusSignature(
  entries: ReturnType<typeof collectFieldErrorEntries>
): string {
  return entries
    .map((entry) => {
      const message =
        typeof entry.error.message === 'string' ? entry.error.message : '';
      const type = typeof entry.error.type === 'string' ? entry.error.type : '';

      return `${entry.path}:${type}:${message}`;
    })
    .sort()
    .join('|');
}

function FormErrorFocus(props: {
  formRef: React.RefObject<HTMLFormElement | null>;
}) {
  const form = useFormContext();
  const { submitCount, errors } = useFormState();
  const focusedSubmitCountRef = useRef(0);
  const previousFocusSignatureRef = useRef('');

  useEffect(() => {
    const errorEntries = collectFieldErrorEntries(errors);
    if (submitCount === 0 || errorEntries.length === 0) {
      previousFocusSignatureRef.current = '';

      return;
    }

    if (focusedSubmitCountRef.current === submitCount) {
      return;
    }

    const focusSignature = `${submitCount}:${getFormErrorFocusSignature(
      errorEntries
    )}`;
    if (focusSignature === previousFocusSignatureRef.current) {
      return;
    }

    previousFocusSignatureRef.current = focusSignature;
    focusedSubmitCountRef.current = submitCount;
    const fieldNames = errorEntries.map((entry) => entry.path);
    const formElement = props.formRef.current;

    const cancelScheduled = scheduleFocusFirstFormError(
      formElement,
      fieldNames
    );
    const fallbackTimeoutId = window.setTimeout(() => {
      if (!formElement?.isConnected) {
        return;
      }

      if (focusFirstFormError(formElement, fieldNames)) {
        return;
      }

      if (!resolveAutoFocus(true)) {
        return;
      }

      try {
        form.setFocus(fieldNames[0]);
      } catch {
        void 0;
      }
    }, 0);

    return () => {
      cancelScheduled();
      window.clearTimeout(fallbackTimeoutId);
    };
  }, [errors, form, props.formRef, submitCount]);

  return null;
}

function hasTranslationKey(error: FieldError): boolean {
  const errorTypes = error.types;
  if (!errorTypes || typeof errorTypes !== 'object') {
    return false;
  }

  return 'i18nKey' in errorTypes && typeof errorTypes.i18nKey === 'string';
}

function collectRevalidatableErrorFields(
  value: unknown,
  parentPath = ''
): string[] {
  return collectFieldErrorEntries(value, parentPath)
    .filter((entry) => !hasTranslationKey(entry.error))
    .map((entry) => entry.path);
}

function isRetainableSubmitError(error: FieldError): boolean {
  return error.type === 'server' || error.type === 'manual';
}

function collectRetainableSubmitErrors(
  value: unknown,
  parentPath = ''
): RetainedSubmitErrors {
  return collectFieldErrorEntries(
    value,
    parentPath
  ).reduce<RetainedSubmitErrors>((acc, entry) => {
    if (!isRetainableSubmitError(entry.error)) {
      return acc;
    }

    return {
      ...acc,
      [entry.path]: entry.error
    };
  }, {});
}

function FormErrorLocaleSync() {
  const form = useFormContext();
  const { errors, isSubmitting, isValidating } = useFormState();
  const { i18n } = useTranslation();
  const currentLanguage = i18n.resolvedLanguage ?? i18n.language;
  const previousLanguageRef = useRef(currentLanguage);

  useEffect(() => {
    if (!currentLanguage || previousLanguageRef.current === currentLanguage) {
      return;
    }

    previousLanguageRef.current = currentLanguage;
    if (isSubmitting || isValidating) {
      return;
    }

    const fieldsToRefresh = collectRevalidatableErrorFields(errors).filter(
      (v) => !!v
    );
    if (fieldsToRefresh.length === 0) {
      return;
    }

    void form.trigger(fieldsToRefresh as never);
  }, [currentLanguage, errors, form, isSubmitting, isValidating]);

  return null;
}

interface FormWrapperProps<T extends FieldValues> {
  form: UseFormReturn<T, unknown, unknown>;
  children: React.ReactNode;
  onSubmit?: FormEventHandler;
  className?: string;
  id?: string;
}

export function Form<T extends FieldValues>(props: FormWrapperProps<T>) {
  const [retainedSubmitErrors, setRetainedSubmitErrors] =
    useState<RetainedSubmitErrors | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);
  const submitTokenRef = useRef(0);
  const settleFrameRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (settleFrameRef.current !== null) {
        cancelAnimationFrame(settleFrameRef.current);
      }
    };
  }, []);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLFormElement>) => {
      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
        event.preventDefault();
        event.currentTarget.requestSubmit();
      }
    },
    []
  );

  const handleSubmit = useCallback<FormEventHandler>(
    async (event) => {
      if (!props.onSubmit) {
        return;
      }

      const submitToken = submitTokenRef.current + 1;
      submitTokenRef.current = submitToken;

      if (settleFrameRef.current !== null) {
        cancelAnimationFrame(settleFrameRef.current);
        settleFrameRef.current = null;
      }

      const previousErrors = collectRetainableSubmitErrors(
        props.form.formState.errors
      );

      setRetainedSubmitErrors(
        Object.keys(previousErrors).length > 0 ? previousErrors : null
      );

      try {
        await props.onSubmit(event);
      } finally {
        settleFrameRef.current = requestAnimationFrame(() => {
          if (submitTokenRef.current !== submitToken) {
            settleFrameRef.current = null;

            return;
          }

          const latestErrors = collectRetainableSubmitErrors(
            props.form.formState.errors
          );

          setRetainedSubmitErrors(
            Object.keys(latestErrors).length > 0 ? latestErrors : null
          );

          settleFrameRef.current = requestAnimationFrame(() => {
            settleFrameRef.current = null;

            if (submitTokenRef.current !== submitToken) {
              return;
            }

            setRetainedSubmitErrors(null);
          });
        });
      }
    },
    [props.form, props.onSubmit]
  );

  return (
    <ReactHookForm {...props.form}>
      <RetainedSubmitErrorsProvider errors={retainedSubmitErrors}>
        <FormErrorFocus formRef={formRef} />
        <FormErrorLocaleSync />
        <form
          ref={formRef}
          id={props.id}
          onSubmit={handleSubmit}
          onKeyDown={handleKeyDown}
          className={props.className}
          noValidate
        >
          {props.children}
        </form>
      </RetainedSubmitErrorsProvider>
    </ReactHookForm>
  );
}

import {
  type FormEventHandler,
  type KeyboardEvent,
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState
} from 'react';
import type { FieldError, FieldPath, FieldValues, UseFormReturn } from 'react-hook-form';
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

function hasTranslationKey(error: FieldError): boolean {
  return typeof error.types?.i18nKey === 'string';
}

function collectRetainableSubmitErrors(value: unknown): RetainedSubmitErrors {
  return Object.fromEntries(
    collectFieldErrorEntries(value)
      .filter(
        (entry) =>
          entry.error.type === 'server' || entry.error.type === 'manual'
      )
      .map((entry) => [entry.path, entry.error])
  );
}

function retainableErrorsOrNull(errors: unknown): RetainedSubmitErrors | null {
  const retained = collectRetainableSubmitErrors(errors);

  return Object.keys(retained).length > 0 ? retained : null;
}

function FormErrorFocus(props: {
  formRef: RefObject<HTMLFormElement | null>;
}) {
  const form = useFormContext();
  const { submitCount, errors } = useFormState();
  const lastFocusedSubmitCountRef = useRef(0);

  useEffect(() => {
    if (submitCount === 0) {
      return;
    }

    const errorEntries = collectFieldErrorEntries(errors);
    if (
      errorEntries.length === 0 ||
      lastFocusedSubmitCountRef.current === submitCount
    ) {
      return;
    }

    lastFocusedSubmitCountRef.current = submitCount;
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
      } catch {}
    }, 0);

    return () => {
      cancelScheduled();
      window.clearTimeout(fallbackTimeoutId);
    };
  }, [errors, form, props.formRef, submitCount]);

  return null;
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

    const fieldsToRefresh = collectFieldErrorEntries(errors)
      .filter((entry) => !hasTranslationKey(entry.error))
      .map((entry) => entry.path);
    if (fieldsToRefresh.length === 0) {
      return;
    }

    void form.trigger(fieldsToRefresh as FieldPath<FieldValues>[]);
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
    (event: KeyboardEvent<HTMLFormElement>) => {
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

      const submitToken = ++submitTokenRef.current;

      if (settleFrameRef.current !== null) {
        cancelAnimationFrame(settleFrameRef.current);
        settleFrameRef.current = null;
      }

      setRetainedSubmitErrors(
        retainableErrorsOrNull(props.form.formState.errors)
      );

      try {
        await props.onSubmit(event);
      } finally {
        settleFrameRef.current = requestAnimationFrame(() => {
          if (submitTokenRef.current !== submitToken) {
            settleFrameRef.current = null;

            return;
          }

          setRetainedSubmitErrors(
            retainableErrorsOrNull(props.form.formState.errors)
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

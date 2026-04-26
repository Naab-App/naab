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

function FormErrorFocus() {
  const form = useFormContext();
  const { submitCount, errors } = useFormState();
  const prevSubmitCountRef = useRef(0);

  useEffect(() => {
    if (submitCount === 0 || submitCount === prevSubmitCountRef.current) return;
    prevSubmitCountRef.current = submitCount;

    const firstErrorKey = Object.keys(errors)[0];
    if (!firstErrorKey) return;

    requestAnimationFrame(() => {
      try {
        form.setFocus(firstErrorKey);
      } catch {
        void 0;
      }
    });
  }, [errors, form, submitCount]);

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
  if (!value || typeof value !== 'object') {
    return [];
  }

  if ('type' in value || 'message' in value) {
    return hasTranslationKey(value as FieldError) ? [] : [parentPath];
  }

  return Object.entries(value).flatMap(([key, childValue]) =>
    collectRevalidatableErrorFields(
      childValue,
      parentPath ? `${parentPath}.${key}` : key
    )
  );
}

function isFieldError(value: unknown): value is FieldError {
  return !!(
    value &&
    typeof value === 'object' &&
    ('type' in value || 'message' in value)
  );
}

function isRetainableSubmitError(error: FieldError): boolean {
  return error.type === 'server' || error.type === 'manual';
}

function collectRetainableSubmitErrors(
  value: unknown,
  parentPath = ''
): RetainedSubmitErrors {
  if (!value || typeof value !== 'object') {
    return {};
  }

  if (isFieldError(value)) {
    if (!parentPath || !isRetainableSubmitError(value)) {
      return {};
    }

    return { [parentPath]: value };
  }

  return Object.entries(value).reduce<RetainedSubmitErrors>(
    (acc, [key, childValue]) => {
      const childPath = parentPath ? `${parentPath}.${key}` : key;

      return {
        ...acc,
        ...collectRetainableSubmitErrors(childValue, childPath)
      };
    },
    {}
  );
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
        <FormErrorFocus />
        <FormErrorLocaleSync />
        <form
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

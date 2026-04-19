import { type FormEventHandler, useCallback, useEffect, useRef } from 'react';
import type { FieldError, FieldValues, UseFormReturn } from 'react-hook-form';
import { useFormContext, useFormState } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Form as ReactHookForm } from '@/components/ui/form';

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

  return (
    'i18nKey' in errorTypes && typeof errorTypes.i18nKey === 'string'
  );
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
      Boolean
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
  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLFormElement>) => {
      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
        event.preventDefault();
        event.currentTarget.requestSubmit();
      }
    },
    []
  );

  return (
    <ReactHookForm {...props.form}>
      <FormErrorFocus />
      <FormErrorLocaleSync />
      <form
        id={props.id}
        onSubmit={props.onSubmit}
        onKeyDown={handleKeyDown}
        className={props.className}
        noValidate
      >
        {props.children}
      </form>
    </ReactHookForm>
  );
}

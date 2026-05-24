'use client';

import * as React from 'react';
import type { Label as LabelPrimitive } from 'radix-ui';
import { Slot as SlotPrimitive } from 'radix-ui';
import {
  Controller,
  type ControllerProps,
  type FieldError,
  type FieldPath,
  type FieldValues,
  FormProvider,
  type FormProviderProps,
  useFormContext,
  useFormState
} from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Label } from '@/components/ui/label';
import { useFormErrorHaptics } from '@/hooks/common/form-error-haptics';
import { cn } from '@/utils/common/cn';
import type { LocalizedMessageValues } from '@/utils/common/localized-message';

const Slot = SlotPrimitive.Root;

export type RetainedSubmitErrors = Readonly<Record<string, FieldError>>;

interface FormFieldScopeValue<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>
> {
  name: TName;
  id?: string;
}

const FormFieldScopeContext = React.createContext<FormFieldScopeValue | null>(
  null
);
const RetainedSubmitErrorsContext =
  React.createContext<RetainedSubmitErrors | null>(null);

function FormProviderEffects() {
  useFormErrorHaptics();

  return null;
}

function Form<
  TFieldValues extends FieldValues = FieldValues,
  TContext = unknown,
  TTransformedValues = TFieldValues
>(props: FormProviderProps<TFieldValues, TContext, TTransformedValues>) {
  const { children, ...formProviderProps } = props;

  return (
    <FormProvider {...formProviderProps}>
      <FormProviderEffects />
      {children}
    </FormProvider>
  );
}

const FormField = <
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>
>(
  props: ControllerProps<TFieldValues, TName>
) => (
  <FormFieldScopeContext.Provider value={{ name: props.name }}>
    <Controller {...props} />
  </FormFieldScopeContext.Provider>
);

function useFormField() {
  const scope = React.useContext(FormFieldScopeContext);
  const retainedSubmitErrors = React.useContext(RetainedSubmitErrorsContext);
  if (!scope?.name) {
    throw new Error('useFormField should be used within <FormField>');
  }

  const { getFieldState } = useFormContext();
  const formState = useFormState({ name: scope.name });
  const fieldState = getFieldState(scope.name, formState);
  const retainedError = retainedSubmitErrors?.[String(scope.name)];
  const visibleError = fieldState.error ?? retainedError;
  const id = scope.id ?? '';

  return {
    id,
    name: scope.name,
    formItemId: `${id}-form-item`,
    formMessageId: `${id}-form-item-message`,
    ...fieldState,
    error: visibleError,
    invalid: fieldState.invalid || !!visibleError
  };
}

interface ErrorTranslationMetadata {
  key: string | null;
  values?: LocalizedMessageValues;
}

function parseTranslationValues(
  value: unknown
): LocalizedMessageValues | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }

  try {
    const parsed = JSON.parse(value);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return undefined;
    }

    return parsed as LocalizedMessageValues;
  } catch {
    return undefined;
  }
}

function getErrorTranslationMetadata(
  error: FieldError | undefined
): ErrorTranslationMetadata {
  const errorTypes = error?.types;
  if (!errorTypes || typeof errorTypes !== 'object') {
    return { key: null };
  }

  const translationKey = 'i18nKey' in errorTypes ? errorTypes.i18nKey : null;
  const translationValues =
    'i18nValues' in errorTypes ? errorTypes.i18nValues : undefined;

  return {
    key: typeof translationKey === 'string' ? translationKey : null,
    values: parseTranslationValues(translationValues)
  };
}

function FormItem(props: React.ComponentProps<'div'>) {
  const { className, ...itemProps } = props;
  const parentScope = React.useContext(FormFieldScopeContext);
  const id = React.useId();
  const content = (
    <div
      data-slot="form-item"
      className={cn(
        'grid gap-1.5 text-start flex flex-col overflow-hidden',
        className
      )}
      {...itemProps}
    />
  );

  if (!parentScope) {
    return content;
  }

  return (
    <FormFieldScopeContext.Provider value={{ ...parentScope, id }}>
      {content}
    </FormFieldScopeContext.Provider>
  );
}

function FormLabel(
  props: React.ComponentProps<typeof LabelPrimitive.Root> & {
    required?: boolean;
  }
) {
  const { className, required, children, ...labelProps } = props;
  const { error, formItemId } = useFormField();

  return (
    <Label
      data-slot="form-label"
      data-error={!!error}
      className={cn('data-[error=true]:text-destructive', className)}
      htmlFor={formItemId}
      {...labelProps}
    >
      {children}
      {required && <span className="-ms-1 text-destructive">*</span>}
    </Label>
  );
}

function FormControl(props: React.ComponentProps<typeof Slot>) {
  const { error, formItemId, name } = useFormField();

  return (
    <Slot
      data-slot="form-control"
      id={formItemId}
      data-field-name={String(name)}
      data-invalid={!!error}
      {...props}
    />
  );
}

function FormMessage(props: React.ComponentProps<'p'>) {
  const { className, ...messageProps } = props;
  const { error, formMessageId } = useFormField();
  const { t, i18n } = useTranslation();
  const translation = getErrorTranslationMetadata(error);
  const body = error
    ? translation.key && i18n.exists(translation.key)
      ? t(translation.key, translation.values)
      : String(error?.message ?? '')
    : messageProps.children;

  if (!body) {
    return null;
  }

  return (
    <p
      data-slot="form-message"
      id={formMessageId}
      className={cn('text-destructive text-sm', className)}
      {...messageProps}
    >
      {body}
    </p>
  );
}

interface RetainedSubmitErrorsProviderProps {
  errors: RetainedSubmitErrors | null;
  children: React.ReactNode;
}

function RetainedSubmitErrorsProvider(
  props: RetainedSubmitErrorsProviderProps
) {
  return (
    <RetainedSubmitErrorsContext.Provider value={props.errors}>
      {props.children}
    </RetainedSubmitErrorsContext.Provider>
  );
}

export {
  Form,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
  FormField,
  RetainedSubmitErrorsProvider
};

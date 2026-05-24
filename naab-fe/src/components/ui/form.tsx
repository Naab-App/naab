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
import { FormLabelHint } from '@/components/ui/form-label-hint';
import { Label } from '@/components/ui/label';
import { useFormErrorHaptics } from '@/hooks/common/form-error-haptics';
import { cn } from '@/utils/common/cn';
import type { LocalizedMessageValues } from '@/utils/common/localized-message';

const Slot = SlotPrimitive.Root;

export type RetainedSubmitErrors = Readonly<Record<string, FieldError>>;

interface FormFieldContextValue<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>
> {
  name: TName;
}

const FormFieldContext = React.createContext<FormFieldContextValue>(
  {} as FormFieldContextValue
);
const RetainedSubmitErrorsContext =
  React.createContext<RetainedSubmitErrors | null>(null);

function FormErrorHaptics() {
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
      {children}
      <FormErrorHaptics />
    </FormProvider>
  );
}

const FormField = <
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>
>(
  props: ControllerProps<TFieldValues, TName>
) => {
  const { ...controllerProps } = props;

  return (
    <FormFieldContext.Provider value={{ name: controllerProps.name }}>
      <Controller {...controllerProps} />
    </FormFieldContext.Provider>
  );
};

const useFormField = () => {
  const fieldContext = React.useContext(FormFieldContext);
  const itemContext = React.useContext(FormItemContext);
  const retainedSubmitErrors = React.useContext(RetainedSubmitErrorsContext);
  const { getFieldState } = useFormContext();
  const formState = useFormState({ name: fieldContext.name });
  const fieldState = getFieldState(fieldContext.name, formState);
  const retainedError = retainedSubmitErrors?.[String(fieldContext.name)];
  const visibleError = fieldState.error ?? retainedError;

  if (!fieldContext) {
    throw new Error('useFormField should be used within <FormField>');
  }

  const { id } = itemContext;

  return {
    id,
    name: fieldContext.name,
    formItemId: `${id}-form-item`,
    formDescriptionId: `${id}-form-item-description`,
    formMessageId: `${id}-form-item-message`,
    ...fieldState,
    error: visibleError,
    invalid: fieldState.invalid || !!visibleError
  };
};

interface FormItemContextValue {
  id: string;
}

const FormItemContext = React.createContext<FormItemContextValue>(
  {} as FormItemContextValue
);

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
  const id = React.useId();

  return (
    <FormItemContext.Provider value={{ id }}>
      <div
        data-slot="form-item"
        className={cn(
          'grid gap-1.5 text-start flex flex-col overflow-hidden',
          className
        )}
        {...itemProps}
      />
    </FormItemContext.Provider>
  );
}

function FormLabel(
  props: React.ComponentProps<typeof LabelPrimitive.Root> & {
    required?: boolean;
    hint?: React.ReactNode;
  }
) {
  const { className, required, hint, children, ...labelProps } = props;
  const { error, formItemId } = useFormField();

  const label = (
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

  if (!hint) {
    return label;
  }

  return (
    <div
      className="flex min-w-0 items-center gap-1"
      data-slot="form-label-row"
    >
      {label}
      <FormLabelHint content={hint} />
    </div>
  );
}

function FormControl(props: React.ComponentProps<typeof Slot>) {
  const { ...controlProps } = props;
  const { error, formItemId, name } = useFormField();

  return (
    <Slot
      data-slot="form-control"
      id={formItemId}
      data-field-name={String(name)}
      data-invalid={!!error}
      {...controlProps}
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

export { FormLabelHint } from '@/components/ui/form-label-hint';

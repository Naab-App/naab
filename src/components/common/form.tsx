import type { FormEventHandler } from 'react';

import { type FieldValues, type UseFormReturn } from 'react-hook-form';

import { Form as ReactHookForm } from '../ui/form';

interface FormProps<T extends FieldValues> {
  form: UseFormReturn<T, unknown, unknown>;
  children: React.ReactNode;
  onSubmit?: FormEventHandler;
  className?: string;
}

export function Form<T extends FieldValues>({
  onSubmit,
  className,
  ...props
}: FormProps<T>) {
  return (
    <ReactHookForm {...props.form}>
      <form onSubmit={onSubmit} className={className} noValidate>
        {props.children}
      </form>
    </ReactHookForm>
  );
}

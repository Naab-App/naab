import { type FormEventHandler, useCallback } from 'react';
import type { FieldValues, UseFormReturn } from 'react-hook-form';
import { Form as ReactHookForm } from '@/components/ui/form';

interface FormWrapperProps<T extends FieldValues> {
  form: UseFormReturn<T, unknown, unknown>;
  children: React.ReactNode;
  onSubmit?: FormEventHandler;
  className?: string;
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
      <form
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

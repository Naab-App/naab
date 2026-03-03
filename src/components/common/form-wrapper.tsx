import { type FormEventHandler, useCallback, useEffect, useRef } from 'react';
import type { FieldValues, UseFormReturn } from 'react-hook-form';
import { useFormContext, useFormState } from 'react-hook-form';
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

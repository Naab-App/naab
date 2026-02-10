import * as React from 'react';

import { type Label as LabelPrimitive, Slot as SlotPrimitive } from 'radix-ui';

const Slot = SlotPrimitive.Root;

import { Label } from '@/components/ui/label';
import { cn } from '@/utils/common';

type FormFieldContextValue = {
  id: string;
  errors: string[];
};

const FormFieldContext = React.createContext<FormFieldContextValue>({
  id: '',
  errors: []
});

const useFormField = () => {
  const ctx = React.useContext(FormFieldContext);
  const hasError = ctx.errors.length > 0;

  return {
    id: ctx.id,
    hasError,
    errors: ctx.errors,
    formItemId: `${ctx.id}-form-item`,
    formDescriptionId: `${ctx.id}-form-item-description`,
    formMessageId: `${ctx.id}-form-item-message`
  };
};

function FormItem({
  className,
  errors: rawErrors,
  children,
  ...props
}: React.ComponentProps<'div'> & { errors?: unknown[] }) {
  const id = React.useId();
  const errors = React.useMemo(
    () =>
      (rawErrors ?? []).filter(Boolean).map((error) => {
        if (typeof error === 'string') return error;
        if (
          error &&
          typeof error === 'object' &&
          'message' in error &&
          typeof (error as { message: unknown }).message === 'string'
        ) {
          return (error as { message: string }).message;
        }
        return String(error);
      }),
    [rawErrors]
  );

  return (
    <FormFieldContext.Provider value={{ id, errors }}>
      <div
        data-slot="form-item"
        className={cn(
          'grid gap-2 text-start flex flex-col overflow-hidden',
          className
        )}
        {...props}
      >
        {children}
      </div>
    </FormFieldContext.Provider>
  );
}

function FormLabel({
  className,
  required,
  children,
  ...props
}: React.ComponentProps<typeof LabelPrimitive.Root> & { required?: boolean }) {
  const { hasError, formItemId } = useFormField();

  return (
    <Label
      data-slot="form-label"
      data-error={hasError}
      className={cn('data-[error=true]:text-destructive', className)}
      htmlFor={formItemId}
      {...props}
    >
      {children}
      {required && (
        <span className="-ms-1 text-destructive" aria-hidden="true">
          *
        </span>
      )}
    </Label>
  );
}

function FormControl({ ...props }: React.ComponentProps<typeof Slot>) {
  const { hasError, formItemId, formDescriptionId, formMessageId } =
    useFormField();

  return (
    <Slot
      data-slot="form-control"
      id={formItemId}
      aria-describedby={
        !hasError
          ? `${formDescriptionId}`
          : `${formDescriptionId} ${formMessageId}`
      }
      aria-invalid={hasError}
      {...props}
    />
  );
}

function FormDescription({ className, ...props }: React.ComponentProps<'p'>) {
  const { formDescriptionId } = useFormField();

  return (
    <p
      data-slot="form-description"
      id={formDescriptionId}
      className={cn('text-muted-foreground text-sm', className)}
      {...props}
    />
  );
}

function FormMessage({ className, ...props }: React.ComponentProps<'p'>) {
  const { errors, formMessageId } = useFormField();
  const body = errors.length > 0 ? errors[0] : props.children;

  if (!body) {
    return null;
  }

  return (
    <p
      data-slot="form-message"
      id={formMessageId}
      className={cn('text-destructive text-sm', className)}
      {...props}
    >
      {body}
    </p>
  );
}

export {
  useFormField,
  FormItem,
  FormLabel,
  FormControl,
  FormDescription,
  FormMessage
};

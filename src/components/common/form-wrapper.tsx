import { cn } from '@/utils/common';

interface FormWrapperProps {
  form: { handleSubmit: () => void };
  children: React.ReactNode;
  onSubmit?: () => void;
  className?: string;
}

export function Form(props: FormWrapperProps) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (props.onSubmit) {
          props.onSubmit();
        } else {
          props.form.handleSubmit();
        }
      }}
      className={cn(props.className)}
      noValidate
    >
      {props.children}
    </form>
  );
}

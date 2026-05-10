import { useEffect, useMemo, useRef } from 'react';
import {
  type SaveFilterFormSchema,
  createSaveFilterFormSchema
} from '@/schemas/common/save-filter-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { canAutoFocus } from '@/utils/common/can-auto-focus';

interface UseSaveFilterDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialName?: string;
  isLoading?: boolean;
  onSave: (name: string) => void;
}

export function useSaveFilterDialog(props: UseSaveFilterDialogProps) {
  const { t } = useTranslation();
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  const formSchema = useMemo(() => createSaveFilterFormSchema(t), [t]);

  const form = useForm<SaveFilterFormSchema>({
    defaultValues: {
      name: props.initialName ?? ''
    },
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  useEffect(() => {
    if (props.open) {
      form.reset({ name: props.initialName ?? '' });
    }
  }, [props.open, props.initialName, form]);

  useEffect(() => {
    if (!props.open || !canAutoFocus()) {
      return;
    }

    const input = nameInputRef.current;
    if (!input) {
      return;
    }
    const valueLength = input.value.length;
    input.focus();
    input.setSelectionRange(valueLength, valueLength);
  }, [props.open]);

  const handleOpenChange = (open: boolean) => {
    props.onOpenChange(open);
  };

  const onSubmit = form.handleSubmit((values) => {
    props.onSave(values.name);
  });

  return {
    form,
    onSubmit,
    handleOpenChange,
    nameInputRef,
    confirmDisabled: !!props.isLoading
  };
}

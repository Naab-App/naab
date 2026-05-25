import { useEffect, useMemo, useRef } from 'react';
import {
  type SaveFilterFormSchema,
  createSaveFilterFormSchema
} from '@/schemas/common/save-filter-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { useAppForm } from '@/hooks/common/app-form';
import {
  focusAutoFocusTarget,
  resolveAutoFocus
} from '@/utils/common/can-auto-focus';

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
  const defaultName = props.initialName ?? '';
  const formSchema = useMemo(() => createSaveFilterFormSchema(t), [t]);

  const form = useAppForm<SaveFilterFormSchema>({
    defaultValues: { name: defaultName },
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  useEffect(() => {
    if (props.open) form.reset({ name: defaultName });
  }, [props.open, defaultName, form]);

  useEffect(() => {
    if (!resolveAutoFocus(props.open)) return;
    const input = nameInputRef.current;
    if (input && focusAutoFocusTarget(input)) {
      const len = input.value.length;
      input.setSelectionRange(len, len);
    }
  }, [props.open]);

  return {
    form,
    onSubmit: form.handleSubmit((values) => props.onSave(values.name)),
    handleOpenChange: props.onOpenChange,
    nameInputRef,
    confirmDisabled: !!props.isLoading
  };
}

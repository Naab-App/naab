import { useEffect, useMemo, useRef } from 'react';
import {
  type SaveFilterFormSchema,
  createSaveFilterFormSchema
} from '@/schemas/common/save-filter-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { focusAutoFocusTarget } from '@/utils/common/can-auto-focus';

interface UseSaveFilterDialogProps {
  open: boolean;
  initialName?: string;
  onSave: (name: string) => void;
}

export function useSaveFilterDialog(props: UseSaveFilterDialogProps) {
  const { t } = useTranslation();
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const defaultName = props.initialName ?? '';
  const formSchema = useMemo(() => createSaveFilterFormSchema(t), [t]);

  const form = useForm<SaveFilterFormSchema>({
    defaultValues: { name: defaultName },
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  useEffect(() => {
    if (!props.open) return;

    form.reset({ name: defaultName });
    const input = nameInputRef.current;
    if (input) {
      focusAutoFocusTarget(input, { selection: 'end' });
    }
  }, [props.open, defaultName, form]);

  return {
    form,
    onSubmit: form.handleSubmit((values) => props.onSave(values.name)),
    nameInputRef
  };
}

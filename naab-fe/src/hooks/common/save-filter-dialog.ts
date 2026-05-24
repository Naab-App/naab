import { useEffect, useMemo } from 'react';
import {
  type SaveFilterFormSchema,
  createSaveFilterFormSchema
} from '@/schemas/common/save-filter-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAppForm } from '@/hooks/common/app-form';
import { useTranslation } from 'react-i18next';

interface UseSaveFilterDialogProps {
  open: boolean;
  initialName?: string;
  onSave: (name: string) => void;
}

export function useSaveFilterDialog(props: UseSaveFilterDialogProps) {
  const { t } = useTranslation();
  const defaultName = props.initialName ?? '';
  const formSchema = useMemo(() => createSaveFilterFormSchema(t), [t]);

  const form = useAppForm<SaveFilterFormSchema>({
    defaultValues: { name: defaultName },
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  useEffect(() => {
    if (props.open) {
      form.reset({ name: defaultName });
    }
  }, [props.open, defaultName, form]);

  return {
    form,
    onSubmit: form.handleSubmit((values) => props.onSave(values.name))
  };
}

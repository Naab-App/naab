import { api } from '@/api';
import { WAITLIST_FORM_DEFAULT_VALUES } from '@/constants/pages/waitlist';
import {
  type WaitlistFormSchema,
  createWaitlistFormSchema
} from '@/schemas/pages/waitlist/waitlist';
import { zodResolver } from '@hookform/resolvers/zod';
import { useCallback, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { handleApiError } from '@/utils/common/handle-api-error';

export type WaitlistHook = ReturnType<typeof useWaitlist>;

export function useWaitlist() {
  const { t } = useTranslation();
  const formSchema = useMemo(() => createWaitlistFormSchema(t), [t]);

  const form = useForm<WaitlistFormSchema>({
    defaultValues: WAITLIST_FORM_DEFAULT_VALUES,
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const submitWaitlist = useCallback(
    async (values: WaitlistFormSchema) => {
      try {
        await api.waitlist.functions.submitWaitlistApplication({
          email: values.email,
          firstName: values.firstName.trim() || undefined,
          lastName: values.lastName.trim() || undefined
        });
        toast.success(t('waitlist.toast.success'));
        form.reset(WAITLIST_FORM_DEFAULT_VALUES);
      } catch (error) {
        handleApiError(error, { mode: 'toast' });
      }
    },
    [form, t]
  );

  return {
    form,
    onSubmit: form.handleSubmit(submitWaitlist)
  };
}

import { useCallback, useMemo } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { handleConvexError } from '@/lib/convex/errors';
import {
  type WaitlistFormSchema,
  createWaitlistFormSchema
} from '@/schemas/pages/waitlist/waitlist';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@/lib/convex/convex-react-bindings';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { WAITLIST_FORM_DEFAULT_VALUES } from '@/constants/pages/waitlist';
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

  const submitToWaitlist = useMutation(convexApi.waitlist.submit);

  const submitWaitlist = useCallback(
    async (values: WaitlistFormSchema) => {
      try {
        await submitToWaitlist({
          email: values.email.trim(),
          firstName: values.firstName.trim() || undefined,
          lastName: values.lastName.trim() || undefined
        });
        toast.success(t('waitlist.toast.success'));
        form.reset(WAITLIST_FORM_DEFAULT_VALUES);
      } catch (error) {
        handleConvexError(error, {
          form,
          onUnknown: (unknownError) =>
            handleApiError(unknownError, { mode: 'toast' })
        });
      }
    },
    [form, submitToWaitlist, t]
  );

  return {
    form,
    onSubmit: form.handleSubmit(submitWaitlist)
  };
}

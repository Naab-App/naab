import { useMemo, useState } from 'react';

import { dentists } from '@/api/dentists';
import {
  type AddDentistDialogFormSchema,
  createAddDentistFormSchema
} from '@/schemas/pages/_app/dentists/add-dentist-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { useSubscriptionLimit } from '@/hooks/common/use-subscription-limit';
import { handleFormApiError } from '@/utils/common/handle-api-error';

export type UseAddDentistDialogHook = ReturnType<typeof useAddDentistDialog>;

export function useAddDentistDialog() {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [isSuccessClosing, setIsSuccessClosing] = useState(false);
  const dentistLimit = useSubscriptionLimit('dentists');
  const isLimitReached = !dentistLimit.allowed;
  const { data: eligibleMembers, isLoading: isLoadingMembers } =
    dentists.useGetEligibleMembers({ enabled: isOpen });
  const promoteMutation = dentists.usePromoteMember();
  const formSchema = useMemo(() => createAddDentistFormSchema(t), [t]);
  const form = useForm<AddDentistDialogFormSchema>({
    defaultValues: {
      memberId: ''
    },
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });
  const openDialog = () => setIsOpen(true);
  const closeDialog = () => {
    setIsOpen(false);
    setIsSuccessClosing(false);
    setTimeout(() => form.reset(), 300);
  };
  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await promoteMutation.mutateAsync({
        memberId: values.memberId
      });
      toast.success(t('dentists.addDentistDialog.dentistAdded'));
      setIsSuccessClosing(true);
      setIsOpen(false);
      setTimeout(() => {
        form.reset();
        setIsSuccessClosing(false);
      }, 300);
    } catch (error) {
      handleFormApiError(error, form);
    }
  });
  const isSubmitting = promoteMutation.isPending || isSuccessClosing;
  return {
    isOpen,
    openDialog,
    closeDialog,
    form,
    onSubmit,
    isSubmitting,
    dentistLimit,
    isLimitReached,
    eligibleMembers: eligibleMembers ?? [],
    isLoadingMembers
  };
}

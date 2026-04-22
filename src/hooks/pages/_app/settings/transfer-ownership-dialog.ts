import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '@/lib/app-data';
import type { EligibleOwner } from '@/lib/domain-types/clinics';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@/lib/react-query-compat';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { z } from 'zod';
import { canAutoFocus } from '@/utils/common/can-auto-focus';
import { handleApiError } from '@/utils/common/handle-api-error';

export type TransferOwnershipStep = 'select' | 'password';

const createPasswordSchema = (t: (key: string) => string) =>
  z.object({
    password: z.string().refine((val) => val.trim().length > 0, {
      message: t('settings.clinic.transferOwnership.passwordRequired')
    })
  });

type PasswordFormSchema = z.infer<ReturnType<typeof createPasswordSchema>>;

export function useTransferOwnershipDialog() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);

  const passwordFormSchema = useMemo(() => createPasswordSchema(t), [t]);

  const [step, setStep] = useState<TransferOwnershipStep>('select');
  const [selectedOwnerId, setSelectedOwnerId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const passwordInputRef = useRef<HTMLInputElement | null>(null);

  const eligibleOwnersQuery = api.clinics.hooks.useGetEligibleOwners({
    enabled: isOpen
  });
  const transferMutation = api.clinics.hooks.useTransferClinicOwnership();

  const eligibleOwners = eligibleOwnersQuery.data?.owners ?? [];
  const selectedOwner = eligibleOwners.find(
    (o: EligibleOwner) => o.userId === selectedOwnerId
  );

  const passwordForm = useForm<PasswordFormSchema>({
    defaultValues: { password: '' },
    resolver: zodResolver(passwordFormSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  useEffect(() => {
    if (!isOpen) return;

    setStep('select');
    setSelectedOwnerId(null);
    passwordForm.reset({ password: '' });
    setIsSubmitting(false);
  }, [isOpen, passwordForm]);

  useEffect(() => {
    if (step === 'password' && canAutoFocus()) {
      const timeoutId = setTimeout(() => {
        passwordInputRef.current?.focus();
      }, 100);

      return () => clearTimeout(timeoutId);
    }
  }, [step]);

  const openDialog = useCallback(() => {
    setIsOpen(true);
  }, []);

  const closeDialog = useCallback(() => {
    setIsOpen(false);
  }, []);

  const onPasswordSubmit = passwordForm.handleSubmit((values) => {
    if (!selectedOwnerId) {
      return;
    }
    setIsSubmitting(true);
    transferMutation.mutate(
      { newOwnerId: selectedOwnerId, password: values.password },
      {
        onSuccess: () => {
          toast.success(t('settings.clinic.transferOwnership.success'));
          closeDialog();
          void queryClient.invalidateQueries({ queryKey: api.clinics.keys.all });
          void queryClient.invalidateQueries({ queryKey: api.auth.keys.getSession });
        },
        onError: (error) => {
          handleApiError(error);
        },
        onSettled: () => {
          setIsSubmitting(false);
        }
      }
    );
  });

  const handleClose = useCallback(() => {
    if (isSubmitting) {
      return;
    }
    closeDialog();
  }, [closeDialog, isSubmitting]);

  return {
    isOpen,
    step,
    setStep,
    eligibleOwners,
    selectedOwnerId,
    setSelectedOwnerId,
    selectedOwner,
    passwordForm,
    isSendingCode: isSubmitting,
    isVerifying: false,
    passwordInputRef,
    openDialog,
    closeDialog,
    onPasswordSubmit,
    handleClose
  };
}

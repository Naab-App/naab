import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { EligibleOwner } from '@/lib/convex/data/clinics';
import { clinics as clinicHooks } from '@/lib/convex/data/clinics';
import { handleAppError } from '@/lib/errors';
import {
  type TransferOwnershipPasswordFormSchema,
  createTransferOwnershipPasswordSchema
} from '@/schemas/pages/_app/settings/transfer-ownership-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useDialogOpenState } from '@/hooks/common/dialog-open-state';
import {
  focusAutoFocusTarget,
  resolveAutoFocus
} from '@/utils/common/can-auto-focus';

export type TransferOwnershipStep = 'select' | 'password';

export function useTransferOwnershipDialog() {
  const { t } = useTranslation();
  const dialogOpenState = useDialogOpenState();

  const passwordFormSchema = useMemo(
    () => createTransferOwnershipPasswordSchema(t),
    [t]
  );

  const [step, setStep] = useState<TransferOwnershipStep>('select');
  const [selectedOwnerId, setSelectedOwnerId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const passwordInputRef = useRef<HTMLInputElement | null>(null);

  const eligibleOwnersQuery = clinicHooks.useGetEligibleOwners({
    enabled: dialogOpenState.isOpen
  });
  const eligibleOwnersData = eligibleOwnersQuery.data;
  const isEligibleOwnersLoading =
    dialogOpenState.isOpen && eligibleOwnersData === undefined;
  const transferMutation = clinicHooks.useTransferClinicOwnership();

  const eligibleOwners = eligibleOwnersData?.owners ?? [];
  const selectedOwner = eligibleOwners.find(
    (o: EligibleOwner) => o.userId === selectedOwnerId
  );

  const passwordForm = useForm<TransferOwnershipPasswordFormSchema>({
    defaultValues: { password: '' },
    resolver: zodResolver(passwordFormSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  useEffect(() => {
    if (!dialogOpenState.isOpen) return;

    setStep('select');
    setSelectedOwnerId(null);
    passwordForm.reset({ password: '' });
    setIsSubmitting(false);
  }, [dialogOpenState.isOpen, passwordForm]);

  useEffect(() => {
    if (resolveAutoFocus(step === 'password')) {
      const timeoutId = setTimeout(() => {
        focusAutoFocusTarget(passwordInputRef.current);
      }, 100);

      return () => clearTimeout(timeoutId);
    }
  }, [step]);

  const onPasswordSubmit = passwordForm.handleSubmit((values) => {
    if (!selectedOwnerId) {
      return;
    }
    setIsSubmitting(true);
    void (async () => {
      try {
        await transferMutation.mutateAsync({
          newOwnerId: selectedOwnerId,
          password: values.password
        });
        toast.success(t('settings.clinic.transferOwnership.success'));
        dialogOpenState.closeDialog();
      } catch (error) {
        handleAppError(error);
      } finally {
        setIsSubmitting(false);
      }
    })();
  });

  const handleClose = useCallback(() => {
    if (isSubmitting) {
      return;
    }
    dialogOpenState.closeDialog();
  }, [dialogOpenState.closeDialog, isSubmitting]);

  return {
    ...dialogOpenState,
    step,
    setStep,
    eligibleOwners,
    isEligibleOwnersLoading,
    selectedOwnerId,
    setSelectedOwnerId,
    selectedOwner,
    passwordForm,
    isSendingCode: isSubmitting,
    isVerifying: false,
    passwordInputRef,
    onPasswordSubmit,
    handleClose
  };
}

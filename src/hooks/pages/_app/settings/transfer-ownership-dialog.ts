import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { EligibleOwner } from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import {
  type TransferOwnershipPasswordFormSchema,
  createTransferOwnershipPasswordSchema
} from '@/schemas/pages/_app/settings/transfer-ownership-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery } from '@/lib/convex/convex-react-bindings';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { canAutoFocus } from '@/utils/common/can-auto-focus';
import { handleApiError } from '@/utils/common/handle-api-error';

export type TransferOwnershipStep = 'select' | 'password';

export function useTransferOwnershipDialog() {
  const { t } = useTranslation();
  const authedQuerySkip = useConvexAuthedQuerySkip();
  const [isOpen, setIsOpen] = useState(false);

  const passwordFormSchema = useMemo(
    () => createTransferOwnershipPasswordSchema(t),
    [t]
  );

  const [step, setStep] = useState<TransferOwnershipStep>('select');
  const [selectedOwnerId, setSelectedOwnerId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const passwordInputRef = useRef<HTMLInputElement | null>(null);

  const eligibleOwnersData = useQuery(
    convexApi.accountDeletion.getEligibleOwners,
    isOpen && !authedQuerySkip ? {} : 'skip'
  );
  const isEligibleOwnersLoading = isOpen && !authedQuerySkip && eligibleOwnersData === undefined;
  const transferMutation = useMutation(convexApi.clinics.transferOwnership);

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
    void (async () => {
      try {
        await transferMutation({
          newOwnerId: selectedOwnerId,
          password: values.password
        });
        toast.success(t('settings.clinic.transferOwnership.success'));
        closeDialog();
      } catch (error) {
        handleApiError(error);
      } finally {
        setIsSubmitting(false);
      }
    })();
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
    isEligibleOwnersLoading,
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

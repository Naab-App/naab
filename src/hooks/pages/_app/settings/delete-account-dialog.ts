import { useCallback, useState } from 'react';

import { accountDeletion } from '@/api/account-deletion';
import { authClient } from '@/lib/auth-client';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { handleApiError } from '@/utils/common/handle-api-error';

export type DeleteAccountDialogHook = ReturnType<typeof useDeleteAccountDialog>;

interface DeleteAccountDialogOptions {
  isOpen: boolean;
  onClose: () => void;
}

export function useDeleteAccountDialog(options: DeleteAccountDialogOptions) {
  const { t } = useTranslation();
  const [confirmationEmail, setConfirmationEmail] = useState('');
  const [newOwnerEmail, setNewOwnerEmail] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [showClinicWarning, setShowClinicWarning] = useState(false);

  const session = authClient.useSession();
  const userEmail = session.data?.user?.email ?? '';

  const ownedClinicsQuery = accountDeletion.useGetOwnedClinics({
    enabled: options.isOpen
  });
  const initiateDeletionMutation = accountDeletion.useInitiateAccountDeletion();

  const isOwner = ownedClinicsQuery.data?.isOwner ?? false;
  const ownedClinics = ownedClinicsQuery.data?.clinics ?? [];
  const isLoadingClinics = ownedClinicsQuery.isLoading;

  const handleClose = useCallback(() => {
    setConfirmationEmail('');
    setNewOwnerEmail('');
    setShowClinicWarning(false);
    options.onClose();
  }, [options]);

  const handleConfirmationEmailChange = useCallback((value: string) => {
    setConfirmationEmail(value);
  }, []);

  const handleNewOwnerEmailChange = useCallback((value: string) => {
    setNewOwnerEmail(value);
  }, []);

  const handleDelete = useCallback(async () => {
    if (isOwner && !newOwnerEmail && !showClinicWarning) {
      setShowClinicWarning(true);
      return;
    }

    setIsDeleting(true);
    try {
      const response = await initiateDeletionMutation.mutateAsync({
        confirmEmail: confirmationEmail,
        newOwnerEmail: newOwnerEmail || undefined
      });

      if (response.pendingDeletionId) {
        toast.success(t('settings.deleteAccount.ownershipTransferInitiated'));
        handleClose();
      } else {
        toast.success(t('settings.deleteAccount.success'));
        await authClient.signOut();
        window.location.href = '/sign-in';
      }
    } catch (error) {
      handleApiError(error, { endpoint: '/api/v1/account-deletion/initiate' });
    } finally {
      setIsDeleting(false);
    }
  }, [
    isOwner,
    newOwnerEmail,
    showClinicWarning,
    initiateDeletionMutation,
    confirmationEmail,
    t,
    handleClose
  ]);

  const handleCancelWarning = useCallback(() => {
    setShowClinicWarning(false);
  }, []);

  const handleConfirmWithoutTransfer = useCallback(async () => {
    setIsDeleting(true);
    try {
      const response = await initiateDeletionMutation.mutateAsync({
        confirmEmail: confirmationEmail
      });

      if (response.clinicsDeleted) {
        toast.success(t('settings.deleteAccount.clinicsDeleted'));
      } else {
        toast.success(t('settings.deleteAccount.success'));
      }
      await authClient.signOut();
      window.location.href = '/sign-in';
    } catch (error) {
      handleApiError(error, { endpoint: '/api/v1/account-deletion/initiate' });
    } finally {
      setIsDeleting(false);
      setShowClinicWarning(false);
    }
  }, [confirmationEmail, initiateDeletionMutation, t]);

  const isEmailConfirmationValid =
    confirmationEmail.toLowerCase() === userEmail.toLowerCase();
  const canDelete =
    isEmailConfirmationValid && !isDeleting && !isLoadingClinics;

  return {
    confirmationEmail,
    newOwnerEmail,
    userEmail,
    isOwner,
    ownedClinics,
    isLoadingClinics,
    showClinicWarning,
    handleConfirmationEmailChange,
    handleNewOwnerEmailChange,
    handleClose,
    handleDelete,
    handleCancelWarning,
    handleConfirmWithoutTransfer,
    isDeleting,
    canDelete,
    isEmailConfirmationValid
  };
}

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { authClient } from '@/lib/auth-client';
import { handleApiError } from '@/utils/common/handle-api-error';

export type DeleteAccountDialogHook = ReturnType<typeof useDeleteAccountDialog>;

interface DeleteAccountDialogOptions {
  isOpen: boolean;
  onClose: () => void;
}

export function useDeleteAccountDialog(options: DeleteAccountDialogOptions) {
  const { t } = useTranslation();
  const [confirmationText, setConfirmationText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  const handleClose = () => {
    setConfirmationText('');
    options.onClose();
  };

  const handleConfirmationTextChange = (value: string) => {
    setConfirmationText(value);
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      const response = await authClient.deleteUser({
        callbackURL: `${window.location.origin}/sign-in`
      });

      if (response.error) {
        handleApiError(response.error);
        return;
      }

      toast.success(t('settings.deleteAccount.success'));
      await authClient.signOut();
      window.location.href = '/sign-in';
    } catch (error) {
      handleApiError(error);
    } finally {
      setIsDeleting(false);
    }
  };

  const isConfirmationValid = confirmationText.toLowerCase() === 'delete';
  const canDelete = isConfirmationValid && !isDeleting;

  return {
    confirmationText,
    handleConfirmationTextChange,
    handleClose,
    handleDelete,
    isDeleting,
    canDelete,
    isConfirmationValid
  };
}

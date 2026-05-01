import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useDialogOpenState } from '@/hooks/common/dialog-open-state';
import { useSession } from '@/lib/convex/data/auth';

export function useDeleteAccountDialog() {
  const { t } = useTranslation();
  const dialogOpenState = useDialogOpenState();
  const [confirmationEmail, setConfirmationEmail] = useState('');
  const session = useSession();
  const userEmail = session.data?.user?.email ?? '';
  const isDeleting = false;

  useEffect(() => {
    if (!dialogOpenState.isOpen) return;
    setConfirmationEmail('');
  }, [dialogOpenState.isOpen]);

  const handleClose = dialogOpenState.closeDialog;

  const handleConfirmationEmailChange = useCallback((value: string) => {
    setConfirmationEmail(value);
  }, []);

  const handleDelete = useCallback(() => {
    dialogOpenState.closeDialog();
    toast.info(
      t(
        'settings.deleteAccount.unavailable',
        'Account deletion is temporarily unavailable. Please contact support.'
      )
    );
  }, [dialogOpenState.closeDialog, t]);

  const isEmailConfirmationValid =
    confirmationEmail.length > 0 &&
    userEmail.length > 0 &&
    confirmationEmail.toLowerCase() === userEmail.toLowerCase();
  const canDelete = isEmailConfirmationValid && !isDeleting;

  return {
    ...dialogOpenState,
    confirmationEmail,
    userEmail,
    handleConfirmationEmailChange,
    handleClose,
    handleDelete,
    isDeleting,
    canDelete,
    isEmailConfirmationValid
  };
}

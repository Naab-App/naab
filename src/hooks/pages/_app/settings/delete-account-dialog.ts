import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useSession } from '@/lib/convex/data/auth';

export function useDeleteAccountDialog() {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [confirmationEmail, setConfirmationEmail] = useState('');
  const session = useSession();
  const userEmail = session.data?.user?.email ?? '';
  const isDeleting = false;

  useEffect(() => {
    if (!isOpen) return;
    setConfirmationEmail('');
  }, [isOpen]);

  const openDialog = useCallback(() => {
    setIsOpen(true);
  }, []);

  const closeDialog = useCallback(() => {
    setIsOpen(false);
  }, []);

  const handleClose = closeDialog;

  const handleConfirmationEmailChange = useCallback((value: string) => {
    setConfirmationEmail(value);
  }, []);

  const handleDelete = useCallback(() => {
    closeDialog();
    toast.info(
      t(
        'settings.deleteAccount.unavailable',
        'Account deletion is temporarily unavailable. Please contact support.'
      )
    );
  }, [closeDialog, t]);

  const isEmailConfirmationValid =
    confirmationEmail.length > 0 &&
    userEmail.length > 0 &&
    confirmationEmail.toLowerCase() === userEmail.toLowerCase();
  const canDelete = isEmailConfirmationValid && !isDeleting;

  return {
    isOpen,
    confirmationEmail,
    userEmail,
    openDialog,
    closeDialog,
    handleConfirmationEmailChange,
    handleClose,
    handleDelete,
    isDeleting,
    canDelete,
    isEmailConfirmationValid
  };
}

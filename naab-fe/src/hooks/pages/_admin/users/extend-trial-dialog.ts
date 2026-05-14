import { type ChangeEvent, useEffect, useMemo, useState } from 'react';
import { hooks as subscriptionsHooks } from '@/lib/convex/data/subscriptions';
import { handleAppError } from '@/lib/errors';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { AdminUser } from '@/hooks/pages/_admin/users';

interface UseExtendTrialDialogProps {
  isOpen: boolean;
  user: AdminUser;
  onClose: () => void;
}

export type ExtendTrialDialogHook = ReturnType<typeof useExtendTrialDialog>;

export function useExtendTrialDialog(props: UseExtendTrialDialogProps) {
  const { t } = useTranslation();
  const [days, setDays] = useState('');
  const extendUserTrial = subscriptionsHooks.useAdminExtendUserTrial();

  const parsedDays = useMemo(() => Number(days), [days]);
  const canSubmit =
    Number.isInteger(parsedDays) &&
    parsedDays >= 1 &&
    !extendUserTrial.isPending;

  useEffect(() => {
    if (props.isOpen) {
      setDays('');
    }
  }, [props.isOpen, props.user.id]);

  const handleDaysChange = (event: ChangeEvent<HTMLInputElement>) => {
    setDays(event.target.value);
  };

  const handleClose = () => {
    props.onClose();
    setDays('');
  };

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      handleClose();
    }
  };

  const handleConfirm = () => {
    if (!canSubmit) {
      return;
    }

    handleClose();
    extendUserTrial.mutate(
      {
        userId: props.user.id,
        days: parsedDays
      },
      {
        onSuccess: () => {
          toast.success(
            t('adminUsers.extendTrialDialog.saved', { count: parsedDays })
          );
        },
        onError: (error) => handleAppError(error)
      }
    );
  };

  return {
    days,
    isProcessing: extendUserTrial.isPending,
    canSubmit,
    handleDaysChange,
    handleOpenChange,
    handleConfirm
  };
}

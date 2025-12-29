import { useEffect } from 'react';

import { CheckCircleIcon } from '@phosphor-icons/react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { authKeys } from '@/api/auth';
import { subscriptionsKeys } from '@/api/subscriptions';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';

interface SubscriptionSuccessDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onGoToSettings: () => void;
}

export function SubscriptionSuccessDialog({
  open,
  onOpenChange,
  onGoToSettings
}: SubscriptionSuccessDialogProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (open) {
      queryClient.invalidateQueries({ queryKey: subscriptionsKeys.all });
      queryClient.invalidateQueries({ queryKey: authKeys.getSession });
    }
  }, [open, queryClient]);

  const handleGoToSettings = () => {
    onOpenChange(false);
    onGoToSettings();
  };

  const handleClose = () => {
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-0 gap-0 overflow-hidden">
        <DialogHeader className="sr-only">
          <DialogTitle>{t('subscription.success.title')}</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col items-center text-center py-12 px-8">
          <div className="size-20 rounded-full bg-success/10 flex items-center justify-center mb-6">
            <CheckCircleIcon className="size-12 text-success" weight="duotone" />
          </div>
          <h2 className="text-2xl font-semibold text-text-primary mb-3">
            {t('subscription.success.title')}
          </h2>
          <p className="text-text-secondary mb-8">
            {t('subscription.success.description')}
          </p>
          <div className="flex flex-col gap-3 w-full">
            <Button variant="primary" size="lg" onClick={handleClose}>
              {t('subscription.success.goToDashboard')}
            </Button>
            <Button variant="outline" size="lg" onClick={handleGoToSettings}>
              {t('subscription.success.goToSettings')}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

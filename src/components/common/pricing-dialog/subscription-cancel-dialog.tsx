import { XCircleIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

interface SubscriptionCancelDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onTryAgain: () => void;
}

export function SubscriptionCancelDialog({
  open,
  onOpenChange,
  onTryAgain
}: SubscriptionCancelDialogProps) {
  const { t } = useTranslation();

  const handleTryAgain = () => {
    onOpenChange(false);
    onTryAgain();
  };

  const handleClose = () => {
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-0 gap-0 overflow-hidden">
        <DialogHeader className="sr-only">
          <DialogTitle>{t('subscription.cancel.title')}</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col items-center text-center py-12 px-8">
          <div className="size-20 rounded-full bg-warning/10 flex items-center justify-center mb-6">
            <XCircleIcon className="size-12 text-warning" weight="duotone" />
          </div>
          <h2 className="text-2xl font-semibold text-text-primary mb-3">
            {t('subscription.cancel.title')}
          </h2>
          <p className="text-text-secondary mb-8">
            {t('subscription.cancel.description')}
          </p>
          <div className="flex flex-col gap-3 w-full">
            <Button variant="primary" size="lg" onClick={handleTryAgain}>
              {t('subscription.cancel.tryAgain')}
            </Button>
            <Button variant="outline" size="lg" onClick={handleClose}>
              {t('subscription.cancel.goToDashboard')}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

import { useCallback, useEffect, useState } from 'react';

import { authKeys } from '@/api/auth';
import { clinics } from '@/api/clinics';
import { subscriptions, subscriptionsKeys } from '@/api/subscriptions';
import { CheckCircleIcon, WarningCircleIcon } from '@phosphor-icons/react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { LoadingSpinner } from '@/components/common/loading-spinner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';

const POLLING_INTERVAL_MS = 2000;
const MAX_POLLING_ATTEMPTS = 15;

type VerificationState = 'verifying' | 'success' | 'timeout';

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
  const [verificationState, setVerificationState] =
    useState<VerificationState>('verifying');
  const [pollCount, setPollCount] = useState(0);
  const { data: activeClinic } = clinics.useGetActiveClinic();
  const organizationId = activeClinic?.id;
  const subscriptionQuery = subscriptions.useListSubscriptions(organizationId, {
    enabled: open && !!organizationId,
    refetchInterval:
      open && verificationState === 'verifying' ? POLLING_INTERVAL_MS : false,
    // Force fresh data on each poll - don't use stale cache
    staleTime: 0,
    gcTime: 0
  });
  const subscriptionList = subscriptionQuery.data;

  // Find the best subscription - prioritize active with stripeSubscriptionId,
  // then any active, then any with stripeSubscriptionId (payment completed)
  const currentSubscription = Array.isArray(subscriptionList)
    ? (subscriptionList.find(
        (sub) => sub.status === 'active' && sub.stripeSubscriptionId
      ) ??
      subscriptionList.find((sub) => sub.status === 'active') ??
      subscriptionList.find((sub) => sub.stripeSubscriptionId) ??
      subscriptionList[0])
    : null;

  // Consider subscription complete when:
  // 1. Status is 'active' (paid subscription), OR
  // 2. Has a stripeSubscriptionId (payment was processed by Stripe)
  const isSubscriptionActive =
    currentSubscription?.status === 'active' ||
    !!currentSubscription?.stripeSubscriptionId;

  useEffect(() => {
    if (!open) {
      setVerificationState('verifying');
      setPollCount(0);
      return;
    }
    queryClient.invalidateQueries({ queryKey: subscriptionsKeys.all });
    queryClient.invalidateQueries({ queryKey: authKeys.getSession });
  }, [open, queryClient]);

  useEffect(() => {
    if (!open || verificationState !== 'verifying') return;
    if (isSubscriptionActive) {
      setVerificationState('success');
      queryClient.invalidateQueries({ queryKey: subscriptionsKeys.all });
      queryClient.invalidateQueries({ queryKey: authKeys.getSession });
      return;
    }
    if (subscriptionQuery.dataUpdatedAt > 0) {
      setPollCount((prev) => prev + 1);
    }
  }, [
    open,
    isSubscriptionActive,
    subscriptionQuery.dataUpdatedAt,
    verificationState,
    queryClient
  ]);

  useEffect(() => {
    if (
      pollCount >= MAX_POLLING_ATTEMPTS &&
      verificationState === 'verifying'
    ) {
      setVerificationState('timeout');
    }
  }, [pollCount, verificationState]);

  const handleRetry = useCallback(() => {
    setVerificationState('verifying');
    setPollCount(0);
    queryClient.invalidateQueries({ queryKey: subscriptionsKeys.all });
  }, [queryClient]);

  const handleGoToSettings = () => {
    onOpenChange(false);
    onGoToSettings();
  };

  const handleClose = () => {
    onOpenChange(false);
  };

  const renderContent = () => {
    if (verificationState === 'verifying') {
      return (
        <>
          <div className="size-20 rounded-full bg-accent-primary/10 flex items-center justify-center mb-6">
            <LoadingSpinner size="lg" color="primary" removePadding />
          </div>
          <h2 className="text-2xl font-semibold text-text-primary mb-3">
            {t('subscription.success.verifyingTitle')}
          </h2>
          <p className="text-text-secondary mb-8">
            {t('subscription.success.verifyingDescription')}
          </p>
        </>
      );
    }
    if (verificationState === 'timeout') {
      return (
        <>
          <div className="size-20 rounded-full bg-warning/10 flex items-center justify-center mb-6">
            <WarningCircleIcon
              className="size-12 text-warning"
              weight="duotone"
            />
          </div>
          <h2 className="text-2xl font-semibold text-text-primary mb-3">
            {t('subscription.success.timeoutTitle')}
          </h2>
          <p className="text-text-secondary mb-8">
            {t('subscription.success.timeoutDescription')}
          </p>
          <div className="flex flex-col gap-3 w-full">
            <Button variant="primary" size="lg" onClick={handleRetry}>
              {t('subscription.success.retry')}
            </Button>
            <Button variant="outline" size="lg" onClick={handleGoToSettings}>
              {t('subscription.success.goToSettings')}
            </Button>
          </div>
        </>
      );
    }
    return (
      <>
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
      </>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-0 gap-0 overflow-hidden">
        <DialogHeader className="sr-only">
          <DialogTitle>{t('subscription.success.title')}</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col items-center text-center py-12 px-8">
          {renderContent()}
        </div>
      </DialogContent>
    </Dialog>
  );
}

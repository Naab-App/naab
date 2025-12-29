import { ClockIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { PricingCard } from './pricing-card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import type { PricingDialogHook } from '@/hooks/common/pricing-dialog';

interface PricingDialogProps {
  pricingDialog: PricingDialogHook;
}

export function PricingDialog(props: PricingDialogProps) {
  const { t } = useTranslation();
  const {
    open,
    setOpen,
    plans,
    handlePlanAction,
    isUpgrading,
    selectedPlanId,
    currentPlanId,
    isTrialing,
    trialDaysRemaining,
    isLoading
  } = props.pricingDialog;

  const handleOpenChange = (openState: boolean) => {
    if (!isUpgrading) {
      setOpen(openState);
    }
  };

  const currentPlanName = currentPlanId
    ? currentPlanId.charAt(0).toUpperCase() + currentPlanId.slice(1)
    : null;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className="w-300 p-0 gap-0 overflow-hidden"
        showCloseButton
      >
        <DialogHeader className="border-b border-border-default py-5 px-6">
          <DialogTitle className="flex items-center justify-center gap-2 text-text-primary">
            <span className="text-lg font-medium tracking-tight">
              {t('pricingDialog.title')}
            </span>
          </DialogTitle>
        </DialogHeader>
        <div className="p-8 pb-12">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {plans.map((plan) => (
              <PricingCard
                key={plan.id}
                plan={plan}
                onAction={handlePlanAction}
                isLoading={isUpgrading && selectedPlanId === plan.id}
                isCurrentPlan={currentPlanId === plan.id}
                isTrialing={isTrialing && currentPlanId === plan.id}
              />
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

import { ArrowCircleUpIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import type { PricingDialogHook } from '@/hooks/common/pricing-dialog';

import { PricingCard } from './pricing-card';

interface PricingDialogProps {
  pricingDialog: PricingDialogHook;
}

export function PricingDialog(props: PricingDialogProps) {
  const { t } = useTranslation();
  const handleOpenChange = (open: boolean) => {
    props.pricingDialog.setOpen(open);
  };
  return (
    <Dialog open={props.pricingDialog.open} onOpenChange={handleOpenChange}>
      <DialogContent
        className="w-300 p-0 gap-0 overflow-hidden"
        showCloseButton
      >
        <DialogHeader className="border-b border-border-default py-5 px-6">
          <DialogTitle className="flex items-center justify-center gap-2 text-text-primary">
            <ArrowCircleUpIcon
              weight="duotone"
              className="size-5 text-primary"
            />
            <span className="text-lg font-medium tracking-tight">
              {t('pricingDialog.title')}
            </span>
          </DialogTitle>
        </DialogHeader>
        <div className="p-8 pb-12">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {props.pricingDialog.plans.map((plan) => (
              <PricingCard
                key={plan.id}
                plan={plan}
                onAction={props.pricingDialog.handlePlanAction}
              />
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

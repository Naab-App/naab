import { useTranslation } from 'react-i18next';
import { PricingCard } from '@/components/dialogts/pages/_app/side-bar/pricing-dialog/pricing-card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle
} from '@/components/dialogts/ui/dialog';
import type { PricingDialogHook } from '@/hooks/pages/_app/side-bar/pricing-dialog';

interface PricingDialogProps {
  pricingDialog: PricingDialogHook;
}

export function PricingDialog(props: PricingDialogProps) {
  const { t } = useTranslation();
  const { open, setOpen, plans, isUpgrading } = props.pricingDialog;

  const handleOpenChange = (openState: boolean) => {
    if (!isUpgrading) {
      setOpen(openState);
    }
  };

  const renderPlanCards = (compact: boolean) => (
    <div className={compact ? 'flex flex-col gap-3' : 'grid grid-cols-3 gap-6'}>
      {plans.map((plan) => (
        <PricingCard
          key={plan.id}
          plan={plan}
          pricingDialog={props.pricingDialog}
          compact={compact}
        />
      ))}
    </div>
  );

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
        <div className="p-8 pb-12">{renderPlanCards(false)}</div>
      </DialogContent>
    </Dialog>
  );
}

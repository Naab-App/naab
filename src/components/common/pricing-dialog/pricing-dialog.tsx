import { useTranslation } from 'react-i18next';

import { PricingCard } from './pricing-card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import type { PricingDialogHook } from '@/hooks/common/pricing-dialog';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';

interface PricingDialogProps {
  pricingDialog: PricingDialogHook;
}

export function PricingDialog(props: PricingDialogProps) {
  const { t } = useTranslation();
  const { isDesktop } = useBreakpoint();
  const {
    open,
    setOpen,
    plans,
    handlePlanAction,
    isUpgrading,
    selectedPlanId,
    currentPlanId,
    isTrialing
  } = props.pricingDialog;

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
          onAction={handlePlanAction}
          isLoading={isUpgrading && selectedPlanId === plan.id}
          isCurrentPlan={currentPlanId === plan.id}
          isTrialing={isTrialing && currentPlanId === plan.id}
          compact={compact}
        />
      ))}
    </div>
  );

  if (!isDesktop) {
    return (
      <Sheet open={open} onOpenChange={handleOpenChange}>
        <SheetContent
          side="bottom"
          className="h-[85vh] flex flex-col p-0 rounded-t-2xl"
        >
          <SheetHeader className="border-b border-border-default py-4 px-5 shrink-0">
            <SheetTitle className="flex items-center justify-center text-text-primary">
              <span className="text-base font-medium tracking-tight">
                {t('pricingDialog.title')}
              </span>
            </SheetTitle>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto p-4 pb-8">
            {renderPlanCards(true)}
          </div>
        </SheetContent>
      </Sheet>
    );
  }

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

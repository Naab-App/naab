import { useTranslation } from 'react-i18next';
import { PricingCard } from '@/components/dialogts/pages/_app/side-bar/pricing-dialog/pricing-card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle
} from '@/components/dialogts/ui/dialog';
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle
} from '@/components/ui/drawer';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import type { PricingDialogHook } from '@/hooks/pages/_app/side-bar/pricing-dialog';

interface PricingDialogProps {
  pricingDialog: PricingDialogHook;
}

export function PricingDialog(props: PricingDialogProps) {
  const { t } = useTranslation();
  const { isDesktop } = useBreakpoint();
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

  if (!isDesktop) {
    return (
      <Drawer open={open} onOpenChange={handleOpenChange}>
        <DrawerContent
          side="bottom"
          showCloseButton
          className="h-[85vh] flex flex-col p-0 rounded-t-2xl"
        >
          <DrawerHeader className="border-b border-border-default py-4 px-5 shrink-0">
            <DrawerTitle className="text-base font-medium tracking-tight text-text-primary">
              {t('pricingDialog.title')}
            </DrawerTitle>
          </DrawerHeader>
          <div className="flex-1 overflow-y-auto p-4 pb-8">
            {renderPlanCards(true)}
          </div>
        </DrawerContent>
      </Drawer>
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

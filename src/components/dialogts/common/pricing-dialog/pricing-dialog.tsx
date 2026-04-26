import { useTranslation } from 'react-i18next';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { PricingCard } from '@/components/dialogts/common/pricing-dialog/pricing-card';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import type { PricingDialogHook } from '@/hooks/pages/_app/side-bar/pricing-dialog';

interface PricingDialogProps {
  pricingDialog: PricingDialogHook;
}

export function PricingDialog(props: PricingDialogProps) {
  const { t } = useTranslation();
  const { open, setOpen, plans, isUpgrading } = props.pricingDialog;
  const { isDesktop } = useBreakpoint();

  const handleOpenChange = (openState: boolean) => {
    if (!isUpgrading) {
      setOpen(openState);
    }
  };

  const compact = !isDesktop;

  const renderPlanCards = () => (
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
    <DialogWrapper
      open={open}
      onOpenChange={handleOpenChange}
      title={t('pricingDialog.title')}
      maxWidth="max-w-7xl"
      contentClassName="w-full gap-0 overflow-hidden"
      headerClassName="border-border-default px-4 py-4 md:px-6 md:py-5"
      titleClassName="text-center text-text-primary"
      bodyClassName="gap-0 p-4 pb-8 md:p-8 md:pb-12"
      hideFooter
    >
      {renderPlanCards()}
    </DialogWrapper>
  );
}

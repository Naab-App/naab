import { PricingCard as CommonPricingCard } from '@/components/dialogts/common/pricing-dialog/pricing-card';
import type {
  PricingDialogHook,
  PricingPlan
} from '@/hooks/pages/_app/side-bar/pricing-dialog';
import { openWhatsApp } from '@/utils/common/whatsapp';

interface PricingCardProps {
  plan: PricingPlan;
  pricingDialog: PricingDialogHook;
  compact?: boolean;
}

export function PricingCard(props: PricingCardProps) {
  return (
    <CommonPricingCard
      plan={props.plan}
      pricingDialog={props.pricingDialog}
      compact={props.compact}
      actionButtonSize="lgp"
      actionLabelKey="pricingDialog.contactUs"
      isActionDisabled={props.pricingDialog.currentPlanId === props.plan.id}
      onActionClick={openWhatsApp}
    />
  );
}

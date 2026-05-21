import { StarIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { PricingFeature } from '@/components/dialogts/common/pricing-dialog/pricing-feature';
import { Button, type ButtonProps } from '@/components/ui/button';
import type {
  PricingDialogHook,
  PricingPlan
} from '@/hooks/pages/_app/side-bar/pricing-dialog';
import { cn } from '@/utils/common/cn';
import { formatSubscriptionPlanPrice } from '@/utils/common/subscription-display-pricing';

interface PricingCardProps {
  plan: PricingPlan;
  pricingDialog: PricingDialogHook;
  compact?: boolean;
  actionButtonSize?: ButtonProps['size'];
  actionLabelKey?: string;
  isActionDisabled?: boolean;
  onActionClick?: () => void;
}

export function PricingCard(props: PricingCardProps) {
  const { t } = useTranslation();
  const isCurrentPlan = props.pricingDialog.currentPlanId === props.plan.id;
  const isTrialing = props.pricingDialog.isTrialing && isCurrentPlan;
  const isActionDisabled =
    props.isActionDisabled ?? (isCurrentPlan || !!props.plan.actionDisabled);
  const compact = props.compact ?? false;
  const actionButtonSize = props.actionButtonSize ?? 'lgTall';
  const actionLabelKey = props.actionLabelKey ?? props.plan.buttonKey;
  const priceLabel = formatSubscriptionPlanPrice(props.plan.price);
  const monthlyPriceLabel = props.plan.priceMonthly
    ? formatSubscriptionPlanPrice(props.plan.priceMonthly)
    : null;

  const handleClick = () => {
    if (isActionDisabled) {
      return;
    }

    if (props.onActionClick) {
      props.onActionClick();

      return;
    }

    props.pricingDialog.handlePlanAction(props.plan.id);
  };

  if (compact) {
    return (
      <div
        className={cn(
          'border rounded-xl p-4 relative transition-shadow duration-300',
          isCurrentPlan
            ? 'border-primary/50 bg-primary/5 ring-1 ring-primary/20'
            : props.plan.isPopular
              ? 'border-2 border-primary shadow-sm'
              : 'border-border-default'
        )}
      >
        {props.plan.isPopular && !isCurrentPlan && (
          <div className="absolute top-0 end-0 bg-background border-s border-b border-primary text-primary px-2 py-1 text-xs font-medium rounded-es-lg rounded-se-xl">
            {t('pricingDialog.mostPopular')}
          </div>
        )}
        <div className="flex items-center justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 mb-1">
              {props.plan.isPopular && !isCurrentPlan && (
                <StarIcon
                  weight="duotone"
                  className="size-5 text-primary shrink-0"
                />
              )}
              <TruncateText
                as="h2"
                className="text-base font-medium text-text-primary"
              >
                {t(props.plan.nameKey)}
              </TruncateText>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-medium tracking-tight text-text-primary">
                {priceLabel}
              </span>
              {props.plan.price > 0 && (
                <span className="text-xs text-text-secondary">
                  {t('pricingDialog.monthly')}
                </span>
              )}
            </div>
          </div>
          <Button
            variant={isCurrentPlan ? 'outline' : props.plan.buttonVariant}
            size="sm"
            className="shrink-0"
            onClick={handleClick}
            disabled={isActionDisabled}
          >
            {isCurrentPlan
              ? isTrialing
                ? t('pricingDialog.trialPlan')
                : t('pricingDialog.currentPlan')
              : t(actionLabelKey)}
          </Button>
        </div>
        <p className="text-sm text-text-secondary mt-2 line-clamp-2">
          {t(props.plan.descriptionKey)}
        </p>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'border rounded-xl p-6 flex flex-col h-full hover:shadow-sm transition-shadow duration-300 relative',
        isCurrentPlan
          ? 'border-primary/50 bg-primary/5 ring-1 ring-primary/20'
          : props.plan.isPopular
            ? 'border-2 border-primary shadow-sm scale-[1.04]'
            : 'border-border-default'
      )}
    >
      {props.plan.isPopular && !isCurrentPlan && (
        <div className="absolute top-0 end-0 bg-background border-s border-b border-primary text-primary px-3 py-1.5 text-sm font-medium rounded-es-lg rounded-se-xl">
          {t('pricingDialog.mostPopular')}
        </div>
      )}
      <div className="mb-6">
        <div className="flex items-center gap-1 mb-2">
          {props.plan.isPopular && !isCurrentPlan && (
            <StarIcon weight="duotone" className="size-7 text-primary" />
          )}
          <TruncateText
            as="h2"
            className="min-w-0 text-xl font-medium text-text-primary"
          >
            {t(props.plan.nameKey)}
          </TruncateText>
        </div>
        <p className="text-base text-text-secondary leading-normal">
          {t(props.plan.descriptionKey)}
        </p>
      </div>
      <div className="mb-6">
        <div className="flex items-end gap-1">
          <span className="text-5xl font-medium tracking-tight text-text-primary">
            {priceLabel}
          </span>
          {props.plan.price > 0 && (
            <div className="flex flex-col mb-1.5 text-sm text-text-secondary leading-tight">
              <span>{t('pricingDialog.monthly')}</span>
            </div>
          )}
        </div>
        {monthlyPriceLabel && (
          <div className="mt-2 text-base text-text-secondary">
            {monthlyPriceLabel} {t('pricingDialog.billedMonthly')}
          </div>
        )}
      </div>
      <Button
        variant={isCurrentPlan ? 'outline' : props.plan.buttonVariant}
        size={actionButtonSize}
        className="w-full mb-8"
        onClick={handleClick}
        disabled={isActionDisabled}
      >
        {isCurrentPlan
          ? isTrialing
            ? t('pricingDialog.trialPlan')
            : t('pricingDialog.currentPlan')
          : t(actionLabelKey)}
      </Button>
      <div className="flex flex-col gap-4 grow">
        {props.plan.featuresHeaderKey && (
          <h3 className="font-medium text-base text-text-primary">
            {t(props.plan.featuresHeaderKey)}
          </h3>
        )}
        <ul className="flex flex-col gap-3">
          {props.plan.features.map((feature) => (
            <PricingFeature
              key={feature.textKey}
              pricingFeature={{
                textKey: feature.textKey,
                hasTooltip: feature.hasTooltip
              }}
            />
          ))}
        </ul>
      </div>
    </div>
  );
}

import { StarIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { PricingFeature } from './pricing-feature';
import { Button } from '@/components/ui/button';
import type { PricingPlan } from '@/hooks/common/pricing-dialog';
import { cn } from '@/utils/common';

interface PricingCardProps {
  plan: PricingPlan;
  onAction: (planId: string) => void;
  isLoading?: boolean;
  isCurrentPlan?: boolean;
  isTrialing?: boolean;
}

export function PricingCard(props: PricingCardProps) {
  const { t } = useTranslation();
  const handleClick = () => {
    if (!props.isCurrentPlan && !props.isLoading) {
      props.onAction(props.plan.id);
    }
  };

  const isCurrentPlan = props.isCurrentPlan ?? false;
  const isTrialing = props.isTrialing ?? false;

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
          {t('pricingDialog.mostPopular' as never)}
        </div>
      )}
      <div className="mb-6">
        <div className="flex items-center gap-1 mb-2">
          {props.plan.isPopular && !isCurrentPlan && (
            <StarIcon weight="duotone" className="size-7 text-primary" />
          )}
          <h2 className="text-xl font-medium text-text-primary">
            {t(props.plan.nameKey as never)}
          </h2>
        </div>
        <p className="text-base text-text-secondary leading-normal">
          {t(props.plan.descriptionKey as never)}
        </p>
      </div>
      <div className="mb-6">
        <div className="flex items-baseline gap-2">
          <span className="text-5xl font-medium tracking-tight text-text-primary">
            ₪{props.plan.price}
          </span>
          {props.plan.price > 0 && (
            <div className="flex flex-col text-sm text-text-secondary leading-tight">
              <span>{t('pricingDialog.monthly' as never)}</span>
            </div>
          )}
        </div>
        {props.plan.priceMonthly && (
          <div className="mt-2 text-base text-text-secondary">
            ₪{props.plan.priceMonthly}{' '}
            {t('pricingDialog.billedMonthly' as never)}
          </div>
        )}
      </div>
      <Button
        variant={isCurrentPlan ? 'outline' : props.plan.buttonVariant}
        size="lgp"
        className="w-full mb-8"
        onClick={handleClick}
        disabled={isCurrentPlan || props.isLoading}
        loading={props.isLoading}
      >
        {isCurrentPlan
          ? isTrialing
            ? t('pricingDialog.trialPlan' as never)
            : t('pricingDialog.currentPlan' as never)
          : t(props.plan.buttonKey as never)}
      </Button>
      <div className="space-y-4 grow">
        {props.plan.featuresHeaderKey && (
          <h3 className="font-medium text-base text-text-primary">
            {t(props.plan.featuresHeaderKey as never)}
          </h3>
        )}
        <ul className="space-y-3">
          {props.plan.features.map((feature) => (
            <PricingFeature
              key={feature.textKey}
              textKey={feature.textKey}
              hasTooltip={feature.hasTooltip}
            />
          ))}
        </ul>
      </div>
    </div>
  );
}

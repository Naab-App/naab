import { CaretDownIcon, StarIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { PricingFeature } from './pricing-feature';
import { TruncateText } from '@/components/common';
import { Button } from '@/components/ui/button';
import type { PricingPlan } from '@/hooks/common/pricing-dialog';
import { cn, openWhatsApp } from '@/utils/common';

interface PricingCardProps {
  plan: PricingPlan;
  onAction: (planId: string) => void;
  isLoading?: boolean;
  isCurrentPlan?: boolean;
  isTrialing?: boolean;
  compact?: boolean;
}

export function PricingCard(props: PricingCardProps) {
  const { t } = useTranslation();
  const [showFeatures, setShowFeatures] = useState(false);
  const handleClick = () => {
    if (!props.isCurrentPlan) {
      openWhatsApp();
    }
  };

  const isCurrentPlan = props.isCurrentPlan ?? false;
  const isTrialing = props.isTrialing ?? false;
  const compact = props.compact ?? false;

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
            {t('pricingDialog.mostPopular' as never)}
          </div>
        )}
        <div className="flex items-center justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 mb-1">
              {props.plan.isPopular && !isCurrentPlan && (
                <StarIcon weight="duotone" className="size-5 text-primary shrink-0" />
              )}
              <TruncateText
                as="h2"
                className="text-base font-medium text-text-primary"
              >
                {t(props.plan.nameKey as never)}
              </TruncateText>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-medium tracking-tight text-text-primary">
                ₪{props.plan.price}
              </span>
              {props.plan.price > 0 && (
                <span className="text-xs text-text-secondary">
                  {t('pricingDialog.monthly' as never)}
                </span>
              )}
            </div>
          </div>
          <Button
            variant={isCurrentPlan ? 'outline' : props.plan.buttonVariant}
            size="sm"
            className="shrink-0"
            onClick={handleClick}
            disabled={isCurrentPlan}
          >
            {isCurrentPlan
              ? isTrialing
                ? t('pricingDialog.trialPlan' as never)
                : t('pricingDialog.currentPlan' as never)
              : t('pricingDialog.contactUs' as never)}
          </Button>
        </div>
        <p className="text-sm text-text-secondary mt-2 line-clamp-2">
          {t(props.plan.descriptionKey as never)}
        </p>
        <Button
          variant="link"
          size="link"
          className="text-xs text-text-tertiary hover:text-text-secondary gap-1 mt-3"
          onClick={() => setShowFeatures(!showFeatures)}
        >
          <motion.span
            animate={{ rotate: showFeatures ? 180 : 0 }}
            transition={{ duration: 0.2 }}
            className="flex items-center"
          >
            <CaretDownIcon className="size-3.5" />
          </motion.span>
          {showFeatures
            ? t('pricingDialog.hideFeatures' as never)
            : t('pricingDialog.showFeatures' as never)}
        </Button>
        <AnimatePresence initial={false}>
          {showFeatures && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: 'easeInOut' }}
              className="overflow-hidden"
            >
              <div className="mt-3 pt-3 border-t border-border-default">
                {props.plan.featuresHeaderKey && (
                  <h3 className="font-medium text-sm text-text-primary mb-2">
                    {t(props.plan.featuresHeaderKey as never)}
                  </h3>
                )}
                <ul className="flex flex-col gap-2">
                  {props.plan.features.map((feature) => (
                    <PricingFeature
                      key={feature.textKey}
                      textKey={feature.textKey}
                      hasTooltip={feature.hasTooltip}
                      compact
                    />
                  ))}
                </ul>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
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
        disabled={isCurrentPlan}
      >
        {isCurrentPlan
          ? isTrialing
            ? t('pricingDialog.trialPlan' as never)
            : t('pricingDialog.currentPlan' as never)
          : t('pricingDialog.contactUs' as never)}
      </Button>
      <div className="flex flex-col gap-4 grow">
        {props.plan.featuresHeaderKey && (
          <h3 className="font-medium text-base text-text-primary">
            {t(props.plan.featuresHeaderKey as never)}
          </h3>
        )}
        <ul className="flex flex-col gap-3">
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

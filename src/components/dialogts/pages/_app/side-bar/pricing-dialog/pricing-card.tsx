import { useState } from 'react';
import { CaretDownIcon, StarIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { PricingFeature } from '@/components/dialogts/pages/_app/side-bar/pricing-dialog/pricing-feature';
import { Button } from '@/components/ui/button';
import type {
  PricingDialogHook,
  PricingPlan
} from '@/hooks/pages/_app/side-bar/pricing-dialog';
import { cn } from '@/utils/common/cn';
import { getCurrencySymbol } from '@/utils/common/currency';
import { openWhatsApp } from '@/utils/common/whatsapp';

interface PricingCardProps {
  plan: PricingPlan;
  pricingDialog: PricingDialogHook;
  compact?: boolean;
}

export function PricingCard(props: PricingCardProps) {
  const { t } = useTranslation();
  const [showFeatures, setShowFeatures] = useState(false);
  const handleClick = () => {
    if (!isCurrentPlan) {
      openWhatsApp();
    }
  };

  const isCurrentPlan = props.pricingDialog.currentPlanId === props.plan.id;
  const isTrialing = props.pricingDialog.isTrialing && isCurrentPlan;
  const compact = props.compact ?? false;
  const symbol = getCurrencySymbol();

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
                {symbol}
                {props.plan.price}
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
            disabled={isCurrentPlan}
          >
            {isCurrentPlan
              ? isTrialing
                ? t('pricingDialog.trialPlan')
                : t('pricingDialog.currentPlan')
              : t('pricingDialog.contactUs')}
          </Button>
        </div>
        <p className="text-sm text-text-secondary mt-2 line-clamp-2">
          {t(props.plan.descriptionKey)}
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
            ? t('pricingDialog.hideFeatures')
            : t('pricingDialog.showFeatures')}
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
                    {t(props.plan.featuresHeaderKey)}
                  </h3>
                )}
                <ul className="flex flex-col gap-2">
                  {props.plan.features.map((feature) => (
                    <PricingFeature
                      key={feature.textKey}
                      pricingFeature={{
                        textKey: feature.textKey,
                        hasTooltip: feature.hasTooltip,
                        compact: true
                      }}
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
          {t('pricingDialog.mostPopular')}
        </div>
      )}
      <div className="mb-6">
        <div className="flex items-center gap-1 mb-2">
          {props.plan.isPopular && !isCurrentPlan && (
            <StarIcon weight="duotone" className="size-7 text-primary" />
          )}
          <h2 className="text-xl font-medium text-text-primary">
            {t(props.plan.nameKey)}
          </h2>
        </div>
        <p className="text-base text-text-secondary leading-normal">
          {t(props.plan.descriptionKey)}
        </p>
      </div>
      <div className="mb-6">
        <div className="flex items-end gap-1">
          <span className="text-5xl font-medium tracking-tight text-text-primary">
            {symbol}
            {props.plan.price}
          </span>
          {props.plan.price > 0 && (
            <div className="flex flex-col mb-1.5 text-sm text-text-secondary leading-tight">
              <span>{t('pricingDialog.monthly')}</span>
            </div>
          )}
        </div>
        {props.plan.priceMonthly && (
          <div className="mt-2 text-base text-text-secondary">
            {symbol}
            {props.plan.priceMonthly} {t('pricingDialog.billedMonthly')}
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
            ? t('pricingDialog.trialPlan')
            : t('pricingDialog.currentPlan')
          : t('pricingDialog.contactUs')}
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

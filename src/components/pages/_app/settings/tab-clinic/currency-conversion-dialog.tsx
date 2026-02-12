import {
  ArrowsClockwiseIcon,
  CheckCircleIcon,
  LightningIcon,
  TrendUpIcon,
  WarningCircleIcon
} from '@phosphor-icons/react';
import { motion, useReducedMotion } from 'motion/react';
import { useTranslation } from 'react-i18next';

import { DialogWrapper } from '@/components/common';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCurrencyConversionDialog } from '@/hooks/pages/_app/settings/currency-conversion-dialog';
import type { CurrencyConversionSettingsHook } from '@/hooks/pages/_app/settings/currency-conversion-settings';

interface CurrencyConversionDialogProps {
  currencyConversion: CurrencyConversionSettingsHook;
}

const containerVariants = {
  hidden: { opacity: 0, y: 8 },
  show: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.22,
      ease: [0.22, 1, 0.36, 1] as const,
      staggerChildren: 0.06
    }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 10 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.2, ease: [0.22, 1, 0.36, 1] as const }
  }
};

export function CurrencyConversionDialog(props: CurrencyConversionDialogProps) {
  const { t } = useTranslation();
  const shouldReduceMotion = useReducedMotion();
  const currencyConversionDialog = useCurrencyConversionDialog({
    isOpen: props.currencyConversion.isDialogOpen,
    onClose: props.currencyConversion.handleCloseDialog,
    selectedCurrency: props.currencyConversion.selectedCurrency
  });

  const recommendationHintKey =
    currencyConversionDialog.selectedCurrency === 'USD'
      ? 'settings.clinic.currencyConversion.dialog.recommendationHintWithBuffer'
      : 'settings.clinic.currencyConversion.dialog.recommendationHintNoBuffer';

  return (
    <DialogWrapper
      open={props.currencyConversion.isDialogOpen}
      onOpenChange={currencyConversionDialog.handleOpenChange}
      title={t('settings.clinic.currencyConversion.dialog.title')}
      description={t('settings.clinic.currencyConversion.dialog.description')}
      icon={ArrowsClockwiseIcon}
      maxWidth="sm:max-w-xl"
      hideFooter
    >
      <motion.div
        className="px-6 pb-6 flex flex-col gap-4"
        variants={shouldReduceMotion ? undefined : containerVariants}
        initial={shouldReduceMotion ? false : 'hidden'}
        animate={shouldReduceMotion ? undefined : 'show'}
      >
        <motion.div
          className="relative overflow-hidden rounded-2xl border border-primary/15 bg-linear-to-br from-primary/10 via-background-surface to-secondary/35 p-4"
          variants={shouldReduceMotion ? undefined : itemVariants}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium uppercase tracking-wide text-primary">
                {t(
                  'settings.clinic.currencyConversion.dialog.suggestedPriceLabel'
                )}
              </span>
              <span className="text-2xl font-semibold tracking-tight text-text-primary">
                {currencyConversionDialog.formattedRecommendedAmount}
              </span>
            </div>
            <Badge
              variant="success"
              icon={<CheckCircleIcon weight="duotone" />}
              className="mt-0.5"
            >
              {t(
                `settings.clinic.currencyConversion.currencies.${currencyConversionDialog.selectedCurrency}`
              )}
            </Badge>
          </div>
          <p className="mt-3 text-xs text-text-secondary">
            {t(recommendationHintKey, { bufferPercent: 2 })}
          </p>
        </motion.div>
        <motion.div
          className="grid gap-3 sm:grid-cols-2"
          variants={shouldReduceMotion ? undefined : itemVariants}
        >
          <div className="rounded-xl border border-border-default bg-background-surface p-3.5">
            <label
              htmlFor="conversion-base-amount"
              className="text-xs font-medium text-text-secondary"
            >
              {t('settings.clinic.currencyConversion.dialog.baseAmountLabel')}
            </label>
            <Input
              id="conversion-base-amount"
              type="number"
              min={0}
              step={0.01}
              value={currencyConversionDialog.baseAmountInput}
              onChange={(event) =>
                currencyConversionDialog.handleBaseAmountChange(
                  event.target.value
                )
              }
              className="mt-2"
              aria-invalid={!currencyConversionDialog.isBaseAmountValid}
            />
            <p className="mt-2 text-xs text-text-tertiary">
              {t('settings.clinic.currencyConversion.dialog.baseAmountHint', {
                amount: currencyConversionDialog.formattedBaseAmount
              })}
            </p>
          </div>
          <div className="rounded-xl border border-border-default bg-background-surface p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-text-secondary">
                {t('settings.clinic.currencyConversion.dialog.liveRateLabel')}
              </span>
              {currencyConversionDialog.isLoadingRate && (
                <LoadingSpinner color="default" size="xxs" removePadding />
              )}
            </div>
            <p className="mt-2 text-lg font-semibold text-text-primary">
              1 ILS = {currencyConversionDialog.formattedRate}{' '}
              {currencyConversionDialog.selectedCurrency}
            </p>
            <div className="mt-2 flex items-center gap-2 text-xs text-text-tertiary">
              <ArrowsClockwiseIcon className="size-3.5 shrink-0" />
              {currencyConversionDialog.lastUpdatedLabel
                ? t('settings.clinic.currencyConversion.dialog.lastUpdatedAt', {
                    time: currencyConversionDialog.lastUpdatedLabel
                  })
                : t(
                    'settings.clinic.currencyConversion.dialog.liveRatePending'
                  )}
            </div>
            {currencyConversionDialog.isErrorRate && (
              <Button
                variant="link"
                size="link"
                className="mt-2 text-xs"
                onClick={currencyConversionDialog.handleRefetchRate}
              >
                {t('settings.clinic.currencyConversion.dialog.retry')}
              </Button>
            )}
          </div>
        </motion.div>
        {!currencyConversionDialog.isBaseAmountValid && (
          <motion.div variants={shouldReduceMotion ? undefined : itemVariants}>
            <Alert variant="warning">
              <WarningCircleIcon className="size-4 mt-0.5 shrink-0" />
              <div className="flex flex-col gap-1">
                <AlertTitle>
                  {t('settings.clinic.currencyConversion.dialog.invalidAmount')}
                </AlertTitle>
                <AlertDescription>
                  {t(
                    'settings.clinic.currencyConversion.dialog.invalidAmountDescription'
                  )}
                </AlertDescription>
              </div>
            </Alert>
          </motion.div>
        )}
        {currencyConversionDialog.isUsingFallbackRate && (
          <motion.div variants={shouldReduceMotion ? undefined : itemVariants}>
            <Alert variant="warning">
              <WarningCircleIcon className="size-4 mt-0.5 shrink-0" />
              <div className="flex flex-col gap-1">
                <AlertTitle>
                  {t('settings.clinic.currencyConversion.dialog.fallbackTitle')}
                </AlertTitle>
                <AlertDescription>
                  {t(
                    'settings.clinic.currencyConversion.dialog.fallbackDescription'
                  )}
                </AlertDescription>
              </div>
            </Alert>
          </motion.div>
        )}
        <motion.div
          className="grid gap-3 sm:grid-cols-2"
          variants={shouldReduceMotion ? undefined : itemVariants}
        >
          <div className="rounded-xl border border-border-default bg-background-base p-3.5">
            <span className="text-xs font-medium text-text-secondary">
              {t(
                'settings.clinic.currencyConversion.dialog.convertedPriceLabel'
              )}
            </span>
            <p className="mt-2 text-xl font-semibold text-text-primary">
              {currencyConversionDialog.formattedConvertedAmount}
            </p>
          </div>
          <div className="rounded-xl border border-border-default bg-background-base p-3.5">
            <span className="text-xs font-medium text-text-secondary inline-flex items-center gap-1.5">
              <TrendUpIcon className="size-3.5 text-success" weight="duotone" />
              {t('settings.clinic.currencyConversion.dialog.adjustmentLabel')}
            </span>
            <p className="mt-2 text-xl font-semibold text-text-primary">
              {currencyConversionDialog.formattedRecommendationDelta ?? '--'}
            </p>
            <p className="mt-1 text-xs text-text-tertiary inline-flex items-center gap-1.5">
              <LightningIcon className="size-3.5" weight="duotone" />
              {t('settings.clinic.currencyConversion.dialog.adjustmentHint')}
            </p>
          </div>
        </motion.div>
        <motion.div
          className="flex justify-end"
          variants={shouldReduceMotion ? undefined : itemVariants}
        >
          <Button
            variant="outline"
            onClick={props.currencyConversion.handleCloseDialog}
          >
            {t('settings.clinic.currencyConversion.dialog.doneAction')}
          </Button>
        </motion.div>
      </motion.div>
    </DialogWrapper>
  );
}

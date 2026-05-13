import { lazy, useEffect, useState } from 'react';
import { CaretRightIcon, LightningIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { DeferredLazyRender } from '@/components/common/deferred-lazy-render';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import type { UpgradeReminderHook } from '@/hooks/pages/_app/side-bar/upgrade-reminder';
import { cn } from '@/utils/common/cn';
import { scheduleAfterFirstPaint } from '@/utils/common/schedule-after-first-paint';

const cardAnimationVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
  exit: { opacity: 0 }
};

const LazySparklesCore = lazy(() =>
  import('@/components/ui/sparkles').then((module) => ({
    default: module.SparklesCore
  }))
);

const loadPricingDialogModule = () =>
  import('@/components/dialogts/common/pricing-dialog/pricing-dialog');

const LazyPricingDialog = lazy(() =>
  loadPricingDialogModule().then((module) => ({
    default: module.PricingDialog
  }))
);

interface UpgradeReminderProps {
  upgradeReminder: UpgradeReminderHook;
}

export function UpgradeReminder(props: UpgradeReminderProps) {
  const { t } = useTranslation();
  const {
    sidebar,
    shouldAnimateOnExpand,
    pricingDialog,
    subscription,
    sparkleColor,
    handleOpenPricing,
    shouldShow,
    showTrialInfo,
    showExpiredTrial,
    showNoSubscription,
    showCanceledNotice,
    trialDays,
    trialProgress
  } = props.upgradeReminder;
  const [isSparklesReady, setIsSparklesReady] = useState(false);

  useEffect(() => {
    return scheduleAfterFirstPaint(() => {
      setIsSparklesReady(true);
    });
  }, []);

  const pricingDialogContent = (
    <DeferredLazyRender
      isOpen={pricingDialog.open}
      keepMountedAfterOpen
      preloadAfterIdle
      preloadModule={loadPricingDialogModule}
      warmMountAfterIdle
    >
      <LazyPricingDialog pricingDialog={pricingDialog} />
    </DeferredLazyRender>
  );

  if (!shouldShow) {
    return pricingDialog.open ? pricingDialogContent : null;
  }

  const shouldRenderSparkles =
    isSparklesReady && (sidebar.isMobile || sidebar.isOpen);

  const cardContent = (
    <Card
      className={cn(
        'flex items-start px-4 gap-y-2 overflow-hidden group/upgrade bg-background-base relative cursor-pointer',
        sidebar.isMobile ? 'w-full' : 'w-64'
      )}
      onClick={handleOpenPricing}
    >
      <div className="absolute top-0 start-0 w-28 h-28 pointer-events-none opacity-60">
        <DeferredLazyRender isOpen={shouldRenderSparkles}>
          <LazySparklesCore
            id="upgrade-reminder-sparkles"
            background="transparent"
            minSize={0.5}
            maxSize={1.5}
            particleDensity={1200}
            className="w-full h-full"
            particleColor={sparkleColor}
            speed={2}
          />
        </DeferredLazyRender>
        <div className="absolute inset-0 bg-linear-to-bl from-transparent via-background-base/40 to-background-base pointer-events-none" />
      </div>
      <CardHeader className="flex gap-x-2 w-full">
        <LightningIcon
          className="size-7 transition-colors group-hover/upgrade:text-secondary-foreground"
          weight="duotone"
        />
      </CardHeader>
      <CardContent className="flex flex-col gap-y-3 w-full">
        {showTrialInfo && (
          <>
            <p className="text-md font-bold z-0">
              {t('sidebar.upgradeReminder.title')}
            </p>
            <Progress value={trialProgress} className="h-1.5" />
            <div className="text-text-secondary text-sm">
              <p>
                {t('sidebar.upgradeReminder.daysLeft', {
                  count: trialDays
                })}
              </p>
              <p>{t('sidebar.upgradeReminder.prompt')}</p>
            </div>
          </>
        )}
        {showExpiredTrial && (
          <>
            <p className="text-md font-bold z-0 text-warning">
              {t('sidebar.upgradeReminder.trialExpired')}
            </p>
            <div className="text-text-secondary text-sm">
              <p>{t('sidebar.upgradeReminder.trialExpiredPrompt')}</p>
            </div>
          </>
        )}
        {showNoSubscription && !subscription.isTrialing && (
          <>
            <p className="text-md font-bold z-0">
              {t('sidebar.upgradeReminder.noSubscription')}
            </p>
            <div className="text-text-secondary text-sm">
              <p className="relative">
                {t('sidebar.upgradeReminder.getStarted')}
              </p>
            </div>
          </>
        )}
        {showCanceledNotice && (
          <>
            <p className="text-md font-bold z-0 text-warning">
              {t('sidebar.upgradeReminder.canceledTitle')}
            </p>
            <div className="text-text-secondary text-sm">
              <p>{t('sidebar.upgradeReminder.canceledPrompt')}</p>
            </div>
          </>
        )}
        <Button
          variant="link"
          size="link"
          className="transition-colors group-hover/upgrade:text-secondary-foreground"
          suffixIcon={<CaretRightIcon className="size-4 rtl:rotate-180" />}
        >
          {t('sidebar.upgradeReminder.choosePlan')}
        </Button>
      </CardContent>
    </Card>
  );

  return (
    <>
      {sidebar.isMobile ? (
        <div className="shrink-0">{cardContent}</div>
      ) : (
        <AnimatePresence>
          {sidebar.isOpen && (
            <motion.div
              className="shrink-0"
              variants={cardAnimationVariants}
              initial={shouldAnimateOnExpand ? 'hidden' : false}
              animate="visible"
              exit="exit"
              transition={{ duration: 0.15, ease: 'easeOut' }}
            >
              {cardContent}
            </motion.div>
          )}
        </AnimatePresence>
      )}
      {pricingDialogContent}
    </>
  );
}

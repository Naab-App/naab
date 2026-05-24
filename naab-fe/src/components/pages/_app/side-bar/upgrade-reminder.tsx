import { CaretRightIcon, LightningIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { PricingDialog } from '@/components/dialogts/common/pricing-dialog/pricing-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { SparklesCore } from '@/components/ui/sparkles';
import type { UpgradeReminderHook } from '@/hooks/pages/_app/side-bar/upgrade-reminder';
import { cn } from '@/utils/common/cn';

const cardAnimationVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
  exit: { opacity: 0 }
};

interface UpgradeReminderProps {
  upgradeReminder: UpgradeReminderHook;
}

export function UpgradeReminder(props: UpgradeReminderProps) {
  const { t } = useTranslation();
  const upgradeReminder = props.upgradeReminder;
  const pricingDialogContent = (
    <PricingDialog pricingDialog={upgradeReminder.pricingDialog} />
  );

  if (!upgradeReminder.shouldShow) {
    return upgradeReminder.pricingDialog.open ? pricingDialogContent : null;
  }

  const shouldRenderSparkles =
    upgradeReminder.sidebar.isMobile || upgradeReminder.sidebar.isOpen;

  const cardContent = (
    <Card
      className={cn(
        'flex items-start px-4 gap-y-2 overflow-hidden group/upgrade bg-background-base relative cursor-pointer',
        upgradeReminder.sidebar.isMobile ? 'w-full' : 'w-64'
      )}
      onClick={upgradeReminder.handleOpenPricing}
    >
      <div className="absolute top-0 start-0 w-28 h-28 pointer-events-none opacity-60">
        {shouldRenderSparkles ? (
          <SparklesCore
            id="upgrade-reminder-sparkles"
            background="transparent"
            minSize={0.5}
            maxSize={1.5}
            particleDensity={1200}
            className="w-full h-full"
            particleColor={upgradeReminder.sparkleColor}
            speed={2}
          />
        ) : null}
        <div className="absolute inset-0 bg-linear-to-bl from-transparent via-background-base/40 to-background-base pointer-events-none" />
      </div>
      <CardHeader className="flex gap-x-2 w-full">
        <LightningIcon
          className="size-7 transition-colors group-hover/upgrade:text-secondary-foreground"
          weight="duotone"
        />
      </CardHeader>
      <CardContent className="flex flex-col gap-y-3 w-full">
        {upgradeReminder.showTrialInfo && (
          <>
            <p className="text-md font-bold z-0">
              {t('sidebar.upgradeReminder.title')}
            </p>
            <Progress
              value={upgradeReminder.trialProgress}
              className="h-1.5"
            />
            <div className="text-text-secondary text-sm">
              <p>
                {t('sidebar.upgradeReminder.daysLeft', {
                  count: upgradeReminder.trialDays
                })}
              </p>
              <p>{t('sidebar.upgradeReminder.prompt')}</p>
            </div>
          </>
        )}
        {upgradeReminder.showExpiredTrial && (
          <>
            <p className="text-md font-bold z-0 text-warning">
              {t('sidebar.upgradeReminder.trialExpired')}
            </p>
            <div className="text-text-secondary text-sm">
              <p>{t('sidebar.upgradeReminder.trialExpiredPrompt')}</p>
            </div>
          </>
        )}
        {upgradeReminder.showNoSubscription &&
          !upgradeReminder.subscription.isTrialing && (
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
        {upgradeReminder.showCanceledNotice && (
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
      {upgradeReminder.sidebar.isMobile ? (
        <div className="shrink-0">{cardContent}</div>
      ) : (
        <AnimatePresence>
          {upgradeReminder.sidebar.isOpen && (
            <motion.div
              className="shrink-0"
              variants={cardAnimationVariants}
              initial={
                upgradeReminder.shouldAnimateOnExpand ? 'hidden' : false
              }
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

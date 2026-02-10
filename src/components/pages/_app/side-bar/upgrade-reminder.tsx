import { Suspense, lazy, useEffect, useState } from 'react';

import { CaretRightIcon, LightningIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';

import { api } from '@/api';
import { PricingDialog } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { useBreakpoint } from '@/hooks/common';
import { usePricingDialog } from '@/hooks/common/pricing-dialog';
import { useSubscription } from '@/hooks/common/use-subscription';
import type { SidebarHook } from '@/hooks/pages/_app';

const cardAnimationVariants = {
  hidden: { opacity: 0, x: 16 },
  visible: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: 16 }
};

const SparklesCore = lazy(() =>
  import('@/components/ui/sparkles').then((m) => ({ default: m.SparklesCore }))
);

interface UpgradeReminderProps {
  sidebar: SidebarHook;
}

const TRIAL_DURATION_DAYS = 14;
const MIN_VIEWPORT_HEIGHT = 700;

function useShortViewportHeight(minHeight: number) {
  const [isShort, setIsShort] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.innerHeight < minHeight;
  });

  useEffect(() => {
    const handleResize = () => {
      setIsShort(window.innerHeight < minHeight);
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [minHeight]);

  return isShort;
}

function useSparkleColor() {
  const [color, setColor] = useState('');

  useEffect(() => {
    const sparkleColor = getComputedStyle(document.documentElement)
      .getPropertyValue('--text-secondary')
      .trim();
    setColor(sparkleColor);
  }, []);

  return color;
}

export function UpgradeReminder(props: UpgradeReminderProps) {
  const { t } = useTranslation();
  const { data: activeClinic, isLoading: isClinicLoading } =
    api.clinics.hooks.useGetActiveClinic();
  const organizationId = activeClinic?.id;
  const pricingDialog = usePricingDialog();
  const subscription = useSubscription(organizationId);
  const { isMobile } = useBreakpoint();
  const isShortViewport = useShortViewportHeight(MIN_VIEWPORT_HEIGHT);
  const sparkleColor = useSparkleColor();

  const handleOpenPricing = () => {
    pricingDialog.setOpen(true);
  };

  if (isClinicLoading || subscription.isLoading || !organizationId) {
    return null;
  }

  if (isMobile || isShortViewport) {
    return null;
  }

  if (subscription.isActive && !subscription.cancelAtPeriodEnd) {
    return null;
  }

  const trialDays = subscription.trialDaysRemaining ?? 0;
  const showTrialInfo = subscription.isTrialing && trialDays > 0;
  const showExpiredTrial = subscription.isTrialing && trialDays === 0;
  const showNoSubscription = !subscription.subscription;
  const showCanceledNotice = subscription.cancelAtPeriodEnd;

  const shouldShow =
    showTrialInfo ||
    showExpiredTrial ||
    showNoSubscription ||
    showCanceledNotice;

  if (!shouldShow) {
    return null;
  }

  const trialProgress = subscription.isTrialing
    ? (trialDays / TRIAL_DURATION_DAYS) * 100
    : 0;

  return (
    <>
      <AnimatePresence>
        {props.sidebar.isOpen && (
          <motion.div
            className="shrink-0 overflow-hidden mb-2"
            variants={cardAnimationVariants}
            initial={false}
            animate="visible"
            exit="exit"
            transition={{ duration: 0.3, ease: 'easeOut' }}
          >
            <Card
              className="flex items-start px-4 w-[255px] gap-y-2 overflow-hidden group/upgrade bg-background-base relative cursor-pointer"
              onClick={handleOpenPricing}
            >
              <div className="absolute top-0 start-0 w-28 h-28 pointer-events-none opacity-60">
                <Suspense fallback={null}>
                  <SparklesCore
                    id="upgrade-reminder-sparkles"
                    background="transparent"
                    minSize={0.5}
                    maxSize={1.5}
                    particleDensity={1200}
                    className="w-full h-full"
                    particleColor={sparkleColor}
                    speed={2}
                  />
                </Suspense>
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
                  suffixIcon={
                    <CaretRightIcon className="size-4 rtl:rotate-180" />
                  }
                >
                  {t('sidebar.upgradeReminder.choosePlan')}
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
      <PricingDialog pricingDialog={pricingDialog} />
    </>
  );
}

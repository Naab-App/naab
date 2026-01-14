import { Suspense, lazy } from 'react';

import { clinics } from '@/api/clinics';
import {
  CaretRightIcon,
  CheckCircleIcon,
  LightningIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { PricingDialog } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { usePricingDialog } from '@/hooks/common/pricing-dialog';
import { useSubscription } from '@/hooks/common/use-subscription';
import type { SidebarHook } from '@/hooks/pages/_app';
import { cn } from '@/utils/common';

const SparklesCore = lazy(() =>
  import('@/components/ui/sparkles').then((m) => ({ default: m.SparklesCore }))
);

interface UpgradeReminderProps {
  sidebar: SidebarHook;
}

const TRIAL_DURATION_DAYS = 14;
const PLAN_LABEL_KEYS = {
  starter: 'pricingDialog.plans.starter.name',
  professional: 'pricingDialog.plans.professional.name',
  enterprise: 'pricingDialog.plans.enterprise.name'
} as const;

export function UpgradeReminder(props: UpgradeReminderProps) {
  const { t } = useTranslation();
  const { data: activeClinic } = clinics.useGetActiveClinic();
  const organizationId = activeClinic?.id;
  const pricingDialog = usePricingDialog();
  const subscription = useSubscription(organizationId);

  const sparkleColor = getComputedStyle(document.documentElement)
    .getPropertyValue('--text-secondary')
    .trim();

  const handleOpenPricing = () => {
    pricingDialog.setOpen(true);
  };

  if (subscription.isLoading) {
    return (
      <div className="mt-auto overflow-hidden">
        <Skeleton className="h-40 mx-4 mb-4 rounded-xl" />
      </div>
    );
  }

  if (subscription.isActive && !subscription.cancelAtPeriodEnd) {
    const planLabelKey = subscription.plan
      ? PLAN_LABEL_KEYS[subscription.plan]
      : null;

    return (
      <div className="mt-auto overflow-hidden">
        <Card
          className={cn(
            'flex items-start px-4 min-w-[209px] gap-y-2 overflow-hidden bg-background-base relative transition-all duration-300',
            !props.sidebar.isOpen ? 'opacity-0 translate-x-4' : 'opacity-100'
          )}
        >
          <CardHeader className="flex gap-x-2 w-full">
            <CheckCircleIcon className="size-7 text-success" weight="duotone" />
          </CardHeader>
          <CardContent className="flex flex-col gap-y-2 w-full">
            <p className="text-md font-bold text-text-primary">
              {t('sidebar.upgradeReminder.activePlan')}
            </p>
            <p className="text-text-secondary text-sm">
              {planLabelKey ? t(planLabelKey) : ''}
            </p>
          </CardContent>
        </Card>
        <PricingDialog pricingDialog={pricingDialog} />
      </div>
    );
  }

  const trialDays = subscription.trialDaysRemaining ?? 0;
  const trialProgress = subscription.isTrialing
    ? (trialDays / TRIAL_DURATION_DAYS) * 100
    : 0;

  const showTrialInfo = subscription.isTrialing && trialDays > 0;
  const showExpiredTrial = subscription.isTrialing && trialDays === 0;
  const showNoSubscription = !subscription.subscription;
  const showCanceledNotice = subscription.cancelAtPeriodEnd;

  return (
    <div className="mt-auto overflow-hidden">
      <Card
        className={cn(
          'flex items-start px-4 min-w-[209px] gap-y-2 overflow-hidden group/upgrade bg-background-base relative transition-all duration-300 cursor-pointer',
          !props.sidebar.isOpen ? 'opacity-0 translate-x-4' : 'opacity-100'
        )}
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
              <p className="text-md font-bold">
                {t('sidebar.upgradeReminder.title')}
              </p>
              <Progress value={trialProgress} className="h-1.5" />
              <div className="text-text-secondary text-sm">
                <p>
                  {t('sidebar.upgradeReminder.daysLeft', { count: trialDays })}
                </p>
                <p>{t('sidebar.upgradeReminder.prompt')}</p>
              </div>
            </>
          )}
          {showExpiredTrial && (
            <>
              <p className="text-md font-bold text-warning">
                {t('sidebar.upgradeReminder.trialExpired')}
              </p>
              <div className="text-text-secondary text-sm">
                <p>{t('sidebar.upgradeReminder.trialExpiredPrompt')}</p>
              </div>
            </>
          )}
          {showNoSubscription && !subscription.isTrialing && (
            <>
              <p className="text-md font-bold">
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
              <p className="text-md font-bold text-warning">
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
      <PricingDialog pricingDialog={pricingDialog} />
    </div>
  );
}

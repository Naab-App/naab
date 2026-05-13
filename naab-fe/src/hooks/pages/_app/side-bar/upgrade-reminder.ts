import { useCallback, useEffect, useRef, useState } from 'react';
import { clinics as clinicHooks } from '@/lib/convex/data/clinics';
import { useSubscription } from '@/hooks/common/subscription';
import { usePricingDialog } from '@/hooks/pages/_app/side-bar/pricing-dialog';
import type { SidebarHook } from '@/hooks/pages/_app/sidebar';
import { subscribeToUpgradePricingDialogOpen } from '@/utils/core/upgrade-pricing-dialog';

const TRIAL_DURATION_DAYS = 14;
const MIN_VIEWPORT_HEIGHT = 500;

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

export type UpgradeReminderHook = ReturnType<typeof useUpgradeReminder>;

interface UpgradeReminderPropsHook {
  sidebar: SidebarHook;
}

export function useUpgradeReminder(props: UpgradeReminderPropsHook) {
  const activeClinicQuery = clinicHooks.useGetActiveClinicSelection();
  const activeClinic = activeClinicQuery.data;
  const isClinicLoading = activeClinicQuery.isPending;
  const organizationId = activeClinic?.id;
  const pricingDialog = usePricingDialog();
  const subscription = useSubscription(organizationId);
  const isShortViewport = useShortViewportHeight(MIN_VIEWPORT_HEIGHT);
  const sparkleColor = useSparkleColor();

  const handleOpenPricing = useCallback(() => {
    pricingDialog.setOpen(true);
  }, [pricingDialog.setOpen]);

  useEffect(() => {
    return subscribeToUpgradePricingDialogOpen(handleOpenPricing);
  }, [handleOpenPricing]);

  const shouldHide =
    isClinicLoading ||
    subscription.isLoading ||
    !organizationId ||
    isShortViewport ||
    (subscription.isActive && !subscription.cancelAtPeriodEnd);

  const trialDays = subscription.trialDaysRemaining ?? 0;
  const showTrialInfo = subscription.isTrialing && trialDays > 0;
  const showExpiredTrial = subscription.isTrialing && trialDays === 0;
  const showNoSubscription = !subscription.subscription;
  const showCanceledNotice = subscription.cancelAtPeriodEnd;

  const shouldShow =
    !shouldHide &&
    (showTrialInfo ||
      showExpiredTrial ||
      showNoSubscription ||
      showCanceledNotice);

  const trialProgress = subscription.isTrialing
    ? (trialDays / TRIAL_DURATION_DAYS) * 100
    : 0;

  const hasBeenCollapsedRef = useRef(false);
  const prevIsOpenRef = useRef(props.sidebar.isOpen);

  useEffect(() => {
    const isOpen = props.sidebar.isOpen;
    if (prevIsOpenRef.current && !isOpen) {
      hasBeenCollapsedRef.current = true;
    }
    prevIsOpenRef.current = isOpen;
  }, [props.sidebar.isOpen]);

  const shouldAnimateOnExpand =
    hasBeenCollapsedRef.current && props.sidebar.isOpen;

  return {
    sidebar: props.sidebar,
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
  };
}

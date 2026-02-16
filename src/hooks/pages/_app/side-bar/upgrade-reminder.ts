import { useEffect, useRef, useState } from 'react';
import { api } from '@/api';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import { useSubscription } from '@/hooks/common/use-subscription';
import { usePricingDialog } from '@/hooks/pages/_app/side-bar/pricing-dialog';
import type { SidebarHook } from '@/hooks/pages/_app/sidebar';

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

export type UpgradeReminderHook = ReturnType<typeof useUpgradeReminder>;

interface UseUpgradeReminderOptions {
  sidebar: SidebarHook;
}

export function useUpgradeReminder(options: UseUpgradeReminderOptions) {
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

  const shouldHide =
    isClinicLoading ||
    subscription.isLoading ||
    !organizationId ||
    isMobile ||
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
  const prevIsOpenRef = useRef(options.sidebar.isOpen);

  useEffect(() => {
    const isOpen = options.sidebar.isOpen;
    if (prevIsOpenRef.current && !isOpen) {
      hasBeenCollapsedRef.current = true;
    }
    prevIsOpenRef.current = isOpen;
  }, [options.sidebar.isOpen]);

  const shouldAnimateOnExpand =
    hasBeenCollapsedRef.current && options.sidebar.isOpen;

  return {
    sidebar: options.sidebar,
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

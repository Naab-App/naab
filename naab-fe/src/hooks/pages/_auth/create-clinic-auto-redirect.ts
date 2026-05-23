import { useEffect, useRef, useState } from 'react';
import type { AnyRouter } from '@tanstack/react-router';

interface UseCreateClinicAutoRedirectOptions {
  router: AnyRouter;
  isClinicsDataReady: boolean;
  hasActiveClinics: boolean;
  hasPendingInvitations: boolean;
  isSubmitting: boolean;
}

export function useCreateClinicAutoRedirect(
  options: UseCreateClinicAutoRedirectOptions
) {
  const [isNavigating, setIsNavigating] = useState(false);
  const hasSeenLoadedClinicListRef = useRef(false);
  const previousHasPendingInvitationsRef = useRef(false);
  const shouldGoToSelectClinic =
    !options.hasActiveClinics &&
    options.hasPendingInvitations &&
    !isNavigating &&
    !options.isSubmitting;

  useEffect(() => {
    if (!options.isClinicsDataReady) {
      return;
    }

    const hasSeenLoadedClinicList = hasSeenLoadedClinicListRef.current;
    const hadPendingInvitations = previousHasPendingInvitationsRef.current;

    hasSeenLoadedClinicListRef.current = true;
    previousHasPendingInvitationsRef.current =
      options.hasPendingInvitations;

    if (
      !hasSeenLoadedClinicList ||
      hadPendingInvitations ||
      !shouldGoToSelectClinic
    ) {
      return;
    }

    let isCancelled = false;

    setIsNavigating(true);
    void options.router
      .navigate({ to: '/select-clinic', replace: true })
      .catch(() => {
        if (!isCancelled) {
          setIsNavigating(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [
    options.hasPendingInvitations,
    options.isClinicsDataReady,
    options.router,
    shouldGoToSelectClinic
  ]);

  return { isNavigating, setIsNavigating };
}

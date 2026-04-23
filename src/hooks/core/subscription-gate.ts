import { useEffect } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { getRouterInstance } from '@/lib/router';
import { useRouter, useRouterState } from '@tanstack/react-router';
import { useQuery as useConvexQuery } from 'convex/react';
import { useAuthStore } from '@/stores/auth';
import { useConnectionStore } from '@/stores/connection';
import { useSubscriptionGateStore } from '@/stores/subscription-gate';
import { getSubscriptionBlockerReason } from '@/utils/common/subscription-access';

function isAppRoute(routeId: string): boolean {
  return routeId === '/_app' || routeId.startsWith('/_app/');
}

export function useSubscriptionGate() {
  const connectionIssue = useConnectionStore((state) => state.issue);
  const clearBlock = useSubscriptionGateStore((state) => state.clearBlock);
  const setBlock = useSubscriptionGateStore((state) => state.setBlock);
  const isLoggingOut = useAuthStore((state) => state.isLoggingOut);
  const contextRouter = useRouter({ warn: false });
  const router = getRouterInstance() ?? contextRouter;
  const isProtectedAppRoute = useRouterState({
    router: router ?? undefined,
    select: (state) => state.matches.some((match) => isAppRoute(match.routeId))
  });
  const gateAllowed =
    isProtectedAppRoute && !isLoggingOut && connectionIssue === null;
  const activeClinic = useConvexQuery(
    convexApi.clinics.getActive,
    gateAllowed ? {} : 'skip'
  );
  const subscriptionInfo = useConvexQuery(
    convexApi.subscriptions.getForActiveClinic,
    gateAllowed ? {} : 'skip'
  );
  const activeClinicId =
    activeClinic === undefined ? null : (activeClinic?.id ?? null);
  useEffect(() => {
    if (!gateAllowed) {
      clearBlock();

      return;
    }
    if (activeClinic === undefined || subscriptionInfo === undefined) {
      return;
    }
    if (!activeClinicId) {
      clearBlock();

      return;
    }
    const reason = getSubscriptionBlockerReason(subscriptionInfo);
    if (reason) {
      setBlock({
        organizationId: activeClinicId,
        reason
      });

      return;
    }
    clearBlock();
  }, [activeClinic, activeClinicId, clearBlock, gateAllowed, setBlock, subscriptionInfo]);
}

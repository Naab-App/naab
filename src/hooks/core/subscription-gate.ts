import { useEffect, useRef } from 'react';
import { clinicSetup } from '@/api/clinic-setup';
import { api } from '@/api';
import { convexAuthSessionQueryOptions } from '@/lib/convex/auth-session';
import { api as convexApi } from '@/lib/convex/api';
import { getRouterInstance } from '@/lib/router';
import { useQuery as useConvexQuery } from 'convex/react';
import { useQuery } from '@tanstack/react-query';
import { useRouter, useRouterState } from '@tanstack/react-router';
import { useAuthStore } from '@/stores/auth';
import { useConnectionStore } from '@/stores/connection';
import { useSubscriptionGateStore } from '@/stores/subscription-gate';
import { getSubscriptionBlockerReason } from '@/utils/common/subscription-access';

function isAppRoute(routeId: string): boolean {
  return routeId === '/_app' || routeId.startsWith('/_app/');
}

function shouldRefreshSubscription(searchParams: URLSearchParams): boolean {
  return (
    searchParams.has('subscription') || searchParams.get('billing') === 'portal'
  );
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
  const locationSearch = useRouterState({
    router: router ?? undefined,
    select: (state) => state.location.searchStr
  });
  const convexSessionQuery = useQuery({
    ...convexAuthSessionQueryOptions(),
    enabled: isProtectedAppRoute && !isLoggingOut
  });
  const hasConvexSession = convexSessionQuery.data?.isAuthenticated === true;

  const { data: session } = api.auth.hooks.useGetSession({
    enabled: isProtectedAppRoute && !isLoggingOut
  });

  const activeOrganizationId = (
    session?.data?.session as
      | { activeOrganizationId?: string | null }
      | undefined
  )?.activeOrganizationId;
  const convexActiveClinicQuery = clinicSetup.hooks.useGetActiveClinic({
    enabled: isProtectedAppRoute && !isLoggingOut && hasConvexSession
  });

  const { data: activeClinic } = api.clinics.hooks.useGetActiveClinic({
    enabled: isProtectedAppRoute && !isLoggingOut && !!activeOrganizationId
  });

  const subscriptionInfo = api.subscriptions.hooks.useSubscriptionInfo(
    activeClinic?.id,
    {
      enabled:
        isProtectedAppRoute &&
        !isLoggingOut &&
        connectionIssue === null &&
        !!activeClinic?.id,
      retry: false
    }
  );
  const convexActiveClinicId = convexActiveClinicQuery.data?.id;
  const convexSubscriptionInfo = useConvexQuery(
    convexApi.subscriptions.getForClinic,
    isProtectedAppRoute &&
      !isLoggingOut &&
      connectionIssue === null &&
      !!convexActiveClinicId
      ? { clinicId: convexActiveClinicId }
      : 'skip'
  );
  const shouldUseConvexSubscriptionGate = Boolean(
    hasConvexSession && convexActiveClinicId
  );
  const effectiveActiveClinicId =
    convexActiveClinicId ?? activeClinic?.id ?? null;
  const effectiveSubscriptionInfo = shouldUseConvexSubscriptionGate
    ? (convexSubscriptionInfo ?? null)
    : subscriptionInfo.data;

  const previousConnectionIssueRef = useRef(connectionIssue);
  const previousSearchRef = useRef(locationSearch);

  useEffect(() => {
    if (
      !isProtectedAppRoute ||
      isLoggingOut ||
      connectionIssue !== null ||
      !effectiveActiveClinicId
    ) {
      clearBlock();

      return;
    }

    const reason = getSubscriptionBlockerReason(effectiveSubscriptionInfo);

    if (reason) {
      setBlock({
        organizationId: effectiveActiveClinicId,
        reason
      });

      return;
    }

    clearBlock();
  }, [
    clearBlock,
    connectionIssue,
    effectiveActiveClinicId,
    effectiveSubscriptionInfo,
    isLoggingOut,
    isProtectedAppRoute,
    setBlock
  ]);

  useEffect(() => {
    if (shouldUseConvexSubscriptionGate) {
      return;
    }

    const hadConnectionIssue = previousConnectionIssueRef.current !== null;
    previousConnectionIssueRef.current = connectionIssue;

    if (
      !hadConnectionIssue ||
      !isProtectedAppRoute ||
      connectionIssue !== null ||
      !activeClinic?.id
    ) {
      return;
    }

    void subscriptionInfo.refetch();
  }, [
    activeClinic?.id,
    connectionIssue,
    isProtectedAppRoute,
    shouldUseConvexSubscriptionGate,
    subscriptionInfo.refetch
  ]);

  useEffect(() => {
    if (shouldUseConvexSubscriptionGate) {
      return;
    }

    const previousSearch = previousSearchRef.current;
    previousSearchRef.current = locationSearch;

    if (
      !isProtectedAppRoute ||
      connectionIssue !== null ||
      !activeClinic?.id ||
      previousSearch === locationSearch
    ) {
      return;
    }

    const currentParams = new URLSearchParams(locationSearch);
    if (!shouldRefreshSubscription(currentParams)) {
      return;
    }

    void subscriptionInfo.refetch();
  }, [
    activeClinic?.id,
    connectionIssue,
    isProtectedAppRoute,
    locationSearch,
    shouldUseConvexSubscriptionGate,
    subscriptionInfo.refetch
  ]);
}

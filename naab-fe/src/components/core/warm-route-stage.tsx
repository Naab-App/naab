import { Suspense, lazy, memo } from 'react';
import { useRouterState } from '@tanstack/react-router';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import {
  type LayoutWarmRoutePath,
  getLayoutWarmRoutePath,
  loadReservationsWarmRoute
} from '@/utils/core/route-layout-warmup';

interface WarmRouteStageProps {
  enabled: boolean;
}

interface WarmRoutePanelProps {
  children: React.ReactNode;
}

const RESERVATIONS_WARM_ROUTE_PATH: LayoutWarmRoutePath = '/reservations';

const ReservationsWarmRoutePage = lazy(() =>
  loadReservationsWarmRoute().then((module) => ({
    default: module.ReservationsPage
  }))
);

function WarmRoutePending() {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <LoadingSpinner size="sm" color="primary" removePadding />
    </div>
  );
}

function WarmRoutePanel(props: WarmRoutePanelProps) {
  return (
    <div
      className="absolute inset-0 flex min-h-0 min-w-0 flex-col bg-background-base"
      data-route-layout-warm-path={RESERVATIONS_WARM_ROUTE_PATH}
      data-route-layout-warm-state="active"
    >
      {props.children}
    </div>
  );
}

function WarmRouteStageComponent(props: WarmRouteStageProps) {
  const activeWarmRoutePath = useRouterState({
    select: (state) => getLayoutWarmRoutePath(state.location.pathname)
  });

  if (!props.enabled || activeWarmRoutePath !== RESERVATIONS_WARM_ROUTE_PATH) {
    return null;
  }

  return (
    <WarmRoutePanel>
      <Suspense fallback={<WarmRoutePending />}>
        <ReservationsWarmRoutePage />
      </Suspense>
    </WarmRoutePanel>
  );
}

export const WarmRouteStage = memo(WarmRouteStageComponent);

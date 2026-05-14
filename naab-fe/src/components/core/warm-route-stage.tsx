import {
  type CSSProperties,
  Suspense,
  lazy,
  memo,
  useEffect,
  useRef,
  useState
} from 'react';
import { useRouterState } from '@tanstack/react-router';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { cn } from '@/utils/common/cn';
import {
  type LayoutWarmRoutePath,
  getLayoutWarmRoutePath,
  loadReservationsWarmRoute,
  requestRouteLayoutWarmup,
  subscribeRouteLayoutWarmupRequests
} from '@/utils/core/route-layout-warmup';

type IdleCapableWindow = Window &
  typeof globalThis & {
    cancelIdleCallback?: (handle: number) => void;
    requestIdleCallback?: (
      callback: () => void,
      options?: { timeout?: number }
    ) => number;
  };

type NavigatorWithConnection = Navigator & {
  connection?: {
    effectiveType?: string;
    saveData?: boolean;
  };
  deviceMemory?: number;
};

interface WarmRouteStageProps {
  enabled: boolean;
}

interface WarmRoutePanelProps {
  isActive: boolean;
  children: React.ReactNode;
}

const RESERVATIONS_WARM_ROUTE_PATH: LayoutWarmRoutePath = '/reservations';
const ROUTE_LAYOUT_WARMUP_IDLE_TIMEOUT_MS = 7_000;
const ROUTE_LAYOUT_WARMUP_FALLBACK_DELAY_MS = 2_000;
const MIN_IDLE_WARMUP_DEVICE_MEMORY_GB = 3;
const WARM_PANEL_STYLE: CSSProperties = { contain: 'layout paint style' };

const ReservationsWarmRoutePage = lazy(() =>
  loadReservationsWarmRoute().then((module) => ({
    default: module.ReservationsPage
  }))
);

function isDocumentVisible(): boolean {
  return (
    typeof document === 'undefined' || document.visibilityState === 'visible'
  );
}

function isIdleLayoutWarmupAllowed(): boolean {
  if (typeof navigator === 'undefined') {
    return true;
  }

  const warmupNavigator = navigator as NavigatorWithConnection;
  const connection = warmupNavigator.connection;
  const deviceMemory = warmupNavigator.deviceMemory;

  if (
    connection?.saveData === true ||
    connection?.effectiveType === 'slow-2g' ||
    connection?.effectiveType === '2g'
  ) {
    return false;
  }

  return (
    typeof deviceMemory !== 'number' ||
    deviceMemory >= MIN_IDLE_WARMUP_DEVICE_MEMORY_GB
  );
}

function scheduleIdleLayoutWarmup(callback: () => void): () => void {
  const idleWindow = window as IdleCapableWindow;

  if (typeof idleWindow.requestIdleCallback === 'function') {
    const handle = idleWindow.requestIdleCallback(callback, {
      timeout: ROUTE_LAYOUT_WARMUP_IDLE_TIMEOUT_MS
    });

    return () => idleWindow.cancelIdleCallback?.(handle);
  }

  const timeoutId = window.setTimeout(
    callback,
    ROUTE_LAYOUT_WARMUP_FALLBACK_DELAY_MS
  );

  return () => window.clearTimeout(timeoutId);
}

function WarmRoutePending() {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <LoadingSpinner size="sm" color="primary" removePadding />
    </div>
  );
}

function WarmRoutePanel(props: WarmRoutePanelProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = panelRef.current as
      | (HTMLDivElement & { inert?: boolean })
      | null;
    if (!element) {
      return;
    }

    element.inert = !props.isActive;
  }, [props.isActive]);

  return (
    <div
      ref={panelRef}
      aria-hidden={props.isActive ? undefined : true}
      className={cn(
        'absolute inset-0 flex min-h-0 min-w-0 flex-col bg-background-base',
        props.isActive
          ? 'visible pointer-events-auto'
          : 'invisible pointer-events-none select-none'
      )}
      data-route-layout-warm-path={RESERVATIONS_WARM_ROUTE_PATH}
      data-route-layout-warm-state={props.isActive ? 'active' : 'warm'}
      style={props.isActive ? undefined : WARM_PANEL_STYLE}
    >
      {props.children}
    </div>
  );
}

function WarmRouteStageComponent(props: WarmRouteStageProps) {
  const activeWarmRoutePath = useRouterState({
    select: (state) => getLayoutWarmRoutePath(state.location.pathname)
  });
  const [requestedWarmRoutePath, setRequestedWarmRoutePath] =
    useState<LayoutWarmRoutePath | null>(() => activeWarmRoutePath);

  useEffect(() => {
    if (!props.enabled) {
      setRequestedWarmRoutePath(null);

      return;
    }

    if (activeWarmRoutePath) {
      setRequestedWarmRoutePath(activeWarmRoutePath);
    }
  }, [activeWarmRoutePath, props.enabled]);

  useEffect(() => {
    if (!props.enabled) {
      return;
    }

    return subscribeRouteLayoutWarmupRequests((path) => {
      setRequestedWarmRoutePath(path);
    });
  }, [props.enabled]);

  useEffect(() => {
    if (
      !props.enabled ||
      activeWarmRoutePath ||
      requestedWarmRoutePath ||
      typeof window === 'undefined'
    ) {
      return;
    }

    return scheduleIdleLayoutWarmup(() => {
      if (!isDocumentVisible() || !isIdleLayoutWarmupAllowed()) {
        return;
      }

      requestRouteLayoutWarmup(RESERVATIONS_WARM_ROUTE_PATH);
      setRequestedWarmRoutePath(RESERVATIONS_WARM_ROUTE_PATH);
    });
  }, [activeWarmRoutePath, props.enabled, requestedWarmRoutePath]);

  const renderedWarmRoutePath = activeWarmRoutePath ?? requestedWarmRoutePath;
  if (renderedWarmRoutePath !== RESERVATIONS_WARM_ROUTE_PATH) {
    return null;
  }

  const isActive = activeWarmRoutePath === RESERVATIONS_WARM_ROUTE_PATH;

  return (
    <WarmRoutePanel isActive={isActive}>
      <Suspense fallback={isActive ? <WarmRoutePending /> : null}>
        <ReservationsWarmRoutePage />
      </Suspense>
    </WarmRoutePanel>
  );
}

export const WarmRouteStage = memo(WarmRouteStageComponent);

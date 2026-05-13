import {
  convexQueryClient,
  queryClient,
  refreshConvexClientAuthFromStoredTokens
} from '@/lib/convex/client';
import { onlineManager } from '@tanstack/react-query';

export const APP_RESUME_RECOVERY_EVENT = 'naab:app-resume-recovery';

type AppResumeRecoveryReason =
  | 'offline-cache-restore'
  | 'long-idle'
  | 'pageshow'
  | 'online';

interface AppResumeRecoveryOptions {
  force?: boolean;
  refetchActive?: boolean;
}

interface AppResumeRecoveryEventDetail {
  reason: AppResumeRecoveryReason;
  recoveredAt: number;
}

const LONG_IDLE_RECOVERY_THRESHOLD_MS = 1000 * 60 * 10;
const RECOVERY_COOLDOWN_MS = 10_000;

let lastHiddenAt = Date.now();
let lastRecoveryAt = 0;

function isBrowserOnline(): boolean {
  return typeof navigator === 'undefined' ? true : navigator.onLine;
}

function isVisibleDocument(): boolean {
  return (
    typeof document === 'undefined' || document.visibilityState === 'visible'
  );
}

function isRefreshableConvexQueryKey(queryKey: readonly unknown[]): boolean {
  const queryType = queryKey[0];

  return (
    (queryType === 'convexQuery' || queryType === 'convexAction') &&
    queryKey[2] !== 'skip'
  );
}

function notifyResumeRecovery(detail: AppResumeRecoveryEventDetail): void {
  window.dispatchEvent(
    new CustomEvent<AppResumeRecoveryEventDetail>(APP_RESUME_RECOVERY_EVENT, {
      detail
    })
  );
}

function flushConvexLocalResults(): void {
  try {
    convexQueryClient?.onUpdate();
  } catch {
    void 0;
  }
}

export function recoverAppAfterResume(
  reason: AppResumeRecoveryReason,
  options: AppResumeRecoveryOptions = {}
): void {
  if (typeof window === 'undefined') {
    return;
  }

  const now = Date.now();
  if (!options.force && now - lastRecoveryAt < RECOVERY_COOLDOWN_MS) {
    return;
  }

  lastRecoveryAt = now;
  onlineManager.setOnline(isBrowserOnline());
  refreshConvexClientAuthFromStoredTokens();
  flushConvexLocalResults();

  void queryClient
    .invalidateQueries({
      predicate: (query) => isRefreshableConvexQueryKey(query.queryKey),
      refetchType: options.refetchActive === false ? 'none' : 'active'
    })
    .catch(() => undefined);

  notifyResumeRecovery({ reason, recoveredAt: now });
}

export function startAppResumeRecovery(): () => void {
  if (typeof window === 'undefined') {
    return () => undefined;
  }

  const markHidden = () => {
    if (document.visibilityState === 'hidden') {
      lastHiddenAt = Date.now();
    }
  };

  const recoverIfLongIdle = () => {
    if (!isVisibleDocument() || !isBrowserOnline()) {
      return;
    }

    const idleMs = Date.now() - lastHiddenAt;
    if (idleMs >= LONG_IDLE_RECOVERY_THRESHOLD_MS) {
      recoverAppAfterResume('long-idle');
    }
  };

  const handleVisibilityChange = () => {
    if (document.visibilityState === 'hidden') {
      markHidden();

      return;
    }

    recoverIfLongIdle();
  };

  const handlePageShow = (event: PageTransitionEvent) => {
    if (event.persisted) {
      recoverAppAfterResume('pageshow', { force: true });

      return;
    }

    recoverIfLongIdle();
  };

  const handleOnline = () => {
    if (isVisibleDocument()) {
      recoverAppAfterResume('online', { force: true });
    }
  };

  if (document.visibilityState === 'hidden') {
    lastHiddenAt = Date.now();
  }

  document.addEventListener('visibilitychange', handleVisibilityChange);
  window.addEventListener('pagehide', markHidden);
  window.addEventListener('pageshow', handlePageShow);
  window.addEventListener('online', handleOnline);

  return () => {
    document.removeEventListener('visibilitychange', handleVisibilityChange);
    window.removeEventListener('pagehide', markHidden);
    window.removeEventListener('pageshow', handlePageShow);
    window.removeEventListener('online', handleOnline);
  };
}

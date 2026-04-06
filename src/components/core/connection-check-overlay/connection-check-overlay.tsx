import { useEffect, useRef } from 'react';
import { getRouterInstance } from '@/lib/router';
import { AnimatePresence } from 'motion/react';
import { BlockingOverlayShell } from '@/components/core/connection-check-overlay/blocking-overlay-shell';
import { ConnectionCheckContent } from '@/components/core/connection-check-overlay/connection-check-content';
import { useOnlineStatus } from '@/hooks/core/use-online-status';
import { useRateLimitHealthPoll } from '@/hooks/core/use-rate-limit-health-poll';
import { useConnectionStore } from '@/stores/connection';

export function ConnectionCheckOverlay() {
  useOnlineStatus();
  useRateLimitHealthPoll();
  const connectionIssue = useConnectionStore((state) => state.issue);
  const prevIssueRef = useRef(connectionIssue);

  useEffect(() => {
    const wasBlocked = prevIssueRef.current !== null;
    const isNowClear = connectionIssue === null;

    prevIssueRef.current = connectionIssue;

    if (wasBlocked && isNowClear) {
      getRouterInstance()?.invalidate();
    }
  }, [connectionIssue]);

  return (
    <AnimatePresence>
      {connectionIssue && (
        <BlockingOverlayShell>
          <ConnectionCheckContent issue={connectionIssue} />
        </BlockingOverlayShell>
      )}
    </AnimatePresence>
  );
}

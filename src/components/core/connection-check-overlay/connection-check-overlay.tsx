import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { QuickActions } from '@/components/common/quick-actions/quick-actions';
import { ConnectionCheckContent } from '@/components/core/connection-check-overlay/connection-check-content';
import { useOnlineStatus } from '@/hooks/core/use-online-status';
import { useRateLimitHealthPoll } from '@/hooks/core/use-rate-limit-health-poll';
import { getRouterInstance } from '@/lib/router';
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
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-100 flex items-center justify-center bg-background-base"
        >
          <QuickActions />
          <ConnectionCheckContent issue={connectionIssue} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

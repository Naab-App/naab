import { AnimatePresence, motion } from 'framer-motion';

import { QuickActions } from '@/components/common';
import { useOnlineStatus } from '@/hooks/core/use-online-status';
import { useConnectionStore } from '@/stores/connection';

import { ConnectionCheckContent } from './connection-check-content';

export function ConnectionCheckOverlay() {
  useOnlineStatus();
  const connectionIssue = useConnectionStore((state) => state.issue);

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

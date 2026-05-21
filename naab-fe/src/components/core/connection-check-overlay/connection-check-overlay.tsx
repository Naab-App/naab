import { useEffect, useRef } from 'react';
import { useRouter } from '@tanstack/react-router';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import {
  useConnectionIssue,
  useOnlineStatus
} from '@/hooks/core/online-status';

function OfflineStatusBanner() {
  const { t } = useTranslation();

  return (
    <div className="rounded-lg border border-border-default bg-background-elevated px-4 py-3 shadow-md">
      <p className="text-sm font-medium text-text-primary">
        {t('common.offline.title')}
      </p>
      <p className="mt-1 text-xs leading-relaxed text-text-secondary">
        {t('common.offline.description')}
      </p>
    </div>
  );
}

export function ConnectionCheckOverlay() {
  useOnlineStatus();
  const router = useRouter();
  const connectionIssue = useConnectionIssue();
  const prevIssueRef = useRef(connectionIssue);

  useEffect(() => {
    const wasOffline = prevIssueRef.current !== null;
    const isNowOnline = connectionIssue === null;

    prevIssueRef.current = connectionIssue;

    if (wasOffline && isNowOnline) {
      void router.invalidate();
    }
  }, [connectionIssue, router]);

  return (
    <AnimatePresence>
      {connectionIssue && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2 }}
          className="pointer-events-none fixed inset-x-0 top-0 z-100 flex justify-center px-4 pt-[max(0.75rem,env(safe-area-inset-top))]"
        >
          <div className="pointer-events-auto w-full max-w-lg">
            <OfflineStatusBanner />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

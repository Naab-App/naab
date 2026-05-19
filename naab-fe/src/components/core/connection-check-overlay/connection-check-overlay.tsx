import { useEffect, useRef } from 'react';
import { useRouter } from '@tanstack/react-router';
import { AnimatePresence } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { BlockingOverlayCard } from '@/components/core/connection-check-overlay/blocking-overlay-card';
import { BlockingOverlayShell } from '@/components/core/connection-check-overlay/blocking-overlay-shell';
import { ConnectionCheckIcon } from '@/components/core/connection-check-overlay/connection-check-icon';
import {
  useConnectionIssue,
  useOnlineStatus
} from '@/hooks/core/online-status';

function ConnectionCheckContent() {
  const { t } = useTranslation();

  return (
    <BlockingOverlayCard>
      <div className="flex flex-col items-center px-8 py-10 text-center">
        <ConnectionCheckIcon />
        <h2 className="text-xl font-semibold text-text-primary">
          {t('common.offline.title')}
        </h2>
        <p className="mt-3 max-w-xs text-sm leading-relaxed text-text-secondary text-center">
          {t('common.offline.description')}
        </p>
      </div>
    </BlockingOverlayCard>
  );
}

export function ConnectionCheckOverlay() {
  useOnlineStatus();
  const router = useRouter();
  const connectionIssue = useConnectionIssue();
  const prevIssueRef = useRef(connectionIssue);

  useEffect(() => {
    const wasBlocked = prevIssueRef.current !== null;
    const isNowClear = connectionIssue === null;

    prevIssueRef.current = connectionIssue;

    if (wasBlocked && isNowClear) {
      void router.invalidate();
    }
  }, [connectionIssue, router]);

  return (
    <AnimatePresence>
      {connectionIssue && (
        <BlockingOverlayShell>
          <ConnectionCheckContent />
        </BlockingOverlayShell>
      )}
    </AnimatePresence>
  );
}

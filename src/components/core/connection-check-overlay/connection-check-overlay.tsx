import { useEffect, useRef } from 'react';
import { getRouterInstance } from '@/lib/routing/router';
import { AnimatePresence } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { BlockingOverlayCard } from '@/components/core/connection-check-overlay/blocking-overlay-card';
import { BlockingOverlayShell } from '@/components/core/connection-check-overlay/blocking-overlay-shell';
import { ConnectionCheckIcon } from '@/components/core/connection-check-overlay/connection-check-icon';
import { OfflineModeBanner } from '@/components/core/connection-check-overlay/offline-mode-banner';
import {
  useConnectionIssue,
  useOnlineStatus
} from '@/hooks/core/online-status';
import type { ConnectionIssue } from '@/stores/connection';

function getTranslationKey(issue: NonNullable<ConnectionIssue>) {
  return issue === 'rate-limited'
    ? 'common.rateLimited'
    : issue === 'backend-down'
      ? 'common.backendDown'
      : 'common.offline';
}

function ConnectionCheckContent(props: {
  issue: NonNullable<ConnectionIssue>;
}) {
  const { t } = useTranslation();
  const translationKey = getTranslationKey(props.issue);

  return (
    <BlockingOverlayCard>
      <div className="flex flex-col items-center px-8 py-10 text-center">
        <ConnectionCheckIcon issue={props.issue} />
        <h2 className="text-xl font-semibold text-text-primary">
          {t(`${translationKey}.title`)}
        </h2>
        <p className="mt-3 max-w-xs text-sm leading-relaxed text-text-secondary text-center">
          {t(`${translationKey}.description`)}
        </p>
      </div>
    </BlockingOverlayCard>
  );
}

export function ConnectionCheckOverlay() {
  useOnlineStatus();
  const connectionIssue = useConnectionIssue();
  const prevIssueRef = useRef(connectionIssue);
  const blockingIssue =
    connectionIssue && connectionIssue !== 'offline' ? connectionIssue : null;

  useEffect(() => {
    const wasBlocked = prevIssueRef.current !== null;
    const isNowClear = connectionIssue === null;

    prevIssueRef.current = connectionIssue;

    if (wasBlocked && isNowClear) {
      getRouterInstance()?.invalidate();
    }
  }, [connectionIssue]);

  return (
    <>
      <AnimatePresence>
        {connectionIssue === 'offline' && <OfflineModeBanner />}
      </AnimatePresence>
      <AnimatePresence>
        {blockingIssue && (
          <BlockingOverlayShell>
            <ConnectionCheckContent issue={blockingIssue} />
          </BlockingOverlayShell>
        )}
      </AnimatePresence>
    </>
  );
}

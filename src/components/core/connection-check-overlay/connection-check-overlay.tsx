import { useEffect, useRef } from 'react';
import { getRouterInstance } from '@/lib/router';
import { GearIcon, WifiSlashIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { BlockingOverlayCard } from '@/components/core/connection-check-overlay/blocking-overlay-card';
import { BlockingOverlayShell } from '@/components/core/connection-check-overlay/blocking-overlay-shell';
import { useOnlineStatus } from '@/hooks/core/online-status';
import { useConnectionStore } from '@/stores/connection';

const GEAR_ANIMATION = {
  animate: {
    rotate: 360
  },
  transition: {
    duration: 4,
    repeat: Infinity,
    ease: 'linear' as const
  }
};

function ConnectionCheckIcon() {
  return (
    <div className="relative mb-6">
      <div className="flex size-20 items-center justify-center rounded-full bg-linear-to-br from-primary/20 to-primary/5 ring-4 ring-primary/10">
        <WifiSlashIcon className="size-10 text-primary" weight="duotone" />
      </div>
      <motion.div
        className="absolute -bottom-1 -end-1 flex size-8 items-center justify-center rounded-full bg-background-elevated ring-2 ring-background-base"
        {...GEAR_ANIMATION}
      >
        <GearIcon className="size-5 text-text-tertiary" weight="fill" />
      </motion.div>
    </div>
  );
}

function ConnectionCheckContent() {
  const { t } = useTranslation();
  const translationKey = 'common.offline' as const;

  return (
    <BlockingOverlayCard>
      <div className="flex flex-col items-center px-8 py-10 text-center">
        <ConnectionCheckIcon />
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
          <ConnectionCheckContent />
        </BlockingOverlayShell>
      )}
    </AnimatePresence>
  );
}

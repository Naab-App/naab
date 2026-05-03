import { WifiSlashIcon } from '@phosphor-icons/react';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';

const BANNER_TRANSITION = {
  type: 'spring',
  damping: 24,
  stiffness: 320
} as const;

export function OfflineModeBanner() {
  const { t } = useTranslation();

  return (
    <motion.div
      initial={{ opacity: 0, y: -16, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -10, scale: 0.98 }}
      transition={BANNER_TRANSITION}
      className="pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center px-3"
    >
      <div className="pointer-events-auto flex w-fit max-w-full items-center gap-3 overflow-hidden rounded-2xl border border-border-default bg-popover/95 px-3 py-2.5 text-popover-foreground shadow-xl ring-1 ring-primary/10 backdrop-blur-md">
        <span className="relative flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <span className="absolute size-full animate-ping rounded-xl bg-primary/20" />
          <WifiSlashIcon className="relative size-5" weight="duotone" />
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-semibold text-text-primary">
            {t('common.offline.title')}
          </span>
          <span className="hidden max-w-sm truncate text-xs text-text-secondary sm:block">
            {t('common.offline.description')}
          </span>
        </span>
      </div>
    </motion.div>
  );
}

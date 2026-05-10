import { useCallback } from 'react';
import { ArrowClockwiseIcon } from '@phosphor-icons/react';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { IconButton } from '@/components/ui/icon-button';
import { useAppUpdateStore } from '@/stores/app-update';
import { reloadAppToLatestVersion } from '@/utils/core/app-version';

export function AppHeaderUpdateTrigger() {
  const { t } = useTranslation();
  const updateAvailable = useAppUpdateStore((state) => state.updateAvailable);
  const isReloading = useAppUpdateStore((state) => state.isReloading);

  const handleRefreshRequest = useCallback(() => {
    void reloadAppToLatestVersion();
  }, []);

  const handleClick = useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      if (event.button === 0) {
        handleRefreshRequest();
      }
    },
    [handleRefreshRequest]
  );

  if (!updateAvailable) {
    return null;
  }

  return (
    <IconButton
      aria-label={t('common.tooltips.appUpdate')}
      className="size-14 md:size-16 hover:bg-primary/5 rounded-none active:bg-primary/8 p-0 relative"
      variant="ghost"
      size="equal"
      tooltip={t('common.tooltips.appUpdate')}
      loading={isReloading}
      onClick={handleClick}
      onKeyDown={(event) =>
        (event.key === 'Enter' || event.key === ' ') &&
        (event.preventDefault(), handleRefreshRequest())
      }
    >
      <motion.div
        initial={{ rotate: -35, scale: 0.9 }}
        animate={{ rotate: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 380, damping: 20 }}
      >
        <ArrowClockwiseIcon className="size-6 text-primary" weight="duotone" />
      </motion.div>
      <span className="absolute top-3 end-3 size-2.5 rounded-full bg-success ring-2 ring-background-base md:top-3.5 md:end-3.5" />
    </IconButton>
  );
}

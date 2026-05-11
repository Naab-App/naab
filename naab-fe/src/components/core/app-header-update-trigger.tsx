import { useCallback } from 'react';
import { RocketLaunchIcon } from '@phosphor-icons/react';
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
        initial={{ opacity: 0, y: 6, scale: 0.92 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 420, damping: 24 }}
      >
        <RocketLaunchIcon className="size-6 text-primary" weight="regular" />
      </motion.div>
    </IconButton>
  );
}

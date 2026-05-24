import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

interface UseMobileSidebarDrawerOptions {
  onClose: () => void;
}

export type MobileSidebarDrawerHook = ReturnType<typeof useMobileSidebarDrawer>;

export function useMobileSidebarDrawer(options: UseMobileSidebarDrawerOptions) {
  const { t } = useTranslation();

  const handleOpenChange = useCallback(
    (open: boolean) => {
      if (!open) {
        options.onClose();
      }
    },
    [options.onClose]
  );

  return {
    handleOpenChange,
    drawerTitle: t('sidebar.mobileDrawerTitle'),
    drawerDescription: t('sidebar.mobileDrawerDescription')
  };
}

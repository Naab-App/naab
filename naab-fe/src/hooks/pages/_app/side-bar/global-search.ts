import { useCallback, type MouseEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useTouchScreen } from '@/hooks/common/touch-screen';
import { requestOpenCommandPalette } from '@/utils/core/command-palette/open';

export type GlobalSearchHook = ReturnType<typeof useGlobalSearch>;

export function useGlobalSearch() {
  const { t } = useTranslation();
  const touchScreen = useTouchScreen();

  const handleOpen = useCallback((event: MouseEvent<HTMLButtonElement>) => {
    if (event.button !== 0) {
      return;
    }
    event.preventDefault();
    requestOpenCommandPalette();
  }, []);

  return {
    touchScreen,
    handleOpen,
    placeholder: t('sidebar.globalSearch.placeholder'),
    tooltipLabel: t('sidebar.globalSearch.tooltipLabel')
  };
}

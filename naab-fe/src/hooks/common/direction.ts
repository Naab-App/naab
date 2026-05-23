import { useSyncExternalStore } from 'react';
import { i18n } from '@/integrations/i18n/config';

type TextDirection = 'ltr' | 'rtl';

function getSnapshot(): TextDirection {
  if (typeof document !== 'undefined') {
    const dir = document.documentElement.dir;
    if (dir === 'rtl' || dir === 'ltr') return dir;
  }

  return i18n.dir() as TextDirection;
}

function getServerSnapshot(): TextDirection {
  return i18n.dir() as TextDirection;
}

function subscribe(listener: () => void) {
  i18n.on('languageChanged', listener);

  const observer =
    typeof document !== 'undefined'
      ? new MutationObserver(listener)
      : undefined;

  observer?.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['dir']
  });

  return () => {
    i18n.off('languageChanged', listener);
    observer?.disconnect();
  };
}

export function useDirection(): TextDirection {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

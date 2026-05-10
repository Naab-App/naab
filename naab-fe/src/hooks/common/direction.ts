import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

type TextDirection = 'ltr' | 'rtl';

function resolveDocumentDirection(): TextDirection | null {
  if (typeof document === 'undefined') {
    return null;
  }

  const dir = document.documentElement.dir || document.body?.dir;
  if (dir === 'rtl' || dir === 'ltr') {
    return dir;
  }

  return null;
}

function resolveDirection(
  fallbackDirection: () => TextDirection
): TextDirection {
  return resolveDocumentDirection() ?? fallbackDirection();
}

export function useDirection(): TextDirection {
  const { i18n } = useTranslation();
  const [direction, setDirection] = useState<TextDirection>(
    resolveDirection(() => i18n.dir() as TextDirection)
  );

  useEffect(() => {
    const updateDirection = () => {
      setDirection(resolveDirection(() => i18n.dir() as TextDirection));
    };

    updateDirection();
    i18n.on('languageChanged', updateDirection);

    if (typeof document === 'undefined') {
      return () => {
        i18n.off('languageChanged', updateDirection);
      };
    }

    const observer = new MutationObserver(updateDirection);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['dir']
    });

    if (document.body) {
      observer.observe(document.body, {
        attributes: true,
        attributeFilter: ['dir']
      });
    }

    return () => {
      i18n.off('languageChanged', updateDirection);
      observer.disconnect();
    };
  }, [i18n]);

  return direction;
}

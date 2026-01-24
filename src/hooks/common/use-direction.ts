import { useEffect, useState } from 'react';

import { useTranslation } from 'react-i18next';

type TextDirection = 'ltr' | 'rtl';

export function useDirection(): TextDirection {
  const { i18n } = useTranslation();
  const [direction, setDirection] = useState<TextDirection>(
    i18n.dir() as TextDirection
  );

  useEffect(() => {
    const handleLanguageChange = () => {
      setDirection(i18n.dir() as TextDirection);
    };

    i18n.on('languageChanged', handleLanguageChange);

    return () => {
      i18n.off('languageChanged', handleLanguageChange);
    };
  }, [i18n]);

  return direction;
}

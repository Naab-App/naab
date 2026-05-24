import { useTranslation } from 'react-i18next';

interface UseAuthTranslatedPageHeaderProps {
  translationPrefix: string;
}

export function useAuthTranslatedPageHeader(
  props: UseAuthTranslatedPageHeaderProps
) {
  const { t } = useTranslation();

  return {
    title: t(`${props.translationPrefix}.title`),
    subtitle: t(`${props.translationPrefix}.subtitle`)
  };
}

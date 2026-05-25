import { useTranslation } from 'react-i18next';

export function useAiAssistantEmptyState() {
  const { t } = useTranslation();

  return {
    title: t('aiAssistant.emptyState.title'),
    description: t('aiAssistant.emptyState.description')
  };
}

export type AiAssistantEmptyStateResult = ReturnType<
  typeof useAiAssistantEmptyState
>;

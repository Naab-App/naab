import { useTranslation } from 'react-i18next';
import { Loader } from '@/components/ui/loader';
import { TextShimmer } from '@/components/ui/text-shimmer';

export function AiAssistantThinking() {
  const { t } = useTranslation();

  return (
    <div className="flex w-full justify-start">
      <div
        dir="auto"
        className="flex max-w-[85%] items-center gap-2 px-1 py-1 text-start"
      >
        <Loader variant="pulse-dot" size="sm" />
        <TextShimmer className="text-sm text-text-secondary">
          {t('aiAssistant.thinking')}
        </TextShimmer>
      </div>
    </div>
  );
}

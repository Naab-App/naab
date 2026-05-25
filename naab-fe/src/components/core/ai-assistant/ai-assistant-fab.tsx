import { StethoscopeIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { IconButton } from '@/components/ui/icon-button';
import type { AiAssistantResult } from '@/hooks/core/ai-assistant';
import { cn } from '@/utils/common/cn';

interface AiAssistantFabProps {
  aiAssistant: AiAssistantResult;
}

export function AiAssistantFab(props: AiAssistantFabProps) {
  const { t } = useTranslation();

  return (
    <IconButton
      variant="outline"
      size="equal"
      roundness="full"
      icon={StethoscopeIcon}
      iconProps={{ className: 'size-6', weight: 'duotone' }}
      tooltip={
        props.aiAssistant.isOpen ? undefined : t('aiAssistant.fab.tooltip')
      }
      tooltipContentProps={{
        side: 'top',
        sideOffset: 8
      }}
      className={cn(
        'size-12 rounded-full shadow-lg transition-[opacity,shadow,transform] hover:scale-105 hover:shadow-xl',
        props.aiAssistant.isOpen && 'pointer-events-none opacity-0'
      )}
      onClick={props.aiAssistant.handleFabClick}
    />
  );
}

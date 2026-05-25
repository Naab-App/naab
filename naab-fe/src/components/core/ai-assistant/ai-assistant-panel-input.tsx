import { ArrowUpIcon, EraserIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { IconButton } from '@/components/ui/icon-button';
import { Textarea } from '@/components/ui/textarea';
import type { AiAssistantResult } from '@/hooks/core/ai-assistant';
import type { AiAssistantChatResult } from '@/hooks/core/ai-assistant-chat';
import { useAiAssistantPanelInput } from '@/hooks/core/ai-assistant-panel-input';

interface AiAssistantPanelInputProps {
  aiAssistant: AiAssistantResult;

  aiAssistantChat: AiAssistantChatResult;
}

export function AiAssistantPanelInput(props: AiAssistantPanelInputProps) {
  const { t } = useTranslation();

  const aiAssistantPanelInput = useAiAssistantPanelInput(
    props.aiAssistant,

    props.aiAssistantChat
  );

  return (
    <div className="shrink-0 p-3">
      <div className="rounded-2xl border border-border-default bg-background-surface transition-[border-color] duration-200 ease-out hover:border-border-dark focus-within:border-border-dark">
        <div className="overflow-hidden">
          <Textarea
            ref={props.aiAssistant.textareaRef}
            autoFocus={aiAssistantPanelInput.shouldAutoFocus}
            value={props.aiAssistant.draftMessage}
            rows={1}
            placeholder={t('aiAssistant.input.placeholder')}
            className="min-h-0 resize-none overflow-y-hidden border-0 bg-transparent px-4 py-2.5 shadow-none ring-0 outline-none focus:border-0 focus:shadow-none focus:ring-0 focus:outline-none hover:border-0"
            onChange={aiAssistantPanelInput.handleTextareaChange}
            onKeyDown={aiAssistantPanelInput.handleTextareaKeyDown}
          />
        </div>
        <div className="flex items-center justify-end gap-1 px-2 pb-2">
          <IconButton
            variant="ghost"
            size="equal"
            roundness="full"
            icon={EraserIcon}
            iconProps={{ className: 'size-4', weight: 'bold' }}
            tooltip={t('aiAssistant.actions.startNewChat')}
            disabled={!aiAssistantPanelInput.canStartNewChat}
            className="size-8 text-text-secondary hover:text-text-primary"
            onClick={aiAssistantPanelInput.handleStartNewChat}
          />
          <IconButton
            variant="primary"
            size="equal"
            roundness="full"
            icon={ArrowUpIcon}
            iconProps={{ className: 'size-4', weight: 'bold' }}
            tooltip={t('aiAssistant.actions.send')}
            disabled={!aiAssistantPanelInput.canSend}
            className="size-8"
            onClick={aiAssistantPanelInput.handleSend}
          />
        </div>
      </div>
    </div>
  );
}

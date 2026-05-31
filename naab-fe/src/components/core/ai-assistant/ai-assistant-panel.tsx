import { AnimatePresence, motion } from 'motion/react';
import { AiAssistantPanelBody } from '@/components/core/ai-assistant/ai-assistant-panel-body';
import { AiAssistantPanelHeader } from '@/components/core/ai-assistant/ai-assistant-panel-header';
import { AiAssistantPanelInput } from '@/components/core/ai-assistant/ai-assistant-panel-input';
import {
  AI_ASSISTANT_PANEL_LAYOUT_TRANSITION,
  AI_ASSISTANT_PANEL_OPEN_TRANSITION
} from '@/constants/core/ai-assistant-panel-layout';
import type { AiAssistantResult } from '@/hooks/core/ai-assistant';
import { useAiAssistantChat } from '@/hooks/core/ai-assistant-chat';
import { useAiAssistantPanelExpandGesture } from '@/hooks/core/ai-assistant-panel-expand-gesture';

const OPEN_TRANSITION = AI_ASSISTANT_PANEL_OPEN_TRANSITION;

interface AiAssistantPanelProps {
  aiAssistant: AiAssistantResult;
}

export function AiAssistantPanel(props: AiAssistantPanelProps) {
  const aiAssistantChat = useAiAssistantChat();
  const aiAssistantPanelExpandGesture = useAiAssistantPanelExpandGesture(
    props.aiAssistant
  );

  return (
    <AnimatePresence>
      {props.aiAssistant.isOpen && (
        <motion.div
          ref={props.aiAssistant.panelRef}
          data-dms-ai-assistant-root="true"
          className="pointer-events-auto fixed end-4 bottom-4 z-50 flex w-[min(28rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl border border-border-default bg-background-base shadow-2xl will-change-[height,transform,opacity]"
          style={{ transformOrigin: props.aiAssistant.panelOrigin }}
          initial={{
            opacity: 0,
            scale: 0.88,
            height: aiAssistantPanelExpandGesture.effectiveHeight
          }}
          animate={{
            opacity: 1,
            scale: 1,
            height: aiAssistantPanelExpandGesture.effectiveHeight
          }}
          exit={{
            opacity: 0,
            scale: 0.92,
            height: aiAssistantPanelExpandGesture.effectiveHeight
          }}
          transition={{
            opacity: OPEN_TRANSITION,
            scale: OPEN_TRANSITION,
            height: aiAssistantPanelExpandGesture.isDragging
              ? { duration: 0 }
              : AI_ASSISTANT_PANEL_LAYOUT_TRANSITION
          }}
        >
          <AiAssistantPanelHeader
            aiAssistant={props.aiAssistant}
            aiAssistantChat={aiAssistantChat}
            expandGesture={aiAssistantPanelExpandGesture}
          />
          <AiAssistantPanelBody aiAssistantChat={aiAssistantChat} />
          <AiAssistantPanelInput
            aiAssistant={props.aiAssistant}
            aiAssistantChat={aiAssistantChat}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

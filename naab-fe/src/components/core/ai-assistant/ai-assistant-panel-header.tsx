import {
  ArrowsInSimpleIcon,
  ArrowsOutSimpleIcon,
  CaretDownIcon,
  MinusIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { IconButton } from '@/components/ui/icon-button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import type { AiAssistantResult } from '@/hooks/core/ai-assistant';
import type { AiAssistantPanelExpandGestureResult } from '@/hooks/core/ai-assistant-panel-expand-gesture';
import {
  type AiAssistantPanelHeaderResult,
  useAiAssistantPanelHeader
} from '@/hooks/core/ai-assistant-panel-header';
import { cn } from '@/utils/common/cn';

interface AiAssistantThreadPickerProps {
  aiAssistantPanelHeader: AiAssistantPanelHeaderResult;
}

export function AiAssistantThreadPicker(props: AiAssistantThreadPickerProps) {
  return (
    <Popover
      open={props.aiAssistantPanelHeader.isThreadPickerOpen}
      onOpenChange={props.aiAssistantPanelHeader.handleThreadPickerOpenChange}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          data-ai-assistant-header-control="true"
          className="inline-flex max-w-full min-w-0 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-medium text-text-primary transition-colors hover:bg-background-elevated focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-border-default"
        >
          <span className="truncate">
            {props.aiAssistantPanelHeader.agentName}
          </span>
          <CaretDownIcon
            className={cn(
              'size-4 shrink-0 text-text-tertiary transition-transform duration-200',
              props.aiAssistantPanelHeader.isThreadPickerOpen && 'rotate-180'
            )}
            weight="bold"
          />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        side="bottom"
        sideOffset={6}
        className="z-[100] w-[min(18rem,calc(100vw-2rem))] p-1"
      >
        {props.aiAssistantPanelHeader.threads.length === 0 ? (
          <p className="px-3 py-6 text-center text-sm text-text-tertiary">
            {props.aiAssistantPanelHeader.threadsEmptyLabel}
          </p>
        ) : (
          <div className="flex max-h-60 flex-col gap-0.5 overflow-y-auto">
            {props.aiAssistantPanelHeader.threads.map((thread) => (
              <button
                key={thread.id}
                type="button"
                className="w-full rounded-lg px-3 py-2 text-start text-sm text-text-primary transition-colors hover:bg-background-elevated"
                onClick={() =>
                  props.aiAssistantPanelHeader.handleSelectThread(thread.id)
                }
              >
                <span className="line-clamp-2">{thread.title}</span>
              </button>
            ))}
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

interface AiAssistantPanelHeaderProps {
  aiAssistant: AiAssistantResult;
  expandGesture: AiAssistantPanelExpandGestureResult;
}

export function AiAssistantPanelHeader(props: AiAssistantPanelHeaderProps) {
  const { t } = useTranslation();
  const aiAssistantPanelHeader = useAiAssistantPanelHeader(
    props.aiAssistant,
    props.expandGesture
  );

  return (
    <div
      className={cn(
        'relative flex shrink-0 touch-none cursor-grab select-none items-center justify-between gap-3 bg-background-base px-3 py-3',
        aiAssistantPanelHeader.isDragging && 'cursor-grabbing'
      )}
      onClick={aiAssistantPanelHeader.handleHeaderClick}
      onPointerDown={aiAssistantPanelHeader.handleHeaderPointerDown}
      onPointerMove={aiAssistantPanelHeader.handleHeaderPointerMove}
      onPointerUp={aiAssistantPanelHeader.handleHeaderPointerUp}
      onPointerCancel={aiAssistantPanelHeader.handleHeaderPointerCancel}
    >
      <div
        className={cn(
          'pointer-events-none absolute inset-x-0 top-2 flex justify-center transition-[opacity,transform] duration-200',
          aiAssistantPanelHeader.isDragging
            ? 'scale-110 opacity-100'
            : 'opacity-70'
        )}
      >
        <div
          className={cn(
            'h-1 rounded-full bg-border-default transition-[width,background-color] duration-200',
            aiAssistantPanelHeader.isDragging ? 'w-12' : 'w-9'
          )}
        />
      </div>
      <AiAssistantThreadPicker
        aiAssistantPanelHeader={aiAssistantPanelHeader}
      />
      <div
        data-ai-assistant-header-control="true"
        className="flex shrink-0 items-center gap-1"
      >
        <IconButton
          variant="ghost"
          size="equal"
          roundness="full"
          icon={
            aiAssistantPanelHeader.isExpanded
              ? ArrowsInSimpleIcon
              : ArrowsOutSimpleIcon
          }
          iconProps={{ className: 'size-4.5', weight: 'bold' }}
          tooltip={
            aiAssistantPanelHeader.isExpanded
              ? t('aiAssistant.actions.collapse')
              : t('aiAssistant.actions.expand')
          }
          className="text-text-secondary hover:text-text-primary"
          onClick={aiAssistantPanelHeader.toggleExpanded}
        />
        <IconButton
          variant="ghost"
          size="equal"
          roundness="full"
          icon={MinusIcon}
          iconProps={{ className: 'size-4.5', weight: 'bold' }}
          tooltip={t('aiAssistant.actions.minimize')}
          className="text-text-secondary hover:text-text-primary"
          onClick={aiAssistantPanelHeader.close}
        />
      </div>
    </div>
  );
}

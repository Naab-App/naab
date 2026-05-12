import type { MouseEvent } from 'react';
import { Sparkle } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { DynamicTooltipTrigger } from '@/components/common/dynamic-tooltip';
import { Button } from '@/components/ui/button';
import { Kbd, KbdGroup } from '@/components/ui/kbd';
import { useTouchScreen } from '@/hooks/common/touch-screen';
import type { SidebarHook } from '@/hooks/pages/_app/sidebar';
import { useAssistantStore } from '@/stores/ai-assistant/store';

interface AssistantTriggerProps {
  sidebar: SidebarHook;
}

export function AssistantTrigger(props: AssistantTriggerProps) {
  const { t } = useTranslation();
  const open = useAssistantStore((s) => s.open);
  const touchScreen = useTouchScreen();

  const handleOpen = (event: MouseEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    open({ mode: 'mini' });
  };

  const trigger = (
    <Button
      type="button"
      variant="input"
      layout="full"
      className="overflow-hidden"
      inputSidebarExpanded={props.sidebar.isOpen}
      prefixIcon={Sparkle}
      prefixIconProps={{ weight: 'fill', className: 'size-4 text-primary' }}
      suffixIcon={
        <KbdGroup className="shrink-0">
          <Kbd keyId="mod" />
          <Kbd keyId="j" />
        </KbdGroup>
      }
      onMouseDown={touchScreen.isPrimaryTouch ? undefined : handleOpen}
      onClick={handleOpen}
    >
      {t('ai.sidebar.placeholder', { defaultValue: 'Ask Naab AI' })}
    </Button>
  );

  return (
    <DynamicTooltipTrigger
      className="w-full"
      disabled={props.sidebar.isOpen}
      label={t('ai.sidebar.ariaLabel', { defaultValue: 'Open Naab AI' })}
      render={trigger}
    />
  );
}

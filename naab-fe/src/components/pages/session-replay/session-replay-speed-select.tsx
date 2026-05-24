import { GaugeIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import type { SessionReplayPlayerBarHook } from '@/hooks/pages/session-replay/session-replay-player-bar';
import { cn } from '@/utils/common/cn';
import { formatSessionReplaySpeedOptionValue } from '@/utils/pages/session-replay/replay-time';

interface SessionReplaySpeedSelectProps {
  playerBar: SessionReplayPlayerBarHook;
}

export function SessionReplaySpeedSelect(props: SessionReplaySpeedSelectProps) {
  const { t } = useTranslation();

  return (
    <div className="relative shrink-0">
      <Select
        value={String(props.playerBar.speed)}
        open={props.playerBar.speedMenuOpen}
        onOpenChange={props.playerBar.handleSpeedMenuOpenChange}
        onValueChange={props.playerBar.handleSpeedValueChange}
      >
        <SelectTrigger
          size="sm"
          showChevron={false}
          className={cn(
            'group relative h-8 w-8 min-h-8 min-w-8 shrink-0 justify-center gap-0 overflow-hidden rounded-lg border-0 bg-transparent p-0 shadow-none',
            'text-text-secondary hover:bg-background-elevated data-[state=open]:bg-background-elevated',
            props.playerBar.speedMenuOpen && 'bg-background-elevated',
            'focus-visible:ring-0.4',
            '[&>span]:flex [&>span]:size-full [&>span]:min-w-0 [&>span]:items-center [&>span]:justify-center [&>span]:border-0 [&>span]:p-0',
            '**:data-[slot=select-value]:pointer-events-none **:data-[slot=select-value]:absolute **:data-[slot=select-value]:inset-0 **:data-[slot=select-value]:size-0 **:data-[slot=select-value]:min-w-0 **:data-[slot=select-value]:overflow-hidden **:data-[slot=select-value]:border-0 **:data-[slot=select-value]:p-0 **:data-[slot=select-value]:opacity-0'
          )}
        >
          <div className="flex size-full items-center justify-center">
            <SelectValue />
            <GaugeIcon
              className={cn(
                'pointer-events-none relative z-1 size-5 shrink-0 text-text-secondary transition-colors duration-200',
                'group-hover:text-primary group-data-[state=open]:text-primary',
                props.playerBar.speedMenuOpen && 'text-primary'
              )}
              weight="duotone"
            />
          </div>
        </SelectTrigger>
        <SelectContent
          side="top"
          align="center"
          position="popper"
          matchTriggerWidth={false}
          className="z-60"
        >
          {props.playerBar.speedOptions.map((option) => (
            <SelectItem key={option} value={String(option)}>
              {t('admin.replays.player.speedOption', {
                value: formatSessionReplaySpeedOptionValue(option)
              })}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

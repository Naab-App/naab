import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { cn } from '@/utils/common/cn';

interface DurationTilesProps {
  selectedDuration?: number;
  onSelect: (minutes: number) => void;
  className?: string;
}

const DURATIONS = [
  { key: '15m', minutes: 15 },
  { key: '30m', minutes: 30 },
  { key: '45m', minutes: 45 },
  { key: '1h', minutes: 60 },
  { key: '2h', minutes: 120 },
  { key: '3h', minutes: 180 }
] as const;

export function DurationTiles(props: DurationTilesProps) {
  const { t } = useTranslation();

  return (
    <div className={cn('flex flex-col gap-1', props.className)}>
      <p className="text-sm">{t('common.dateTimePicker.sessionDuration')}</p>
      <div className="flex flex-col gap-2">
        {DURATIONS.map((duration) => {
          const isSelected = props.selectedDuration === duration.minutes;

          return (
            <Button
              key={duration.key}
              type="button"
              variant="outline"
              className={cn(
                'w-full justify-start',
                isSelected &&
                  'bg-secondary-hover hover:bg-secondary-hover/70 active:bg-secondary-hover/50'
              )}
              onClick={() => props.onSelect(duration.minutes)}
            >
              {t(`common.dateTimePicker.durations.${duration.key}`)}
            </Button>
          );
        })}
      </div>
    </div>
  );
}

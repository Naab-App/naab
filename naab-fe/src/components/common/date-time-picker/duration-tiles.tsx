import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';

interface DurationTilesProps {
  selectedDuration?: number;
  onSelect: (minutes: number) => void;
}

const DURATION_TILES = [
  { minutes: 15, key: '15m' },
  { minutes: 30, key: '30m' },
  { minutes: 45, key: '45m' },
  { minutes: 60, key: '1h' },
  { minutes: 120, key: '2h' },
  { minutes: 180, key: '3h' }
] as const;

export function DurationTiles(props: DurationTilesProps) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm">{t('common.dateTimePicker.sessionDuration')}</p>
      {DURATION_TILES.map((tile) => (
        <Button
          key={tile.minutes}
          type="button"
          layout="full"
          variant={
            props.selectedDuration === tile.minutes
              ? 'paginationActive'
              : 'outline'
          }
          className="justify-start"
          onClick={() => props.onSelect(tile.minutes)}
        >
          {t(`common.dateTimePicker.durations.${tile.key}`)}
        </Button>
      ))}
    </div>
  );
}

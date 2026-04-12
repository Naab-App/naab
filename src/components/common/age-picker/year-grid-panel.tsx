import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { IconButton } from '@/components/ui/icon-button';
import { cn } from '@/utils/common/cn';

interface YearGridPanelProps {
  years: number[];
  selectedYear: number | null;
  onSelectYear: (year: number) => void;
  onShiftWindow: (deltaPages: number) => void;
  canShiftBack: boolean;
  direction?: 'ltr' | 'rtl';
  minYear: number;
}

export function YearGridPanel(props: YearGridPanelProps) {
  const { t } = useTranslation();
  const isRtl = props.direction === 'rtl';

  return (
    <div className="flex flex-col flex-1 min-h-0 px-4 pb-2 pt-1">
      <div className="flex items-center justify-between mb-2 shrink-0">
        <span className="text-base font-semibold text-foreground ms-2">
          {t('common.agePicker.yearRange')}
        </span>
        <div className="flex items-center gap-x-1">
          <IconButton
            type="button"
            variant="ghost"
            size="iconXs"
            disabled={!props.canShiftBack}
            onClick={() => props.onShiftWindow(-1)}
            icon={CaretLeftIcon}
            iconProps={{
              weight: 'regular',
              className: cn('w-4 h-4', isRtl && 'rotate-180')
            }}
            tooltip={t('common.agePicker.previousYearPage')}
          />
          <IconButton
            type="button"
            variant="ghost"
            size="iconXs"
            onClick={() => props.onShiftWindow(1)}
            icon={CaretRightIcon}
            iconProps={{
              weight: 'regular',
              className: cn('w-4 h-4', isRtl && 'rotate-180')
            }}
            tooltip={t('common.agePicker.nextYearPage')}
          />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        {props.years.map((year) => {
          const isSelected =
            props.selectedYear !== null && year === props.selectedYear;
          const isBelowMin = year < props.minYear;

          return (
            <button
              key={year}
              type="button"
              disabled={isBelowMin}
              onClick={() => props.onSelectYear(year)}
              className={cn(
                'h-8 rounded-lg text-sm font-medium transition-colors duration-150',
                isBelowMin
                  ? 'cursor-not-allowed text-muted-foreground/30'
                  : 'cursor-pointer',
                !isBelowMin &&
                  (isSelected
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-foreground hover:bg-muted/80 active:bg-muted')
              )}
            >
              {year}
            </button>
          );
        })}
      </div>
    </div>
  );
}

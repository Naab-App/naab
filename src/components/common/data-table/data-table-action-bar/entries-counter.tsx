import { useEffect, useState } from 'react';
import type { Icon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { cn } from '@/utils/common/cn';

const MAX_HEADER_ROWS_DISPLAY = 99;

interface EntriesCounterProps {
  totalRows: number;
  entriesKey: string;
  entriesIcon?: Icon;
  isLoading?: boolean;
  /** When true, the snapshot used for the count is not updated (avoids flashing 0/skeleton during tab or filter transitions). */
  isFetching?: boolean;
}

export function EntriesCounter(props: EntriesCounterProps) {
  const { i18n, t } = useTranslation();
  const EntriesIcon = props.entriesIcon;
  const [stableTotalRows, setStableTotalRows] = useState(props.totalRows);

  useEffect(() => {
    const isSettledForSnapshot =
      !props.isLoading && props.isFetching !== true;
    if (isSettledForSnapshot) {
      setStableTotalRows(props.totalRows);
    }
  }, [props.isFetching, props.isLoading, props.totalRows]);

  const displayedTotalRows =
    props.isLoading && props.totalRows === 0
      ? stableTotalRows
      : props.totalRows;
  const shouldShowTooltip = displayedTotalRows > MAX_HEADER_ROWS_DISPLAY;
  const displayedTotal = shouldShowTooltip
    ? `+${MAX_HEADER_ROWS_DISPLAY}`
    : String(displayedTotalRows);
  const tooltipLabel = displayedTotalRows.toLocaleString(i18n.language);
  const shouldShowSkeleton = props.isLoading && displayedTotalRows === 0;

  const totalElement = shouldShowSkeleton ? (
    <Skeleton className="h-7 md:h-8 w-[8.86px] shrink-0" />
  ) : (
    <p
      className={cn(
        'text-lg md:text-2xl font-semibold text-text-primary tabular-nums',
        shouldShowTooltip && 'cursor-help'
      )}
    >
      {displayedTotal}
    </p>
  );

  return (
    <div className="flex items-center gap-2 md:gap-3">
      {EntriesIcon && (
        <div className="bg-background-elevated size-10 flex items-center justify-center rounded-lg shrink-0">
          <EntriesIcon
            className="size-5.5 md:size-6 text-text-secondary"
            weight="bold"
          />
        </div>
      )}
      <div className="flex items-center gap-x-1.5 text-sm md:text-sm text-text-tertiary">
        {shouldShowTooltip ? (
          <Tooltip>
            <TooltipTrigger render={totalElement} />
            <TooltipContent>{tooltipLabel}</TooltipContent>
          </Tooltip>
        ) : (
          totalElement
        )}
        <p className="mt-0.5">
          {t(props.entriesKey, { count: displayedTotalRows })}
        </p>
      </div>
    </div>
  );
}

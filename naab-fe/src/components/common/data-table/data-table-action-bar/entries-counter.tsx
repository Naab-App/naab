import { useEffect, useState } from 'react';
import type { Icon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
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

  isFetching?: boolean;
}

interface StableTotalRows {
  totalRows: number;
  hasValue: boolean;
}

export function shouldCaptureStableTotalRows(options: {
  totalRows: number;
  isLoading?: boolean;
  isFetching?: boolean;
}): boolean {
  return options.totalRows > 0 || (!options.isLoading && !options.isFetching);
}

export function resolveDisplayedTotalRows(options: {
  totalRows: number;
  isLoading?: boolean;
  isFetching?: boolean;
  stableTotalRows: StableTotalRows;
}): number {
  if (
    (options.isLoading || options.isFetching) &&
    options.totalRows === 0 &&
    options.stableTotalRows.hasValue
  ) {
    return options.stableTotalRows.totalRows;
  }

  return options.totalRows;
}

export function EntriesCounter(props: EntriesCounterProps) {
  const { i18n, t } = useTranslation();
  const EntriesIcon = props.entriesIcon;
  const [stableTotalRows, setStableTotalRows] = useState<StableTotalRows>(
    () => ({
      totalRows: props.totalRows,
      hasValue: shouldCaptureStableTotalRows({
        totalRows: props.totalRows,
        isLoading: props.isLoading,
        isFetching: props.isFetching
      })
    })
  );

  useEffect(() => {
    if (
      !shouldCaptureStableTotalRows({
        totalRows: props.totalRows,
        isLoading: props.isLoading,
        isFetching: props.isFetching
      })
    ) {
      return;
    }

    setStableTotalRows((current) => {
      if (current.hasValue && current.totalRows === props.totalRows) {
        return current;
      }

      return { totalRows: props.totalRows, hasValue: true };
    });
  }, [props.isFetching, props.isLoading, props.totalRows]);

  const displayedTotalRows = resolveDisplayedTotalRows({
    totalRows: props.totalRows,
    isLoading: props.isLoading,
    isFetching: props.isFetching,
    stableTotalRows
  });
  const shouldShowTooltip = displayedTotalRows > MAX_HEADER_ROWS_DISPLAY;
  const displayedTotal = shouldShowTooltip
    ? `+${MAX_HEADER_ROWS_DISPLAY}`
    : String(displayedTotalRows);
  const tooltipLabel = displayedTotalRows.toLocaleString(i18n.language);
  const shouldShowSkeleton =
    (props.isLoading || props.isFetching) &&
    props.totalRows === 0 &&
    !stableTotalRows.hasValue;

  const totalElement = shouldShowSkeleton ? (
    <Skeleton className="h-7 md:h-8 w-[8.86px] shrink-0" />
  ) : (
    <TruncateText
      as="p"
      className={cn(
        'text-lg md:text-2xl font-semibold text-text-primary tabular-nums',
        shouldShowTooltip && 'cursor-help'
      )}
    >
      {displayedTotal}
    </TruncateText>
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
        <TruncateText as="p" className="mt-0.5">
          {t(props.entriesKey, { count: displayedTotalRows })}
        </TruncateText>
      </div>
    </div>
  );
}

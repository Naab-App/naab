import { useRef } from 'react';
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

export function EntriesCounter(props: EntriesCounterProps) {
  const { i18n, t } = useTranslation();
  const EntriesIcon = props.entriesIcon;
  const stableRows = useRef({ value: props.totalRows, ready: false });
  const isPending = Boolean(props.isLoading || props.isFetching);

  if (props.totalRows > 0 || !isPending) {
    stableRows.current = { value: props.totalRows, ready: true };
  }

  const displayedTotalRows =
    isPending && props.totalRows === 0 && stableRows.current.ready
      ? stableRows.current.value
      : props.totalRows;
  const isCapped = displayedTotalRows > MAX_HEADER_ROWS_DISPLAY;
  const displayedTotal = isCapped
    ? `+${MAX_HEADER_ROWS_DISPLAY}`
    : String(displayedTotalRows);
  const showSkeleton =
    isPending && props.totalRows === 0 && !stableRows.current.ready;

  const totalElement = showSkeleton ? (
    <Skeleton className="h-7 md:h-8 w-[8.86px] shrink-0" />
  ) : (
    <TruncateText
      as="p"
      className={cn(
        'text-lg md:text-2xl font-semibold text-text-primary tabular-nums',
        isCapped && 'cursor-help'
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
      <div className="flex items-center gap-x-1.5 text-sm text-text-tertiary">
        {isCapped ? (
          <Tooltip>
            <TooltipTrigger render={totalElement} />
            <TooltipContent>
              {displayedTotalRows.toLocaleString(i18n.language)}
            </TooltipContent>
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

import { useEffect, useRef, useState } from 'react';
import type { DataTableAction } from '@/@types/common/data-table';
import type { Icon } from '@phosphor-icons/react';
import { MagnifyingGlassIcon } from '@phosphor-icons/react';
import { useDebouncer } from '@tanstack/react-pacer';
import { useTranslation } from 'react-i18next';
import { ColumnSettingsPopover } from '@/components/common/data-table/column-settings-popover';
import { LimitedActionButton } from '@/components/common/limited-action-button';
import { IconButton } from '@/components/ui/icon-button';
import { Input } from '@/components/ui/input';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip';
import type { DataTableHook } from '@/hooks/common/data-table';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import type { UseColumnSettingsReturn } from '@/hooks/common/use-column-settings';
import { cn } from '@/utils/common/cn';

const DEBOUNCE_MS = 300;
const MAX_HEADER_ROWS_DISPLAY = 99;

interface DataTableActionBarProps<TData> {
  dataTable: DataTableHook<TData>;
  action?: DataTableAction;
  entriesKey?: string;
  entriesIcon?: Icon;
  customFilter?: React.ReactNode;
  searchPlaceholder?: string;
  onSearchChange?: (value: string) => void;
  columnSettings?: UseColumnSettingsReturn;
}

export function DataTableActionBar<TData>(
  props: DataTableActionBarProps<TData>
) {
  const { i18n, t } = useTranslation();
  const { isMobile } = useBreakpoint();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const debouncer = useDebouncer(
    (value: string) => {
      props.dataTable.setSearchQuery(value);
      props.onSearchChange?.(value);
    },
    { wait: DEBOUNCE_MS },
    () => null
  );

  const entriesKey = props.entriesKey ?? 'common.dataTable.entries';
  const EntriesIcon = props.entriesIcon;
  const placeholder =
    props.searchPlaceholder ?? t('common.dataTable.searchPlaceholder');
  const shouldShowTotalRowsTooltip =
    props.dataTable.totalRows > MAX_HEADER_ROWS_DISPLAY;
  const displayedTotalRows = shouldShowTotalRowsTooltip
    ? `+${MAX_HEADER_ROWS_DISPLAY}`
    : String(props.dataTable.totalRows);
  const totalRowsTooltipLabel = props.dataTable.totalRows.toLocaleString(
    i18n.language
  );
  const totalRowsElement = (
    <p
      className={cn(
        'text-lg md:text-2xl font-semibold text-text-primary tabular-nums',
        shouldShowTotalRowsTooltip && 'cursor-help'
      )}
    >
      {displayedTotalRows}
    </p>
  );

  const handleToggleSearch = () => {
    if (isSearchOpen) {
      debouncer.cancel();
      setIsSearchOpen(false);
      setInputValue('');
      props.dataTable.setSearchQuery('');
      props.onSearchChange?.('');
    } else {
      setIsSearchOpen(true);
    }
  };

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setInputValue(value);
    debouncer.maybeExecute(value);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape' && isMobile && isSearchOpen) {
      handleToggleSearch();
    }
  };

  useEffect(() => {
    if (isMobile && isSearchOpen) {
      inputRef.current?.focus();
    }
  }, [isMobile, isSearchOpen]);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-row items-center justify-between gap-2 md:gap-3">
        <div className="flex items-center gap-2 md:gap-3">
          {EntriesIcon && (
            <div className="bg-background-elevated size-9 md:size-10 flex items-center justify-center rounded-lg shrink-0">
              <EntriesIcon
                className="size-5 md:size-6 text-text-secondary"
                weight="bold"
              />
            </div>
          )}
          <div className="flex items-center gap-x-1.5 text-sm md:text-sm text-text-tertiary">
            {shouldShowTotalRowsTooltip ? (
              <Tooltip>
                <TooltipTrigger render={totalRowsElement} />
                <TooltipContent>{totalRowsTooltipLabel}</TooltipContent>
              </Tooltip>
            ) : (
              totalRowsElement
            )}
            <p className="mt-0.5">
              {t(entriesKey, { count: props.dataTable.totalRows })}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 md:gap-3">
          {!isMobile || isSearchOpen ? (
            <Input
              ref={isMobile && isSearchOpen ? inputRef : undefined}
              value={inputValue}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              size="lg"
              prefixIcon={
                <MagnifyingGlassIcon
                  className="size-4 text-text-secondary"
                  weight="regular"
                />
              }
              placeholder={placeholder}
              className={cn('min-w-0 flex-1', !isMobile && 'max-w-70')}
            />
          ) : (
            <IconButton
              variant="secondary"
              size="iconMd"
              icon={MagnifyingGlassIcon}
              iconProps={{ weight: 'regular', className: 'size-4.5' }}
              tooltip={t('common.dataTable.search')}
              onClick={handleToggleSearch}
            />
          )}
          {props.customFilter}
          {props.columnSettings && (
            <ColumnSettingsPopover columnSettings={props.columnSettings} />
          )}
          {props.action && <LimitedActionButton action={props.action} />}
        </div>
      </div>
    </div>
  );
}

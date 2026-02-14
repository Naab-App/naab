import { useEffect, useRef, useState } from 'react';

import type { Icon } from '@phosphor-icons/react';
import { MagnifyingGlassIcon } from '@phosphor-icons/react';
import { useDebouncer } from '@tanstack/react-pacer';
import { useTranslation } from 'react-i18next';

import type { DataTableAction } from '@/@types/common/data-table';
import { LimitedActionButton } from '@/components/common/limited-action-button';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { useBreakpoint, useDirection } from '@/hooks/common';
import type { DataTableHook } from '@/hooks/common/data-table';
import type { UseAdvancedFiltersReturn } from '@/hooks/common/use-advanced-filters';
import type { UseColumnSettingsReturn } from '@/hooks/common/use-column-settings';
import { cn } from '@/utils/common';

import { AdvancedFilterTrigger } from './advanced-filters/advanced-filter-trigger';
import { ColumnSettingsPopover } from './column-settings-popover';

interface DataTableActionBarProps<TData> {
  dataTable: DataTableHook<TData>;
  action?: DataTableAction;
  entriesKey?: string;
  entriesIcon?: Icon;
  searchPlaceholder?: string;
  onSearchChange?: (value: string) => void;
  customFilter?: React.ReactNode;
  columnSettings?: UseColumnSettingsReturn;
  advancedFilters?: UseAdvancedFiltersReturn;
}

const DEBOUNCE_MS = 300;
const MAX_HEADER_ROWS_DISPLAY = 99;

export function DataTableActionBar<TData>(
  props: DataTableActionBarProps<TData>
) {
  const { i18n, t } = useTranslation();
  const { isMobile } = useBreakpoint();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const searchDebouncer = useDebouncer(
    (value: string) => {
      props.dataTable.setSearchQuery(value);
      props.onSearchChange?.(value);
    },
    { wait: DEBOUNCE_MS },
    () => null
  );

  const entriesKey = props.entriesKey || 'common.dataTable.entries';
  const EntriesIcon = props.entriesIcon;
  const placeholder =
    props.searchPlaceholder || t('common.dataTable.searchPlaceholder');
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
        'text-lg md:text-2xl font-semibold text-text-primary',
        shouldShowTotalRowsTooltip && 'cursor-help'
      )}
    >
      {displayedTotalRows}
    </p>
  );

  const handleOpenSearch = () => {
    setIsSearchOpen(true);
  };

  const handleCloseSearch = () => {
    searchDebouncer.cancel();
    setIsSearchOpen(false);
    setInputValue('');
    props.dataTable.setSearchQuery('');
    props.onSearchChange?.('');
  };

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setInputValue(value);
    searchDebouncer.maybeExecute(value);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      handleCloseSearch();
    }
  };

  useEffect(() => {
    if (isSearchOpen && isMobile) {
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [isSearchOpen, isMobile]);

  const direction = useDirection();

  const mobileSearchButton = (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger>
          <Button
            variant="secondary"
            size="equal"
            className="size-9"
            onClick={handleOpenSearch}
            aria-label={t('common.dataTable.search')}
          >
            <MagnifyingGlassIcon weight="regular" className="size-4.5" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>{t('common.dataTable.search')}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );

  const mobileSearchSheet = (
    <Sheet open={isSearchOpen} onOpenChange={setIsSearchOpen}>
      <SheetContent
        side={direction === 'rtl' ? 'left' : 'right'}
        className="w-full sm:max-w-md"
      >
        <SheetHeader>
          <SheetTitle>{t('common.dataTable.search')}</SheetTitle>
        </SheetHeader>
        <div className="mt-4">
          <Input
            ref={inputRef}
            value={inputValue}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            size="lg"
            prefixIcon={
              <MagnifyingGlassIcon className="size-4" weight="regular" />
            }
          />
        </div>
      </SheetContent>
    </Sheet>
  );

  const desktopSearchInput = (
    <div className="w-70">
      <Input
        value={inputValue}
        onChange={handleInputChange}
        onKeyDown={handleKeyDown}
        size="lg"
        placeholder={placeholder}
      />
    </div>
  );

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
          {isMobile ? mobileSearchButton : desktopSearchInput}
          {props.advancedFilters && (
            <AdvancedFilterTrigger advancedFilters={props.advancedFilters} />
          )}
          {props.customFilter}
          {props.columnSettings && (
            <ColumnSettingsPopover columnSettings={props.columnSettings} />
          )}
          {props.action && <LimitedActionButton action={props.action} />}
        </div>
      </div>

      {isMobile && mobileSearchSheet}
    </div>
  );
}

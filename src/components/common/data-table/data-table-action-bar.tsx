import { useEffect, useRef, useState } from 'react';
import type { DataTableAction } from '@/@types/common/data-table';
import type { Icon } from '@phosphor-icons/react';
import { MagnifyingGlassIcon } from '@phosphor-icons/react';
import { useDebouncer } from '@tanstack/react-pacer';
import { useTranslation } from 'react-i18next';
import { AdvancedFilterTrigger } from '@/components/common/data-table/advanced-filters/advanced-filter-trigger';
import { ColumnSettingsPopover } from '@/components/common/data-table/column-settings-popover';
import { LimitedActionButton } from '@/components/common/limited-action-button';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent } from '@/components/ui/drawer';
import { IconButton } from '@/components/ui/icon-button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { SEARCH_INPUT_DEBOUNCE_MS } from '@/constants/common/search';
import type { DataTableHook } from '@/hooks/common/data-table';
import type { UseAdvancedFiltersReturn } from '@/hooks/common/use-advanced-filters';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import type { UseColumnSettingsReturn } from '@/hooks/common/use-column-settings';
import { useDataTablePageStore } from '@/stores/data-table-page';
import { cn } from '@/utils/common/cn';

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
  advancedFilters?: UseAdvancedFiltersReturn;
  hideEntries?: boolean;
  isLoading?: boolean;
  mobileSearchMode?: 'drawer' | 'inline';
  alwaysVisibleSearch?: boolean;
}

export function DataTableActionBar<TData>(
  props: DataTableActionBarProps<TData>
) {
  const { i18n, t } = useTranslation();
  const { isMobile, isDesktop } = useBreakpoint();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isSearchDrawerOpen, setIsSearchDrawerOpen] = useState(false);
  const [inputValue, setInputValue] = useState(props.dataTable.searchQuery);
  const inputRef = useRef<HTMLInputElement>(null);
  const mobileSearchMode = props.mobileSearchMode ?? 'drawer';
  const isMobileDrawerSearch = isMobile && mobileSearchMode === 'drawer';

  const applySearch = (value: string) => {
    props.dataTable.setSearchQuery(value);
    props.onSearchChange?.(value);
  };

  const debouncer = useDebouncer(
    (value: string) => {
      applySearch(value);
    },
    { wait: SEARCH_INPUT_DEBOUNCE_MS },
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
  const totalRowsElement = props.isLoading ? (
    <Skeleton className="h-7 md:h-8 w-[8.86px] shrink-0" />
  ) : (
    <p
      className={cn(
        'text-lg md:text-2xl font-semibold text-text-primary tabular-nums',
        shouldShowTotalRowsTooltip && 'cursor-help'
      )}
    >
      {displayedTotalRows}
    </p>
  );

  useEffect(() => {
    setInputValue(props.dataTable.searchQuery);
  }, [props.dataTable.searchQuery]);

  const handleToggleSearch = () => {
    if (isSearchOpen) {
      debouncer.cancel();
      setIsSearchOpen(false);
      setInputValue('');
      applySearch('');
    } else {
      setIsSearchOpen(true);
    }
  };

  const handleOpenSearchDrawer = () => {
    setInputValue(props.dataTable.searchQuery);
    setIsSearchDrawerOpen(true);
  };

  const handleSearchDrawerOpenChange = (open: boolean) => {
    setIsSearchDrawerOpen(open);
    if (!open) {
      setInputValue(props.dataTable.searchQuery);
    }
  };

  const handleSearchSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    debouncer.cancel();
    applySearch(inputValue);
    setIsSearchDrawerOpen(false);
  };

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setInputValue(value);
    if (isMobileDrawerSearch) {
      return;
    }
    debouncer.maybeExecute(value);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Escape' || !isMobile) {
      return;
    }

    if (isMobileDrawerSearch && isSearchDrawerOpen) {
      setIsSearchDrawerOpen(false);

      return;
    }

    if (isSearchOpen) {
      handleToggleSearch();
    }
  };

  const focusSearchRef = useRef<() => void>(() => void 0);
  focusSearchRef.current = () => {
    if (isMobileDrawerSearch) {
      handleOpenSearchDrawer();

      return;
    }

    if (isMobile && !isSearchOpen) {
      setIsSearchOpen(true);
    } else {
      inputRef.current?.focus();
    }
  };

  const setFocusSearch = useDataTablePageStore((state) => state.setFocusSearch);
  const clearFocusSearch = useDataTablePageStore(
    (state) => state.clearFocusSearch
  );

  useEffect(() => {
    setFocusSearch(() => focusSearchRef.current());

    return clearFocusSearch;
  }, [setFocusSearch, clearFocusSearch]);

  useEffect(() => {
    if (!isMobile || (!isSearchOpen && !isSearchDrawerOpen)) {
      return;
    }

    const animationFrameId = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });

    return () => {
      window.cancelAnimationFrame(animationFrameId);
    };
  }, [isMobile, isSearchDrawerOpen, isSearchOpen]);

  const shouldShowInlineSearchInput =
    props.alwaysVisibleSearch ||
    !isMobile ||
    (isMobile && mobileSearchMode === 'inline' && isSearchOpen);
  const handleSearchButtonClick = isMobileDrawerSearch
    ? handleOpenSearchDrawer
    : handleToggleSearch;

  return (
    <>
      <div className="flex flex-col gap-2">
        <div className="flex flex-row items-center justify-between gap-2 md:gap-3">
          {!props.hideEntries && (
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
          )}
          <div
            className={cn(
              'flex items-center gap-2 md:gap-3',
              props.hideEntries && 'flex-1'
            )}
          >
            {shouldShowInlineSearchInput ? (
              <Input
                ref={inputRef}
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
                className={cn(
                  'min-w-0 flex-1',
                  !props.alwaysVisibleSearch &&
                    !isMobile &&
                    !props.hideEntries &&
                    'w-[240px] max-w-2xl'
                )}
              />
            ) : (
              <IconButton
                variant="outline"
                size="equal"
                className="relative max-md:px-3 transition-colors size-10"
                icon={MagnifyingGlassIcon}
                iconProps={{ weight: 'regular', className: 'size-4.5' }}
                tooltip={t('common.dataTable.search')}
                onClick={handleSearchButtonClick}
              />
            )}
            {props.customFilter}
            {props.advancedFilters && isDesktop && (
              <div>
                <AdvancedFilterTrigger
                  advancedFilters={props.advancedFilters}
                />
              </div>
            )}
            {props.columnSettings && (
              <ColumnSettingsPopover columnSettings={props.columnSettings} />
            )}
            {props.action && <LimitedActionButton action={props.action} />}
          </div>
        </div>
      </div>
      {isMobileDrawerSearch && (
        <Drawer
          open={isSearchDrawerOpen}
          onOpenChange={handleSearchDrawerOpenChange}
        >
          <DrawerContent side="bottom" showCloseButton={false} className="p-0">
            <form className="grid grid-cols-1" onSubmit={handleSearchSubmit}>
              <Input
                ref={inputRef}
                value={inputValue}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                autoFocus
                variant="ghost"
                size="3xl"
                prefixIcon={
                  <MagnifyingGlassIcon
                    className="size-5 text-text-secondary"
                    weight="regular"
                  />
                }
                placeholder={placeholder}
                className="min-w-0 flex-1"
              />
              <div className="p-4 pt-2">
                <Button type="submit" variant="primary" size="lg" layout="full">
                  {t('common.dataTable.search')}
                </Button>
              </div>
            </form>
          </DrawerContent>
        </Drawer>
      )}
    </>
  );
}

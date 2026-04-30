import { useEffect, useRef, useState } from 'react';
import type { DataTableAction } from '@/@types/common/data-table';
import type { Icon } from '@phosphor-icons/react';
import { MagnifyingGlassIcon } from '@phosphor-icons/react';
import { useDebouncer } from '@tanstack/react-pacer';
import { useTranslation } from 'react-i18next';
import { AdvancedFilterTrigger } from '@/components/common/data-table/advanced-filters/advanced-filter-trigger';
import { ColumnSettingsPopover } from '@/components/common/data-table/column-settings-popover';
import { EntriesCounter } from '@/components/common/data-table/data-table-action-bar/entries-counter';
import { MobileSearchDrawer } from '@/components/common/data-table/data-table-action-bar/mobile-search-drawer';
import { LimitedActionButton } from '@/components/common/limited-action-button';
import { IconButton } from '@/components/ui/icon-button';
import { Input } from '@/components/ui/input';
import { SEARCH_INPUT_DEBOUNCE_MS } from '@/constants/common/search';
import type { DataTableHook } from '@/hooks/common/data-table';
import type { UseAdvancedFiltersReturn } from '@/hooks/common/use-advanced-filters';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import type { UseColumnSettingsReturn } from '@/hooks/common/use-column-settings';
import { useMouseImmediatePress } from '@/hooks/common/use-mouse-immediate-press';
import { useDataTablePageStore } from '@/stores/data-table-page';
import { cn } from '@/utils/common/cn';

type ToolbarPanel = 'none' | 'filters' | 'columns';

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
  isFetching?: boolean;
  mobileSearchMode?: 'drawer' | 'inline';
  alwaysVisibleSearch?: boolean;
}

export function DataTableActionBar<TData>(
  props: DataTableActionBarProps<TData>
) {
  const { t } = useTranslation();
  const { isMobile, isDesktop } = useBreakpoint();
  const [toolbarPanel, setToolbarPanel] = useState<ToolbarPanel>('none');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isSearchDrawerOpen, setIsSearchDrawerOpen] = useState(false);
  const [inputValue, setInputValue] = useState(props.dataTable.searchQuery);
  const previousSearchQueryRef = useRef(props.dataTable.searchQuery);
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
  const placeholder =
    props.searchPlaceholder ?? t('common.dataTable.searchPlaceholder');

  useEffect(() => {
    if (
      props.dataTable.searchQuery === '' &&
      previousSearchQueryRef.current !== props.dataTable.searchQuery
    ) {
      debouncer.cancel();
    }

    previousSearchQueryRef.current = props.dataTable.searchQuery;
    setInputValue(props.dataTable.searchQuery);
  }, [debouncer, props.dataTable.searchQuery]);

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
    if (isMobileDrawerSearch) return;
    debouncer.maybeExecute(value);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Escape' || !isMobile) return;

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
    if (!isMobile || (!isSearchOpen && !isSearchDrawerOpen)) return;
    if (isMobileDrawerSearch && isSearchDrawerOpen) return;

    const animationFrameId = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });

    return () => {
      window.cancelAnimationFrame(animationFrameId);
    };
  }, [isMobile, isMobileDrawerSearch, isSearchDrawerOpen, isSearchOpen]);

  const shouldShowInlineSearchInput =
    props.alwaysVisibleSearch ||
    !isMobile ||
    (isMobile && mobileSearchMode === 'inline' && isSearchOpen);
  const handleSearchButtonClick = isMobileDrawerSearch
    ? handleOpenSearchDrawer
    : handleToggleSearch;
  const mouseImmediatePress = useMouseImmediatePress();
  const searchOpenPress = mouseImmediatePress.bindPress((_event) =>
    handleSearchButtonClick()
  );

  return (
    <>
      <div className="flex flex-col gap-2">
        <div className="flex flex-row items-center justify-between gap-2 md:gap-3">
          {!props.hideEntries && (
            <EntriesCounter
              totalRows={props.dataTable.totalRows}
              entriesKey={entriesKey}
              entriesIcon={props.entriesIcon}
              isLoading={props.isLoading}
              isFetching={props.isFetching}
            />
          )}
          <div
            className={cn(
              'flex items-center gap-2 md:gap-3',
              props.hideEntries && 'min-w-0 flex-1'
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
                  'min-w-0',
                  !props.alwaysVisibleSearch && !isMobile && !props.hideEntries
                    ? 'w-64 shrink-0'
                    : 'flex-1'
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
                onPointerDown={searchOpenPress.onPointerDown}
                onPointerUp={searchOpenPress.onPointerUp}
                onPointerCancel={searchOpenPress.onPointerCancel}
                onClick={searchOpenPress.onClick}
              />
            )}
            {props.customFilter}
            {props.advancedFilters && isDesktop && (
              <div>
                <AdvancedFilterTrigger
                  advancedFilters={props.advancedFilters}
                  open={toolbarPanel === 'filters'}
                  onOpenChange={(open) =>
                    setToolbarPanel(open ? 'filters' : 'none')
                  }
                />
              </div>
            )}
            {props.columnSettings && (
              <ColumnSettingsPopover
                columnSettings={props.columnSettings}
                open={toolbarPanel === 'columns'}
                onOpenChange={(open) =>
                  setToolbarPanel(open ? 'columns' : 'none')
                }
              />
            )}
            {props.action && <LimitedActionButton action={props.action} />}
          </div>
        </div>
      </div>
      {isMobileDrawerSearch && (
        <MobileSearchDrawer
          isOpen={isSearchDrawerOpen}
          onOpenChange={handleSearchDrawerOpenChange}
          inputValue={inputValue}
          onInputChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onSubmit={handleSearchSubmit}
          inputRef={inputRef}
          placeholder={placeholder}
        />
      )}
    </>
  );
}

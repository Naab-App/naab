import { useCallback, useEffect, useRef, useState } from 'react';
import type { DataTableAction } from '@/@types/common/data-table';
import type { Icon } from '@phosphor-icons/react';
import { MagnifyingGlassIcon } from '@phosphor-icons/react';
import { useDebouncer } from '@tanstack/react-pacer';
import { useTranslation } from 'react-i18next';
import { EntriesCounter } from './entries-counter';
import { MobileSearchDrawer } from './mobile-search-drawer';
import {
  AdvancedFilterPanelContent,
  AdvancedFilterTrigger
} from '@/components/common/data-table/advanced-filters/advanced-filter-trigger';
import {
  ColumnSettingsPopover,
  ColumnSettingsPopoverContent
} from '@/components/common/data-table/column-settings-popover/column-settings-popover';
import { LimitedActionButton } from '@/components/common/limited-action-button';
import {
  DynamicPopover,
  DynamicPopoverContent,
  DynamicPopoverPanel
} from '@/components/ui/dynamic-popover';
import {
  IconButton,
  IconButtonTooltipGroup
} from '@/components/ui/icon-button';
import { Input } from '@/components/ui/input';
import { SEARCH_INPUT_DEBOUNCE_MS } from '@/constants/common/search';
import type { AdvancedFiltersResultHook } from '@/hooks/common/advanced-filters';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import type { ColumnSettingsResultHook } from '@/hooks/common/column-settings';
import type { DataTableHook } from '@/hooks/common/data-table';
import type { DataTablePageResult } from '@/hooks/common/data-table-page';
import { useMouseImmediatePress } from '@/hooks/common/mouse-immediate-press';
import { usePermissions } from '@/hooks/common/permissions';
import { usePageCapabilitiesStore } from '@/stores/page-capabilities';
import { focusAutoFocusTarget } from '@/utils/common/can-auto-focus';
import { cn } from '@/utils/common/cn';

const HEADER_ACTION_TOOLTIP_DELAY_MS = 2000;

interface DataTableActionBarBaseOptions {
  hideEntries?: boolean;
  mobileSearchMode?: 'drawer' | 'inline';
  alwaysVisibleSearch?: boolean;
  hideSearch?: boolean;
}

type DataTableActionBarProps<TData> =
  | (DataTableActionBarBaseOptions & {
      dataTablePage: DataTablePageResult<TData>;
    })
  | (DataTableActionBarBaseOptions & {
      dataTable: DataTableHook<TData>;
      action?: DataTableAction;
      entriesKey?: string;
      entriesIcon?: Icon;
      customFilter?: React.ReactNode;
      searchPlaceholder?: string;
      onSearchChange?: (value: string) => void;
      columnSettings?: ColumnSettingsResultHook;
      advancedFilters?: AdvancedFiltersResultHook;
      selectionActions?: React.ReactNode;
      isLoading?: boolean;
      isFetching?: boolean;
    });

function resolveDataTableActionBarProps<TData>(
  props: DataTableActionBarProps<TData>
) {
  const hideSearch =
    props.hideSearch ??
    ('dataTablePage' in props ? props.dataTablePage.hideSearch : undefined) ??
    false;

  if ('dataTablePage' in props) {
    const page = props.dataTablePage;

    return {
      hideEntries: props.hideEntries,
      mobileSearchMode: props.mobileSearchMode,
      alwaysVisibleSearch: props.alwaysVisibleSearch,
      hideSearch,
      dataTable: page.dataTable,
      action: page.action,
      entriesKey: page.labels?.entriesKey,
      entriesIcon: page.labels?.entriesIcon,
      searchPlaceholder: page.labels?.searchPlaceholder,
      onSearchChange: page.onSearchChange,
      customFilter: page.customFilter,
      columnSettings: page.columnSettings,
      advancedFilters: page.advancedFilters,
      selectionActions: page.selectionActions,
      isLoading: page.showLoading,
      isFetching: page.isLoading
    };
  }

  return { ...props, hideSearch };
}

export function DataTableActionBar<TData>(
  props: DataTableActionBarProps<TData>
) {
  const resolved = resolveDataTableActionBarProps(props);
  const { t } = useTranslation();
  const { isMobile } = useBreakpoint();
  const permissions = usePermissions();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isSearchDrawerOpen, setIsSearchDrawerOpen] = useState(false);
  const [inputValue, setInputValue] = useState(resolved.dataTable.searchQuery);
  const previousSearchQueryRef = useRef(resolved.dataTable.searchQuery);
  const inputRef = useRef<HTMLInputElement>(null);
  const mobileSearchMode = resolved.mobileSearchMode ?? 'drawer';
  const isMobileDrawerSearch = isMobile && mobileSearchMode === 'drawer';
  const placeholder =
    resolved.searchPlaceholder ?? t('common.dataTable.searchPlaceholder');

  const applySearch = (value: string) => {
    resolved.dataTable.setSearchQuery(value);
    resolved.onSearchChange?.(value);
  };

  const debouncer = useDebouncer(
    (value: string) => {
      applySearch(value);
    },
    { wait: SEARCH_INPUT_DEBOUNCE_MS },
    () => null
  );

  useEffect(() => {
    const query = resolved.dataTable.searchQuery;
    if (query === '' && previousSearchQueryRef.current !== '') {
      debouncer.cancel();
    }
    previousSearchQueryRef.current = query;
    setInputValue(query);
  }, [debouncer, resolved.dataTable.searchQuery]);

  const handleToggleSearch = () => {
    if (isSearchOpen) {
      debouncer.cancel();
      setIsSearchOpen(false);
      setInputValue('');
      applySearch('');
      return;
    }
    setIsSearchOpen(true);
  };

  const handleSearchButtonClick = () => {
    if (isMobileDrawerSearch) {
      setInputValue(resolved.dataTable.searchQuery);
      setIsSearchDrawerOpen(true);
      return;
    }
    handleToggleSearch();
  };

  const handleSearchDrawerOpenChange = (open: boolean) => {
    setIsSearchDrawerOpen(open);
    if (!open) {
      setInputValue(resolved.dataTable.searchQuery);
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
    if (!isMobileDrawerSearch) {
      debouncer.maybeExecute(value);
    }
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

  const focusSearch = useCallback(() => {
    if (isMobileDrawerSearch) {
      setInputValue(resolved.dataTable.searchQuery);
      setIsSearchDrawerOpen(true);
      return;
    }
    if (isMobile && !isSearchOpen) {
      setIsSearchOpen(true);
      return;
    }
    focusAutoFocusTarget(inputRef.current);
  }, [isMobile, isMobileDrawerSearch, isSearchOpen, resolved.dataTable.searchQuery]);

  const setFocusSearch = usePageCapabilitiesStore(
    (state) => state.setDataTableFocusSearch
  );
  const clearFocusSearch = usePageCapabilitiesStore(
    (state) => state.clearDataTableFocusSearch
  );

  useEffect(() => {
    if (resolved.hideSearch) {
      clearFocusSearch();
      return undefined;
    }
    setFocusSearch(focusSearch);
    return clearFocusSearch;
  }, [resolved.hideSearch, focusSearch, setFocusSearch, clearFocusSearch]);

  useEffect(() => {
    if (!isMobile || (!isSearchOpen && !isSearchDrawerOpen)) return;
    if (isMobileDrawerSearch && isSearchDrawerOpen) return;
    const animationFrameId = window.requestAnimationFrame(() => {
      focusAutoFocusTarget(inputRef.current);
    });
    return () => {
      window.cancelAnimationFrame(animationFrameId);
    };
  }, [isMobile, isMobileDrawerSearch, isSearchDrawerOpen, isSearchOpen]);

  const shouldShowInlineSearchInput =
    resolved.alwaysVisibleSearch ||
    !isMobile ||
    (mobileSearchMode === 'inline' && isSearchOpen);
  const mouseImmediatePress = useMouseImmediatePress();
  const searchOpenPress = mouseImmediatePress.bindPress(() => {
    handleSearchButtonClick();
  });
  const canShowAction =
    resolved.action &&
    (!resolved.action.permission ||
      (permissions.isPermissionsReady &&
        permissions.canAccess(resolved.action.permission)));

  return (
    <>
      <div className="flex flex-row items-center justify-between gap-2 md:gap-3">
        {!resolved.hideEntries && (
          <EntriesCounter
            totalRows={resolved.dataTable.totalRows}
            entriesKey={resolved.entriesKey ?? 'common.dataTable.entries'}
            entriesIcon={resolved.entriesIcon}
            isLoading={resolved.isLoading}
            isFetching={resolved.isFetching}
          />
        )}
        <DynamicPopover>
          <div
            className={cn(
              'flex items-center gap-2 md:gap-3',
              resolved.hideEntries && 'min-w-0 flex-1'
            )}
          >
            {resolved.selectionActions}
            {!resolved.hideSearch &&
              (shouldShowInlineSearchInput ? (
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
                    !resolved.alwaysVisibleSearch &&
                      !isMobile &&
                      !resolved.hideEntries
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
              ))}
            {resolved.customFilter}
            {(resolved.advancedFilters || resolved.columnSettings) && (
              <IconButtonTooltipGroup
                openDelay={HEADER_ACTION_TOOLTIP_DELAY_MS}
                resetOpenDelayOnTriggerChange
              >
                {resolved.advancedFilters && (
                  <AdvancedFilterTrigger
                    advancedFilters={resolved.advancedFilters}
                  />
                )}
                {resolved.columnSettings && (
                  <ColumnSettingsPopover
                    columnSettings={resolved.columnSettings}
                  />
                )}
              </IconButtonTooltipGroup>
            )}
            {canShowAction && resolved.action && (
              <LimitedActionButton action={resolved.action} />
            )}
            <DynamicPopoverContent align="end" sideOffset={8}>
              {resolved.advancedFilters && (
                <DynamicPopoverPanel
                  panelId="filters"
                  className="flex h-auto max-h-[50dvh] w-max max-w-[calc(100vw-2rem)] flex-col overflow-hidden sm:max-w-4xl"
                >
                  <AdvancedFilterPanelContent
                    advancedFilters={resolved.advancedFilters}
                  />
                </DynamicPopoverPanel>
              )}
              {resolved.columnSettings && (
                <DynamicPopoverPanel
                  panelId="columns"
                  className="w-[calc(100vw-2rem)] overflow-hidden md:w-70"
                >
                  <ColumnSettingsPopoverContent
                    columnSettings={resolved.columnSettings}
                  />
                </DynamicPopoverPanel>
              )}
            </DynamicPopoverContent>
          </div>
        </DynamicPopover>
      </div>
      {isMobileDrawerSearch && !resolved.hideSearch && (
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

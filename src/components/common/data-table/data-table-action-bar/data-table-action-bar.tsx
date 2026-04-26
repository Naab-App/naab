import {
  Suspense,
  lazy,
  startTransition,
  useEffect,
  useRef,
  useState
} from 'react';
import type { ToolbarPanel } from '@/@types/common/components/data-table/data-table-action-bar';
import type { DataTableAction } from '@/@types/common/data-table';
import type { Icon } from '@phosphor-icons/react';
import {
  FunnelIcon,
  MagnifyingGlassIcon,
  SlidersHorizontalIcon
} from '@phosphor-icons/react';
import { useDebouncer } from '@tanstack/react-pacer';
import { useTranslation } from 'react-i18next';
import { EntriesCounter } from './entries-counter';
import { LimitedActionButton } from '@/components/common/limited-action-button';
import { IconButton } from '@/components/ui/icon-button';
import { Input } from '@/components/ui/input';
import { SEARCH_INPUT_DEBOUNCE_MS } from '@/constants/common/search';
import type { AdvancedFiltersResultHook } from '@/hooks/common/advanced-filters';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import type { ColumnSettingsResultHook } from '@/hooks/common/column-settings';
import type { DataTableHook } from '@/hooks/common/data-table';
import type { DataTablePageResult } from '@/hooks/common/data-table-page';
import { useMouseImmediatePress } from '@/hooks/common/mouse-immediate-press';
import { usePageCapabilitiesStore } from '@/stores/page-capabilities';
import { cn } from '@/utils/common/cn';

const LazyMobileSearchDrawer = lazy(() =>
  import('./mobile-search-drawer').then((module) => ({
    default: module.MobileSearchDrawer
  }))
);
const LazyAdvancedFilterTrigger = lazy(() =>
  import('@/components/common/data-table/advanced-filters/advanced-filter-trigger').then(
    (module) => ({
      default: module.AdvancedFilterTrigger
    })
  )
);
const LazyColumnSettingsPopover = lazy(() =>
  import('@/components/common/data-table/column-settings-popover/column-settings-popover').then(
    (module) => ({
      default: module.ColumnSettingsPopover
    })
  )
);

interface DataTableActionBarBaseOptions {
  hideEntries?: boolean;
  mobileSearchMode?: 'drawer' | 'inline';
  alwaysVisibleSearch?: boolean;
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
      isLoading?: boolean;
      isFetching?: boolean;
    });

function resolveDataTableActionBarProps<TData>(
  props: DataTableActionBarProps<TData>
) {
  if ('dataTablePage' in props) {
    return {
      hideEntries: props.hideEntries,
      mobileSearchMode: props.mobileSearchMode,
      alwaysVisibleSearch: props.alwaysVisibleSearch,
      dataTable: props.dataTablePage.dataTable,
      action: props.dataTablePage.action,
      entriesKey: props.dataTablePage.labels?.entriesKey,
      entriesIcon: props.dataTablePage.labels?.entriesIcon,
      searchPlaceholder: props.dataTablePage.labels?.searchPlaceholder,
      onSearchChange: props.dataTablePage.onSearchChange,
      customFilter: props.dataTablePage.customFilter,
      columnSettings: props.dataTablePage.columnSettings,
      advancedFilters: props.dataTablePage.advancedFilters,
      isLoading: props.dataTablePage.isInitialLoading,
      isFetching: props.dataTablePage.isDataFetching
    };
  }

  return props;
}

export function DataTableActionBar<TData>(
  props: DataTableActionBarProps<TData>
) {
  const p = resolveDataTableActionBarProps(props);
  const { t } = useTranslation();
  const { isMobile, isDesktop } = useBreakpoint();
  const [toolbarPanel, setToolbarPanel] = useState<ToolbarPanel>('none');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isSearchDrawerOpen, setIsSearchDrawerOpen] = useState(false);
  const [shouldLoadAdvancedFilters, setShouldLoadAdvancedFilters] =
    useState(false);
  const [shouldLoadColumnSettings, setShouldLoadColumnSettings] =
    useState(false);
  const [inputValue, setInputValue] = useState(p.dataTable.searchQuery);
  const previousSearchQueryRef = useRef(p.dataTable.searchQuery);
  const inputRef = useRef<HTMLInputElement>(null);
  const mobileSearchMode = p.mobileSearchMode ?? 'drawer';
  const isMobileDrawerSearch = isMobile && mobileSearchMode === 'drawer';

  const applySearch = (value: string) => {
    p.dataTable.setSearchQuery(value);
    p.onSearchChange?.(value);
  };

  const debouncer = useDebouncer(
    (value: string) => {
      applySearch(value);
    },
    { wait: SEARCH_INPUT_DEBOUNCE_MS },
    () => null
  );

  const entriesKey = p.entriesKey ?? 'common.dataTable.entries';
  const placeholder =
    p.searchPlaceholder ?? t('common.dataTable.searchPlaceholder');

  useEffect(() => {
    if (
      p.dataTable.searchQuery === '' &&
      previousSearchQueryRef.current !== p.dataTable.searchQuery
    ) {
      debouncer.cancel();
    }

    previousSearchQueryRef.current = p.dataTable.searchQuery;
    setInputValue(p.dataTable.searchQuery);
  }, [debouncer, p.dataTable.searchQuery]);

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
    setInputValue(p.dataTable.searchQuery);
    setIsSearchDrawerOpen(true);
  };

  const handleSearchDrawerOpenChange = (open: boolean) => {
    setIsSearchDrawerOpen(open);
    if (!open) {
      setInputValue(p.dataTable.searchQuery);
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

  const setFocusSearch = usePageCapabilitiesStore(
    (state) => state.setDataTableFocusSearch
  );
  const clearFocusSearch = usePageCapabilitiesStore(
    (state) => state.clearDataTableFocusSearch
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
    p.alwaysVisibleSearch ||
    !isMobile ||
    (isMobile && mobileSearchMode === 'inline' && isSearchOpen);
  const handleSearchButtonClick = isMobileDrawerSearch
    ? handleOpenSearchDrawer
    : handleToggleSearch;
  const queueAdvancedFilterLoad = () => {
    if (shouldLoadAdvancedFilters) {
      return;
    }

    startTransition(() => {
      setShouldLoadAdvancedFilters(true);
    });
  };
  const queueColumnSettingsLoad = () => {
    if (shouldLoadColumnSettings) {
      return;
    }

    startTransition(() => {
      setShouldLoadColumnSettings(true);
    });
  };
  const mouseImmediatePress = useMouseImmediatePress();
  const searchOpenPress = mouseImmediatePress.bindPress((_event) =>
    handleSearchButtonClick()
  );

  return (
    <>
      <div className="flex flex-col gap-2">
        <div className="flex flex-row items-center justify-between gap-2 md:gap-3">
          {!p.hideEntries && (
            <EntriesCounter
              totalRows={p.dataTable.totalRows}
              entriesKey={entriesKey}
              entriesIcon={p.entriesIcon}
              isLoading={p.isLoading}
              isFetching={p.isFetching}
            />
          )}
          <div
            className={cn(
              'flex items-center gap-2 md:gap-3',
              p.hideEntries && 'min-w-0 flex-1'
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
                  !p.alwaysVisibleSearch && !isMobile && !p.hideEntries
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
            {p.customFilter}
            {p.advancedFilters && isDesktop && (
              <div>
                {shouldLoadAdvancedFilters ? (
                  <Suspense fallback={null}>
                    <LazyAdvancedFilterTrigger
                      advancedFilters={p.advancedFilters}
                      open={toolbarPanel === 'filters'}
                      onOpenChange={(open) =>
                        setToolbarPanel(open ? 'filters' : 'none')
                      }
                    />
                  </Suspense>
                ) : (
                  <IconButton
                    variant="outline"
                    size="equal"
                    className={cn(
                      'relative max-md:px-3 size-10 shrink-0 overflow-visible',
                      toolbarPanel === 'filters' &&
                        'border-primary/40 bg-background-elevated'
                    )}
                    tooltip={t('common.advancedFilter.filter')}
                    icon={FunnelIcon}
                    iconProps={{ weight: 'regular', className: 'size-4.5' }}
                    onMouseEnter={queueAdvancedFilterLoad}
                    onFocus={queueAdvancedFilterLoad}
                    onClick={() => {
                      queueAdvancedFilterLoad();
                      setToolbarPanel('filters');
                    }}
                  />
                )}
              </div>
            )}
            {p.columnSettings &&
              (shouldLoadColumnSettings ? (
                <Suspense fallback={null}>
                  <LazyColumnSettingsPopover
                    columnSettings={p.columnSettings}
                    open={toolbarPanel === 'columns'}
                    onOpenChange={(open) =>
                      setToolbarPanel(open ? 'columns' : 'none')
                    }
                  />
                </Suspense>
              ) : (
                <IconButton
                  variant="outline"
                  size="equal"
                  className={cn(
                    'relative max-md:px-3 transition-colors size-10',
                    toolbarPanel === 'columns' &&
                      'border-primary/40 bg-background-elevated'
                  )}
                  tooltip={t('common.dataTable.columnSettings')}
                  icon={SlidersHorizontalIcon}
                  iconProps={{ className: 'size-4.5 shrink-0' }}
                  onMouseEnter={queueColumnSettingsLoad}
                  onFocus={queueColumnSettingsLoad}
                  onClick={() => {
                    queueColumnSettingsLoad();
                    setToolbarPanel('columns');
                  }}
                />
              ))}
            {p.action && <LimitedActionButton action={p.action} />}
          </div>
        </div>
      </div>
      {isMobileDrawerSearch && (
        <Suspense fallback={null}>
          <LazyMobileSearchDrawer
            isOpen={isSearchDrawerOpen}
            onOpenChange={handleSearchDrawerOpenChange}
            inputValue={inputValue}
            onInputChange={handleInputChange}
            onKeyDown={handleKeyDown}
            onSubmit={handleSearchSubmit}
            inputRef={inputRef}
            placeholder={placeholder}
          />
        </Suspense>
      )}
    </>
  );
}

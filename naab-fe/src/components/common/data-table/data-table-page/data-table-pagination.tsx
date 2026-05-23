import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { Button } from '@/components/ui/button';
import {
  IconButton,
  IconButtonTooltipGroup
} from '@/components/ui/icon-button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import type { DataTablePageResult } from '@/@types/common/components/data-table/data-table-page';
import { useDirection } from '@/hooks/common/direction';
import { useMouseImmediatePress } from '@/hooks/common/mouse-immediate-press';
import { usePageCapabilitiesStore } from '@/stores/page-capabilities';

interface DataTablePaginationProps<TData> {
  dataTablePage: DataTablePageResult<TData>;
  pageSizeOptions?: number[];
  documentsKey?: string;
}

const DEFAULT_PAGE_SIZE_OPTIONS = [10, 20, 30, 50, 100];

function getPageNumbers(
  currentPage: number,
  totalPages: number
): (number | 'ellipsis')[] {
  const effectiveTotalPages = Math.max(1, totalPages);
  const pages: (number | 'ellipsis')[] = [];
  if (effectiveTotalPages <= 7) {
    return Array.from({ length: effectiveTotalPages }, (_, index) => index + 1);
  }
  pages.push(1);
  if (currentPage <= 3) {
    pages.push(2, 3);
    pages.push('ellipsis');
  } else if (currentPage >= effectiveTotalPages - 2) {
    pages.push('ellipsis');
    pages.push(effectiveTotalPages - 2, effectiveTotalPages - 1);
  } else {
    pages.push('ellipsis');
    pages.push(currentPage - 1, currentPage, currentPage + 1);
    pages.push('ellipsis');
  }
  pages.push(effectiveTotalPages);

  return pages;
}

function DataTablePaginationComponent<TData>(
  props: DataTablePaginationProps<TData>
) {
  const { t } = useTranslation();
  const direction = useDirection();
  const isRtl = direction === 'rtl';
  const triggerRef = useRef<HTMLButtonElement>(null);
  const { dataTable, labels, isLoading } = props.dataTablePage;
  const pageSizeOptions = props.pageSizeOptions ?? DEFAULT_PAGE_SIZE_OPTIONS;

  const togglePageSize = useCallback(() => {
    triggerRef.current?.focus();
    triggerRef.current?.click();
  }, []);

  useEffect(() => {
    const store = usePageCapabilitiesStore.getState();
    store.setDataTableTogglePageSizeSelector(togglePageSize);

    return () => {
      store.clearDataTableTogglePageSizeSelector();
    };
  }, [togglePageSize]);

  const documentsKey =
    labels?.documentsKey ?? props.documentsKey ?? 'common.dataTable.documents';

  const PreviousIcon = isRtl ? CaretRightIcon : CaretLeftIcon;
  const NextIcon = isRtl ? CaretLeftIcon : CaretRightIcon;
  const [stableEntries, setStableEntries] = useState(() => ({
    totalRows: dataTable.totalRows,
    startEntry: dataTable.startEntry,
    endEntry: dataTable.endEntry
  }));

  useEffect(() => {
    if (isLoading) {
      return;
    }

    setStableEntries((prev) => {
      const nextEntries = {
        totalRows: dataTable.totalRows,
        startEntry: dataTable.startEntry,
        endEntry: dataTable.endEntry
      };

      if (
        prev.totalRows === nextEntries.totalRows &&
        prev.startEntry === nextEntries.startEntry &&
        prev.endEntry === nextEntries.endEntry
      ) {
        return prev;
      }

      return nextEntries;
    });
  }, [
    dataTable.endEntry,
    dataTable.startEntry,
    dataTable.totalRows,
    isLoading
  ]);

  const pageNumbers = getPageNumbers(
    dataTable.currentPage,
    dataTable.pageCount
  );
  const displayedEntries = useMemo(
    () =>
      isLoading && dataTable.totalRows === 0
        ? stableEntries
        : {
            totalRows: dataTable.totalRows,
            startEntry: dataTable.startEntry,
            endEntry: dataTable.endEntry
          },
    [
      dataTable.endEntry,
      dataTable.startEntry,
      dataTable.totalRows,
      isLoading,
      stableEntries
    ]
  );
  const mouseImmediatePress = useMouseImmediatePress();
  const previousPress = mouseImmediatePress.bindPress((_event) =>
    dataTable.goToPreviousPage()
  );
  const nextPress = mouseImmediatePress.bindPress((_event) =>
    dataTable.goToNextPage()
  );
  const displayedEntriesLabel =
    displayedEntries.totalRows > 0
      ? t('common.dataTable.showingEntries', {
          start: displayedEntries.startEntry,
          end: displayedEntries.endEntry,
          total: displayedEntries.totalRows
        })
      : '';

  return (
    <div className="flex flex-row items-center justify-between gap-2 md:gap-3 border-t border-border-default pt-3 md:pt-4">
      <TruncateText
        as="span"
        className="text-sm text-text-tertiary shrink-0 tabular-nums min-w-[120px]"
      >
        {displayedEntriesLabel}
      </TruncateText>
      <div className="flex items-center gap-1.5 md:gap-2">
        <IconButtonTooltipGroup>
          <IconButton
            variant="pagination"
            size="iconMdResponsive"
            icon={PreviousIcon}
            iconProps={{ className: 'size-4 md:size-4', weight: 'bold' }}
            tooltip={t('common.tooltips.previousPage')}
            disabled={!dataTable.canGoPrevious}
            onPointerDown={previousPress.onPointerDown}
            onPointerUp={previousPress.onPointerUp}
            onPointerCancel={previousPress.onPointerCancel}
            onClick={previousPress.onClick}
          />
          <div className="hidden sm:flex items-center gap-1.5 md:gap-2">
            {pageNumbers.map((page, index) => {
              if (page === 'ellipsis') {
                return (
                  <span
                    key={`ellipsis-${index}`}
                    className="px-1.5 md:px-2 text-text-secondary text-sm md:text-sm"
                  >
                    ...
                  </span>
                );
              }
              const isActive = page === dataTable.currentPage;
              const pageNumberPress = mouseImmediatePress.bindPress((_event) =>
                dataTable.goToPage(page)
              );

              return (
                <Button
                  key={page}
                  variant={isActive ? 'paginationActive' : 'pagination'}
                  size="paginationPage"
                  className={isActive ? 'pointer-events-none' : undefined}
                  onPointerDown={pageNumberPress.onPointerDown}
                  onPointerUp={pageNumberPress.onPointerUp}
                  onPointerCancel={pageNumberPress.onPointerCancel}
                  onClick={pageNumberPress.onClick}
                >
                  <TruncateText className="text-inherit tabular-nums">
                    {page}
                  </TruncateText>
                </Button>
              );
            })}
          </div>
          <IconButton
            variant="pagination"
            size="iconMdResponsive"
            icon={NextIcon}
            iconProps={{ className: 'size-4 md:size-4', weight: 'bold' }}
            tooltip={t('common.tooltips.nextPage')}
            disabled={!dataTable.canGoNext}
            onPointerDown={nextPress.onPointerDown}
            onPointerUp={nextPress.onPointerUp}
            onPointerCancel={nextPress.onPointerCancel}
            onClick={nextPress.onClick}
          />
        </IconButtonTooltipGroup>
      </div>
      <Select
        value={String(dataTable.pageSize)}
        onValueChange={(value) => dataTable.setPageSize(Number(value))}
      >
        <SelectTrigger
          ref={triggerRef}
          className="w-auto h-9 md:h-10 text-sm md:text-sm ps-2.5 md:ps-3 pe-2 min-w-[130px]"
        >
          <SelectValue>
            <TruncateText as="span" className="sm:hidden tabular-nums">
              {dataTable.pageSize}
            </TruncateText>
            <TruncateText as="span" className="hidden sm:inline">
              {t(documentsKey, { count: dataTable.pageSize })}
            </TruncateText>
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {pageSizeOptions.map((size) => (
            <SelectItem key={size} value={String(size)}>
              <TruncateText>{t(documentsKey, { count: size })}</TruncateText>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function areDataTablePaginationPropsEqual<TData>(
  previous: DataTablePaginationProps<TData>,
  next: DataTablePaginationProps<TData>
): boolean {
  const previousPage = previous.dataTablePage;
  const nextPage = next.dataTablePage;
  const previousDataTable = previousPage.dataTable;
  const nextDataTable = nextPage.dataTable;

  return (
    previous.pageSizeOptions === next.pageSizeOptions &&
    previous.documentsKey === next.documentsKey &&
    previousPage.labels === nextPage.labels &&
    previousPage.isLoading === nextPage.isLoading &&
    previousDataTable.totalRows === nextDataTable.totalRows &&
    previousDataTable.startEntry === nextDataTable.startEntry &&
    previousDataTable.endEntry === nextDataTable.endEntry &&
    previousDataTable.currentPage === nextDataTable.currentPage &&
    previousDataTable.pageCount === nextDataTable.pageCount &&
    previousDataTable.pageSize === nextDataTable.pageSize &&
    previousDataTable.canGoPrevious === nextDataTable.canGoPrevious &&
    previousDataTable.canGoNext === nextDataTable.canGoNext &&
    previousDataTable.goToPreviousPage === nextDataTable.goToPreviousPage &&
    previousDataTable.goToNextPage === nextDataTable.goToNextPage &&
    previousDataTable.goToPage === nextDataTable.goToPage &&
    previousDataTable.setPageSize === nextDataTable.setPageSize
  );
}

export const DataTablePagination = memo(
  DataTablePaginationComponent,
  areDataTablePaginationPropsEqual
) as typeof DataTablePaginationComponent;

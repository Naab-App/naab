import { memo, useCallback, useEffect, useRef } from 'react';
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
import type { DataTablePageResult } from '@/hooks/common/data-table-page';
import { useDirection } from '@/hooks/common/direction';
import { useMouseImmediatePress } from '@/hooks/common/mouse-immediate-press';
import { usePageCapabilitiesStore } from '@/stores/page-capabilities';

interface DataTablePaginationProps<TData> {
  dataTablePage: DataTablePageResult<TData>;
  pageSizeOptions?: number[];
}

const DEFAULT_PAGE_SIZE_OPTIONS = [10, 20, 30, 50, 100];

function getPageNumbers(
  currentPage: number,
  totalPages: number
): (number | 'ellipsis')[] {
  const total = Math.max(1, totalPages);
  if (total <= 7) {
    return Array.from({ length: total }, (_, index) => index + 1);
  }
  const pages: (number | 'ellipsis')[] = [1];
  if (currentPage <= 3) {
    pages.push(2, 3, 'ellipsis');
  } else if (currentPage >= total - 2) {
    pages.push('ellipsis', total - 2, total - 1);
  } else {
    pages.push('ellipsis', currentPage - 1, currentPage, currentPage + 1, 'ellipsis');
  }
  pages.push(total);

  return pages;
}

function DataTablePaginationComponent<TData>(
  props: DataTablePaginationProps<TData>
) {
  const { t } = useTranslation();
  const isRtl = useDirection() === 'rtl';
  const triggerRef = useRef<HTMLButtonElement>(null);
  const { dataTable, labels, isLoading } = props.dataTablePage;
  const pageSizeOptions = props.pageSizeOptions ?? DEFAULT_PAGE_SIZE_OPTIONS;
  const documentsKey =
    labels?.documentsKey ?? 'common.dataTable.documents';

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

  const displayedEntriesRef = useRef({
    totalRows: dataTable.totalRows,
    startEntry: dataTable.startEntry,
    endEntry: dataTable.endEntry
  });
  if (!isLoading || dataTable.totalRows > 0) {
    displayedEntriesRef.current = {
      totalRows: dataTable.totalRows,
      startEntry: dataTable.startEntry,
      endEntry: dataTable.endEntry
    };
  }
  const displayedEntries = displayedEntriesRef.current;

  const pageNumbers = getPageNumbers(
    dataTable.currentPage,
    dataTable.pageCount
  );
  const mouseImmediatePress = useMouseImmediatePress();
  const previousPress = mouseImmediatePress.bindPress(() =>
    dataTable.goToPreviousPage()
  );
  const nextPress = mouseImmediatePress.bindPress(() =>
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
            icon={isRtl ? CaretRightIcon : CaretLeftIcon}
            iconProps={{ className: 'size-4', weight: 'bold' }}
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
                    className="px-1.5 md:px-2 text-text-secondary text-sm"
                  >
                    ...
                  </span>
                );
              }
              const isActive = page === dataTable.currentPage;
              const pageNumberPress = mouseImmediatePress.bindPress(() =>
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
            icon={isRtl ? CaretLeftIcon : CaretRightIcon}
            iconProps={{ className: 'size-4', weight: 'bold' }}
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
          className="w-auto h-9 md:h-10 text-sm ps-2.5 md:ps-3 pe-2 min-w-[130px]"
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
  if (
    previous.pageSizeOptions !== next.pageSizeOptions ||
    previous.dataTablePage.labels !== next.dataTablePage.labels ||
    previous.dataTablePage.isLoading !== next.dataTablePage.isLoading
  ) {
    return false;
  }

  const previousDataTable = previous.dataTablePage.dataTable;
  const nextDataTable = next.dataTablePage.dataTable;

  return (
    previousDataTable.totalRows === nextDataTable.totalRows &&
    previousDataTable.startEntry === nextDataTable.startEntry &&
    previousDataTable.endEntry === nextDataTable.endEntry &&
    previousDataTable.currentPage === nextDataTable.currentPage &&
    previousDataTable.pageCount === nextDataTable.pageCount &&
    previousDataTable.pageSize === nextDataTable.pageSize &&
    previousDataTable.canGoPrevious === nextDataTable.canGoPrevious &&
    previousDataTable.canGoNext === nextDataTable.canGoNext
  );
}

export const DataTablePagination = memo(
  DataTablePaginationComponent,
  areDataTablePaginationPropsEqual
) as typeof DataTablePaginationComponent;

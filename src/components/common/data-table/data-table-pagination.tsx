import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/icon-button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import type { DataTableHook } from '@/hooks/common/data-table';
import { useMouseImmediatePress } from '@/hooks/common/use-mouse-immediate-press';
import { useDirection } from '@/hooks/common/use-direction';
import { useDataTablePageStore } from '@/stores/data-table-page';

interface DataTablePaginationLabels {
  previousLabel?: string;
  nextLabel?: string;
  documentsKey?: string;
}

interface DataTablePaginationProps<TData> {
  dataTable: DataTableHook<TData>;
  labels?: DataTablePaginationLabels;
  previousLabel?: string;
  nextLabel?: string;
  pageSizeOptions?: number[];
  documentsKey?: string;
  isLoading?: boolean;
}

function getPageNumbers(
  currentPage: number,
  totalPages: number
): (number | 'ellipsis')[] {
  const effectiveTotalPages = Math.max(1, totalPages);
  const pages: (number | 'ellipsis')[] = [];
  if (effectiveTotalPages <= 7) {
    for (let i = 1; i <= effectiveTotalPages; i++) {
      pages.push(i);
    }

    return pages;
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

export function DataTablePagination<TData>(
  props: DataTablePaginationProps<TData>
) {
  const { t } = useTranslation();
  const direction = useDirection();
  const isRtl = direction === 'rtl';
  const pageSizeOptions = props.pageSizeOptions || [10, 20, 30, 50, 100];
  const triggerRef = useRef<HTMLButtonElement>(null);

  const togglePageSize = useCallback(() => {
    triggerRef.current?.focus();
    triggerRef.current?.click();
  }, []);

  useEffect(() => {
    const store = useDataTablePageStore.getState();
    store.setTogglePageSizeSelector(togglePageSize);

    return () => {
      store.clearTogglePageSizeSelector();
    };
  }, [togglePageSize]);

  const documentsKey =
    props.labels?.documentsKey ??
    props.documentsKey ??
    'common.dataTable.documents';

  const PreviousIcon = isRtl ? CaretRightIcon : CaretLeftIcon;
  const NextIcon = isRtl ? CaretLeftIcon : CaretRightIcon;
  const [stableEntries, setStableEntries] = useState(() => ({
    totalRows: props.dataTable.totalRows,
    startEntry: props.dataTable.startEntry,
    endEntry: props.dataTable.endEntry
  }));

  useEffect(() => {
    if (props.isLoading) {
      return;
    }

    setStableEntries((prev) => {
      const nextEntries = {
        totalRows: props.dataTable.totalRows,
        startEntry: props.dataTable.startEntry,
        endEntry: props.dataTable.endEntry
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
    props.dataTable.endEntry,
    props.dataTable.startEntry,
    props.dataTable.totalRows,
    props.isLoading
  ]);

  const pageNumbers = getPageNumbers(
    props.dataTable.currentPage,
    props.dataTable.pageCount
  );
  const displayedEntries = useMemo(
    () =>
      props.isLoading && props.dataTable.totalRows === 0
        ? stableEntries
        : {
            totalRows: props.dataTable.totalRows,
            startEntry: props.dataTable.startEntry,
            endEntry: props.dataTable.endEntry
          },
    [
      props.dataTable.endEntry,
      props.dataTable.startEntry,
      props.dataTable.totalRows,
      props.isLoading,
      stableEntries
    ]
  );
  const mouseImmediatePress = useMouseImmediatePress();
  const previousPress = mouseImmediatePress.bindPress((_event) =>
    props.dataTable.goToPreviousPage()
  );
  const nextPress = mouseImmediatePress.bindPress((_event) =>
    props.dataTable.goToNextPage()
  );

  return (
    <div className="flex flex-row items-center justify-between gap-2 md:gap-3 border-t border-border-default pt-3 md:pt-4">
      <span className="text-sm text-text-tertiary shrink-0 tabular-nums min-w-[120px]">
        {displayedEntries.totalRows > 0 &&
          t('common.dataTable.showingEntries', {
            start: displayedEntries.startEntry,
            end: displayedEntries.endEntry,
            total: displayedEntries.totalRows
          })}
      </span>
      <div className="flex items-center gap-1.5 md:gap-2">
        <IconButton
          variant="pagination"
          size="iconMdResponsive"
          icon={PreviousIcon}
          iconProps={{ className: 'size-4 md:size-4', weight: 'bold' }}
          tooltip={t('common.tooltips.previousPage')}
          disabled={!props.dataTable.canGoPrevious}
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
            const isActive = page === props.dataTable.currentPage;
            const pageNumberPress = mouseImmediatePress.bindPress((_event) =>
              props.dataTable.goToPage(page)
            );

            return (
              <Button
                key={page}
                variant={isActive ? 'paginationActive' : 'pagination'}
                size="iconMdResponsive"
                className={isActive ? 'pointer-events-none' : undefined}
                onPointerDown={pageNumberPress.onPointerDown}
                onPointerUp={pageNumberPress.onPointerUp}
                onPointerCancel={pageNumberPress.onPointerCancel}
                onClick={pageNumberPress.onClick}
              >
                {page}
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
          disabled={!props.dataTable.canGoNext}
          onPointerDown={nextPress.onPointerDown}
          onPointerUp={nextPress.onPointerUp}
          onPointerCancel={nextPress.onPointerCancel}
          onClick={nextPress.onClick}
        />
      </div>
      <Select
        value={String(props.dataTable.pageSize)}
        onValueChange={(value) => props.dataTable.setPageSize(Number(value))}
      >
        <SelectTrigger
          ref={triggerRef}
          className="w-auto h-9 md:h-10 text-sm md:text-sm px-2.5 md:px-3 min-w-[130px]"
        >
          <SelectValue>
            <span className="sm:hidden">{props.dataTable.pageSize}</span>
            <span className="hidden sm:inline">
              {t(documentsKey, { count: props.dataTable.pageSize })}
            </span>
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {pageSizeOptions.map((size) => (
            <SelectItem key={size} value={String(size)}>
              {t(documentsKey, { count: size })}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

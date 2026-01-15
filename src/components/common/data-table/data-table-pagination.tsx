import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import type { DataTableHook } from '@/hooks/common/data-table';
import { useDirection } from '@/hooks/common/use-direction';

interface DataTablePaginationProps<TData> {
  dataTable: DataTableHook<TData>;
  previousLabel?: string;
  nextLabel?: string;
  pageSizeOptions?: number[];
  documentsLabel?: string;
  documentsSingularLabel?: string;
}

interface DataTablePaginationComponentProps<TData> {
  props: DataTablePaginationProps<TData>;
}

function getPageNumbers(
  currentPage: number,
  totalPages: number
): (number | 'ellipsis')[] {
  const pages: (number | 'ellipsis')[] = [];

  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) {
      pages.push(i);
    }
    return pages;
  }

  pages.push(1);

  if (currentPage <= 3) {
    pages.push(2, 3);
    pages.push('ellipsis');
  } else if (currentPage >= totalPages - 2) {
    pages.push('ellipsis');
    pages.push(totalPages - 2, totalPages - 1);
  } else {
    pages.push('ellipsis');
    pages.push(currentPage - 1, currentPage, currentPage + 1);
    pages.push('ellipsis');
  }

  pages.push(totalPages);

  return pages;
}

export function DataTablePagination<TData>(
  props: DataTablePaginationComponentProps<TData>
) {
  const { t } = useTranslation();
  const paginationProps = props.props;
  const direction = useDirection();
  const isRtl = direction === 'rtl';

  const previousLabel = paginationProps.previousLabel || 'Previous';
  const nextLabel = paginationProps.nextLabel || 'Next';
  const pageSizeOptions = paginationProps.pageSizeOptions || [
    8, 16, 24, 50, 100
  ];
  const documentsLabel =
    paginationProps.documentsLabel || t('common.dataTable.documents');
  const documentsSingularLabel =
    paginationProps.documentsSingularLabel ||
    t('common.dataTable.documentsSingular');

  const getDocumentsLabel = (count: number) => {
    if (count === 1) {
      return documentsSingularLabel;
    }
    return documentsLabel;
  };

  const PreviousIcon = isRtl ? CaretRightIcon : CaretLeftIcon;
  const NextIcon = isRtl ? CaretLeftIcon : CaretRightIcon;

  const pageNumbers = getPageNumbers(
    paginationProps.dataTable.currentPage,
    paginationProps.dataTable.pageCount
  );

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-border-default pt-4">
      <span className="text-sm text-text-tertiary sm:hidden">
        {paginationProps.dataTable.currentPage} /{' '}
        {paginationProps.dataTable.pageCount}
      </span>
      <div className="hidden sm:block" />
      <div className="flex items-center gap-2">
        <Button
          variant="pagination"
          size="equal"
          aria-label={previousLabel}
          disabled={!paginationProps.dataTable.canGoPrevious}
          onClick={paginationProps.dataTable.goToPreviousPage}
        >
          <PreviousIcon className="size-4" weight="bold" />
        </Button>
        <div className="hidden sm:flex items-center gap-2">
          {pageNumbers.map((page, index) => {
            if (page === 'ellipsis') {
              return (
                <span
                  key={`ellipsis-${index}`}
                  className="px-2 text-text-secondary"
                >
                  ...
                </span>
              );
            }
            const isActive = page === paginationProps.dataTable.currentPage;
            return (
              <Button
                key={page}
                variant={isActive ? 'paginationActive' : 'pagination'}
                size="equal"
                className={isActive ? 'pointer-events-none' : ''}
                onClick={() => paginationProps.dataTable.goToPage(page)}
              >
                {page}
              </Button>
            );
          })}
        </div>
        <Button
          variant="pagination"
          size="equal"
          aria-label={nextLabel}
          disabled={!paginationProps.dataTable.canGoNext}
          onClick={paginationProps.dataTable.goToNextPage}
        >
          <NextIcon className="size-4" weight="bold" />
        </Button>
      </div>
      <Select
        value={String(paginationProps.dataTable.pageSize)}
        onValueChange={(value) =>
          paginationProps.dataTable.setPageSize(Number(value))
        }
      >
        <SelectTrigger className="w-auto h-10 text-sm">
          <SelectValue>
            {paginationProps.dataTable.pageSize}{' '}
            {getDocumentsLabel(paginationProps.dataTable.pageSize)}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {pageSizeOptions.map((size) => (
            <SelectItem key={size} value={String(size)}>
              {size} {getDocumentsLabel(size)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

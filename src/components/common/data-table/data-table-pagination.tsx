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
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';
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
  props: DataTablePaginationProps<TData>
) {
  const { t } = useTranslation();
  const direction = useDirection();
  const isRtl = direction === 'rtl';
  const pageSizeOptions = props.pageSizeOptions || [10, 20, 30, 50, 100];
  const documentsLabel =
    props.documentsLabel || t('common.dataTable.documents');
  const documentsSingularLabel =
    props.documentsSingularLabel || t('common.dataTable.documentsSingular');

  const getDocumentsLabel = (count: number) => {
    if (count === 1) {
      return documentsSingularLabel;
    }
    return documentsLabel;
  };

  const PreviousIcon = isRtl ? CaretRightIcon : CaretLeftIcon;
  const NextIcon = isRtl ? CaretLeftIcon : CaretRightIcon;
  const pageNumbers = getPageNumbers(
    props.dataTable.currentPage,
    props.dataTable.pageCount
  );
  return (
    <div className="flex flex-row items-center justify-between gap-2 md:gap-3 border-t border-border-default pt-3 md:pt-4">
      <span className="text-sm md:text-sm text-text-tertiary shrink-0">
        {props.dataTable.currentPage} / {props.dataTable.pageCount}
      </span>
      <div className="flex items-center gap-1.5 md:gap-2">
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="pagination"
                  size="equal"
                  className="size-9 md:size-10"
                  aria-label={t('common.tooltips.previousPage')}
                  disabled={!props.dataTable.canGoPrevious}
                  onClick={props.dataTable.goToPreviousPage}
                />
              }
            >
              <PreviousIcon className="size-4 md:size-4" weight="bold" />
            </TooltipTrigger>
            <TooltipContent>{t('common.tooltips.previousPage')}</TooltipContent>
          </Tooltip>
        </TooltipProvider>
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
            return (
              <Button
                key={page}
                variant={isActive ? 'paginationActive' : 'pagination'}
                size="equal"
                className={`size-9 md:size-10 text-sm md:text-sm ${isActive ? 'pointer-events-none' : ''}`}
                onClick={() => props.dataTable.goToPage(page)}
              >
                {page}
              </Button>
            );
          })}
        </div>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="pagination"
                  size="equal"
                  className="size-9 md:size-10"
                  aria-label={t('common.tooltips.nextPage')}
                  disabled={!props.dataTable.canGoNext}
                  onClick={props.dataTable.goToNextPage}
                />
              }
            >
              <NextIcon className="size-4 md:size-4" weight="bold" />
            </TooltipTrigger>
            <TooltipContent>{t('common.tooltips.nextPage')}</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
      <Select
        value={String(props.dataTable.pageSize)}
        onValueChange={(value) => props.dataTable.setPageSize(Number(value))}
      >
        <SelectTrigger className="w-auto h-9 md:h-10 text-sm md:text-sm px-2.5 md:px-3">
          <SelectValue>
            {props.dataTable.pageSize}{' '}
            <span className="hidden sm:inline">
              {getDocumentsLabel(props.dataTable.pageSize)}
            </span>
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

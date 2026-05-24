import { DataTablePage } from '@/components/common/data-table/data-table-page/data-table-page';
import { StockBranchFilter } from '@/components/pages/_app/stock/stock-branch-filter';
import type { StockPageHook } from '@/hooks/pages/_app/stock-page';

interface StockTableProps {
  stockPage: StockPageHook;
}

export function StockTable(props: StockTableProps) {
  return (
    <DataTablePage
      {...props.stockPage.dataTablePageProps}
      customFilter={
        props.stockPage.stockFilters.isSingleBranchMode ? null : (
          <StockBranchFilter
            stockFilters={props.stockPage.stockFilters}
            disabled={props.stockPage.dataTablePageProps.isFetching}
          />
        )
      }
    />
  );
}

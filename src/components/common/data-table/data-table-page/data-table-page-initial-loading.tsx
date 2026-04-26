import { useTranslation } from 'react-i18next';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import type { DataTablePageResult } from '@/hooks/common/data-table-page';
import { cn } from '@/utils/common/cn';

interface DataTablePageInitialLoadingProps<TData> {
  dataTablePage: DataTablePageResult<TData>;
}

export function DataTablePageInitialLoading<TData>({
  dataTablePage
}: DataTablePageInitialLoadingProps<TData>) {
  const { t } = useTranslation();
  const isActive = dataTablePage.shouldShowLoadingState;

  return (
    <div
      className={cn(
        'absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-background/40 transition-opacity duration-300 ease-out',
        isActive ? 'opacity-100' : 'pointer-events-none opacity-0'
      )}
    >
      <LoadingSpinner color="primary" size="xs" removePadding />
      <span className="sr-only">{t('common.tooltips.loading')}</span>
    </div>
  );
}

import { FunnelSimpleIcon, UsersIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { DataTableActionBar } from '@/components/common/data-table/data-table-action-bar';
import { DataTableCore } from '@/components/common/data-table/data-table-core';
import { DataTableSkeleton } from '@/components/common/data-table/data-table-skeleton';
import { TableLoadingOverlay } from '@/components/common/table-loading-overlay';
import { AllPatientsTableFooter } from '@/components/pages/_app/dashboard/all-patients-table-section/table-footer';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import { useInitialSkeleton } from '@/hooks/common/use-initial-skeleton';
import {
  type PatientRow,
  useAllPatientsTable
} from '@/hooks/pages/_app/dashboard/all-patients-table';
import { cn } from '@/utils/common/cn';

interface AllPatientsTableSectionProps {
  showInitialSkeleton?: boolean;
}

export function AllPatientsTableSection(props: AllPatientsTableSectionProps) {
  const { t } = useTranslation();
  const { isMobile } = useBreakpoint();
  const allPatientsTable = useAllPatientsTable();
  const showInitialSkeleton = useInitialSkeleton({
    enabled: props.showInitialSkeleton
  });
  const isTransitioning =
    allPatientsTable.isLoading || allPatientsTable.isPlaceholderData;
  const shouldShowSkeleton =
    showInitialSkeleton || (allPatientsTable.isLoading && allPatientsTable.patients.length === 0);
  const handlePatientRowClick = (row: PatientRow) => {
    allPatientsTable.handleRowClick(row.id);
  };

  return (
    <Card
      gap="dashboardDense"
      className="h-full !gap-0"
      aria-busy={isTransitioning}
    >
      <CardHeader className="flex flex-col gap-y-0 mb-4">
        <CardTitle>{t('dashboard.allCustomers.title')}</CardTitle>
        <CardDescription>
          {t('dashboard.allCustomers.subtitle')}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <DataTableActionBar
          dataTable={allPatientsTable.dataTable}
          searchPlaceholder={t('common.dataTable.searchPlaceholders.patients')}
          onSearchChange={allPatientsTable.handleSearchChange}
          mobileSearchMode="inline"
          alwaysVisibleSearch
          hideEntries
          isLoading={shouldShowSkeleton}
          customFilter={
            <Select
              value={allPatientsTable.statusFilter}
              onValueChange={(value) => {
                allPatientsTable.setStatusFilter(
                  value as 'all' | 'active' | 'inactive'
                );
              }}
            >
              {isMobile ? (
                <SelectTrigger className="size-10 px-0 justify-center shrink-0 [&>svg:last-child]:hidden">
                  <FunnelSimpleIcon className="size-4" weight="bold" />
                </SelectTrigger>
              ) : (
                <SelectTrigger className="min-w-45">
                  <SelectValue
                    placeholder={t(
                      'dashboard.allCustomers.filters.statusPlaceholder'
                    )}
                  />
                </SelectTrigger>
              )}
              <SelectContent
                align={isMobile ? 'end' : undefined}
                className="w-full"
              >
                <SelectItem value="all">
                  {t('dashboard.allCustomers.filters.allStatuses')}
                </SelectItem>
                {Object.entries(allPatientsTable.statusMeta).map(
                  ([value, meta]) => (
                    <SelectItem key={value} value={value} className="w-full">
                      {meta.label}
                    </SelectItem>
                  )
                )}
              </SelectContent>
            </Select>
          }
        />
        <div className="relative flex-1 min-h-[240px]">
          {shouldShowSkeleton ? (
            <DataTableSkeleton
              table={allPatientsTable.dataTable.table}
              rowCount={4}
              rowHeight={45}
              containerClassName="h-full"
              headerClassName="bg-transparent [&_tr]:border-b [&_tr]:border-border-default"
              headerRowClassName="bg-transparent border-b border-border-default hover:bg-transparent"
              headerCellClassName="text-black"
            />
          ) : (
            <>
              <div
                className={cn(
                  'rounded-lg md:rounded-xl overflow-hidden transition-opacity duration-300 ease-out h-full',
                  isTransitioning && 'opacity-40 pointer-events-none'
                )}
              >
                <DataTableCore
                  dataTable={allPatientsTable.dataTable}
                  containerClassName="h-full"
                  headerClassName="bg-transparent [&_tr]:border-b [&_tr]:border-border-default"
                  headerRowClassName="bg-transparent border-b border-border-default hover:bg-transparent"
                  headerCellClassName="text-black"
                  labels={{
                    emptyTitle: t('dashboard.allCustomers.table.emptyMessage'),
                    emptyDescription: t(
                      'dashboard.allCustomers.table.emptyDescription'
                    ),
                    emptyIcon: UsersIcon
                  }}
                  onRowClick={handlePatientRowClick}
                />
              </div>
              <TableLoadingOverlay isActive={isTransitioning} />
            </>
          )}
        </div>
      </CardContent>
      <CardFooter
        className={cn(
          'w-full mt-auto p-0 md:p-0',
          (isTransitioning || shouldShowSkeleton) && 'pointer-events-none'
        )}
      >
        <AllPatientsTableFooter allPatientsTable={allPatientsTable} />
      </CardFooter>
    </Card>
  );
}

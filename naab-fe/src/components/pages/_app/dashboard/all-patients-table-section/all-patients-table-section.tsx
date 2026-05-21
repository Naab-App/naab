import { FunnelSimpleIcon, UsersIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { DataTableActionBar } from '@/components/common/data-table/data-table-action-bar/data-table-action-bar';
import { DataTableCore } from '@/components/common/data-table/data-table-core/data-table-core';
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
import { useBreakpoint } from '@/hooks/common/breakpoint';
import {
  type PatientRow,
  useAllPatientsTable
} from '@/hooks/pages/_app/dashboard/all-patients-table';
import { cn } from '@/utils/common/cn';
import type { PatientActivityFilter } from '@/utils/common/patient-activity-filter';

export function AllPatientsTableSection() {
  const { t } = useTranslation();
  const { isMobile } = useBreakpoint();
  const allPatientsTable = useAllPatientsTable();
  const isTransitioning = allPatientsTable.showLoadingState;
  const handlePatientRowClick = (row: PatientRow) => {
    allPatientsTable.handleRowClick(row.id);
  };

  return (
    <Card gap="dashboardDense" className="h-full !gap-0 @container">
      <CardHeader className="flex flex-col gap-y-0 mb-4">
        <CardTitle>{t('dashboard.allCustomers.title')}</CardTitle>
        <CardDescription className="hidden md:block">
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
          customFilter={
            <Select
              value={allPatientsTable.activityFilter}
              onValueChange={(value) => {
                allPatientsTable.setActivityFilter(
                  value as PatientActivityFilter
                );
              }}
            >
              {isMobile ? (
                <SelectTrigger
                  showChevron={false}
                  className="size-10 shrink-0 p-0 ps-0 pe-0 justify-center [&>span]:contents"
                >
                  <FunnelSimpleIcon className="size-4 shrink-0" weight="bold" />
                </SelectTrigger>
              ) : (
                <SelectTrigger className="w-auto min-w-45 shrink-0">
                  <SelectValue
                    placeholder={t(
                      'dashboard.allCustomers.filters.activityPlaceholder'
                    )}
                  />
                </SelectTrigger>
              )}
              <SelectContent align={isMobile ? 'end' : undefined}>
                <SelectItem value="all">
                  {t('dashboard.allCustomers.filters.allPatients')}
                </SelectItem>
                {allPatientsTable.activityFilterOptions.map((option) => (
                  <SelectItem
                    key={option.value}
                    value={option.value}
                    className="w-full"
                  >
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          }
        />
        <div className="relative flex-1 min-h-[240px]">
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
                criteriaEmptyTitle: t('common.dataTable.criteriaEmptyTitle'),
                criteriaEmptyDescription: t(
                  'common.dataTable.criteriaEmptyDescription'
                ),
                emptyIcon: UsersIcon
              }}
              isSourceEmpty={allPatientsTable.isSourceEmpty}
              onRowClick={handlePatientRowClick}
            />
          </div>
          <TableLoadingOverlay isActive={isTransitioning} />
        </div>
      </CardContent>
      <CardFooter
        className={cn(
          'w-full mt-auto p-0 md:p-0',
          isTransitioning && 'pointer-events-none'
        )}
      >
        <AllPatientsTableFooter allPatientsTable={allPatientsTable} />
      </CardFooter>
    </Card>
  );
}

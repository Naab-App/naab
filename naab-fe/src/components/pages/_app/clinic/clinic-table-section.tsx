import { DataTablePage } from '@/components/common/data-table/data-table-page/data-table-page';
import { DataTableTabsSection } from '@/components/common/data-table/data-table-tabs-section';
import type { ClinicTableSectionHook } from '@/hooks/pages/_app/clinic/clinic-table-section';

interface ClinicTableSectionProps {
  clinicTableSection: ClinicTableSectionHook;
}

export function ClinicTableSection(props: ClinicTableSectionProps) {
  if (!props.clinicTableSection.isPermissionsReady) {
    return null;
  }

  if (!props.clinicTableSection.hasVisibleTabs) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center px-6 py-12">
        <div className="flex max-w-md flex-col items-center gap-2 text-center">
          <h2 className="text-lg font-semibold text-text-primary">
            {props.clinicTableSection.noSectionsTitle}
          </h2>
          <p className="text-sm text-text-secondary">
            {props.clinicTableSection.noSectionsDescription}
          </p>
        </div>
      </div>
    );
  }

  return (
    <DataTableTabsSection
      tabs={props.clinicTableSection.tabs.tabs}
      activeTab={props.clinicTableSection.tabFilter}
      onTabChange={props.clinicTableSection.handleTabFilterChange}
    >
      <DataTablePage
        {...props.clinicTableSection.activeDataTableProps}
        containerClassName={props.clinicTableSection.tableContainerClassName}
      />
    </DataTableTabsSection>
  );
}

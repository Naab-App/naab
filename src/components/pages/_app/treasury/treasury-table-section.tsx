import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DataTableCore } from '@/components/common/data-table';
import { useDataTable } from '@/hooks/common/data-table';
import { useTreasuryTables } from '@/hooks/pages/_app/treasury';

export function TreasuryTableSection() {
  const treasuryTables = useTreasuryTables();
  const isTopDoctorsTab = treasuryTables.tabFilter === 'top-doctors';

  const dentistsDataTable = useDataTable({
    columns: treasuryTables.dentistColumns,
    data: treasuryTables.dentistsData,
    pageSize: 10
  });

  const transactionsDataTable = useDataTable({
    columns: treasuryTables.transactionColumns,
    data: treasuryTables.transactionsData,
    pageSize: 10
  });

  const currentLabels = isTopDoctorsTab
    ? treasuryTables.labels.topDoctors
    : treasuryTables.labels.transactions;

  return (
    <div className="flex flex-col h-full w-full p-6 pt-0">
      <Tabs
        value={treasuryTables.tabFilter}
        onValueChange={treasuryTables.handleTabFilterChange}
        className="w-full"
      >
        <TabsList className="gap-2 bg-transparent p-0">
          {treasuryTables.tabs.tabs.map((tab) => (
            <TabsTrigger
              key={tab.value}
              value={tab.value}
              className="data-[state=active]:bg-primary/10 data-[state=active]:text-primary px-4 py-2 rounded-lg transition-colors"
            >
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <div className="mt-6">
        {isTopDoctorsTab ? (
          <DataTableCore
            dataTable={dentistsDataTable}
            emptyTitle={currentLabels.emptyTitle}
            emptyDescription={currentLabels.emptyDescription}
            emptyIcon={currentLabels.emptyIcon}
          />
        ) : (
          <DataTableCore
            dataTable={transactionsDataTable}
            emptyTitle={currentLabels.emptyTitle}
            emptyDescription={currentLabels.emptyDescription}
            emptyIcon={currentLabels.emptyIcon}
          />
        )}
      </div>
    </div>
  );
}

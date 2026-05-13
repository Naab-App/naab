import { lazy } from 'react';
import { useLoaderData } from '@tanstack/react-router';
import { DeferredLazyRender } from '@/components/common/deferred-lazy-render';
import { DataTablePage } from '@/components/common/data-table/data-table-page/data-table-page';
import { ScrollableCardStrip } from '@/components/common/scrollable-card-strip';
import { StatCard } from '@/components/common/stat-card/stat-card';
import { useFamilyDetail } from '@/hooks/pages/_app/family-detail';

const loadFamilyDetailsDialogModule = () =>
  import('@/components/dialogts/pages/_app/families/families-dialog/family-details-dialog');

const LazyFamilyDetailsDialog = lazy(() =>
  loadFamilyDetailsDialogModule().then((module) => ({
    default: module.FamilyDetailsDialog
  }))
);

export function FamilyDetailPage() {
  const familyData = useLoaderData({ from: '/_app/families_/$familyId' });
  const familyDetail = useFamilyDetail({ familyData });
  const family = familyDetail.family;

  if (!family) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="h-1 w-32 animate-pulse rounded-full bg-muted" />
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 w-full flex-col overflow-hidden">
      <section className="shrink-0 py-4">
        <ScrollableCardStrip className="[--stat-gap:1rem] gap-[var(--stat-gap)] px-4 scroll-ps-4 scroll-pe-4 md:px-6 md:scroll-ps-6 md:scroll-pe-6">
          {familyDetail.statCards.map((card) => (
            <StatCard
              key={card.title}
              title={card.title}
              value={card.value}
              icon={card.icon}
              variant={card.variant}
              sensitive={card.sensitive}
              sizingPreset="sales"
            />
          ))}
        </ScrollableCardStrip>
      </section>
      <div className="min-h-0 flex-1">
        <DataTablePage
          tableId="family-detail-members"
          columns={familyDetail.columns}
          data={familyDetail.members}
          isLoading={familyDetail.isMembersLoading}
          isFetching={familyDetail.isMembersFetching}
          tabs={familyDetail.tabs}
          customFilterFn={familyDetail.memberTabFilter}
          action={familyDetail.assignMembersAction}
          rowActions={familyDetail.rowActions}
          labels={familyDetail.tableLabels}
          onRowClick={familyDetail.handleMemberClick}
          onRowHover={familyDetail.handleMemberHover}
          isRowClickable={familyDetail.isMemberRowClickable}
          searchFields={familyDetail.searchFields}
          pageSize={12}
          containerClassName="px-4 md:px-6"
        />
      </div>
      <DeferredLazyRender
        isOpen={familyDetail.isAssignMembersDialogOpen}
        keepMountedAfterOpen
        preloadAfterIdle
        preloadModule={loadFamilyDetailsDialogModule}
        warmMountAfterIdle
      >
        <LazyFamilyDetailsDialog
          isOpen={familyDetail.isAssignMembersDialogOpen}
          familyId={family.id}
          onClose={familyDetail.closeAssignMembersDialog}
        />
      </DeferredLazyRender>
    </div>
  );
}

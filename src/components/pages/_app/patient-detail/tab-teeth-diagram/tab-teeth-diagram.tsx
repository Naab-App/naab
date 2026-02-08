import { CenterPanel } from './center-panel';
import { PriceOverrideDialog } from './price-override-dialog';
import { SidebarCatalog } from './sidebar-catalog';
import { SidebarVisits } from './sidebar-visits';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { useTeethDiagram } from '@/hooks/pages/_app/patient-detail/teeth-diagram';

interface TabTeethDiagramProps {
  patientDetail: PatientDetailHook;
}

export function TabTeethDiagram(props: TabTeethDiagramProps) {
  const diagram = useTeethDiagram(props.patientDetail);

  return (
    <>
      <div className="flex h-full w-full overflow-hidden bg-background-surface">
        <SidebarCatalog diagram={diagram} />
        <div className="flex-1 min-w-0 border-x border-border-default/60 bg-background-default">
          <CenterPanel diagram={diagram} />
        </div>
        <SidebarVisits diagram={diagram} />
      </div>

      {diagram.priceOverrideDialog && (
        <PriceOverrideDialog
          state={diagram.priceOverrideDialog}
          onSave={diagram.setPriceOverride}
          onClose={diagram.closePriceOverrideDialog}
        />
      )}
    </>
  );
}

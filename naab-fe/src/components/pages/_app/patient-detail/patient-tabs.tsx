import { memo } from 'react';
import { Tabs } from '@/components/common/custom-tabs';
import { TabInvoices } from '@/components/pages/_app/patient-detail/tab-invoices';
import { TabPatientInformation } from '@/components/pages/_app/patient-detail/tab-patient-information/tab-patient-information';
import { TabPrescriptions } from '@/components/pages/_app/patient-detail/tab-prescriptions';
import { TabTeethDiagram } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/tab-teeth-diagram';
import { TabVisitHistory } from '@/components/pages/_app/patient-detail/tab-visit-history';
import type { PatientDetailTab } from '@/hooks/pages/_app/patient-detail';
import {
  arePatientTabsPropsEqual,
  type PatientTabsParams
} from '@/hooks/pages/_app/patient-detail/patient-tabs-props-equal';
import { usePatientTabs } from '@/hooks/pages/_app/patient-detail/patient-tabs';
import { cn } from '@/utils/common/cn';

interface PatientTabsProps extends PatientTabsParams {}

interface PatientTabContentProps {
  params: PatientTabsParams;
  activeTab: PatientDetailTab;
  canShowClinicalPanels: boolean;
}

function PatientTabContent(props: PatientTabContentProps) {
  if (props.activeTab === 'teeth-diagram' && props.canShowClinicalPanels) {
    return (
      <TabTeethDiagram
        tabTeethDiagram={props.params.tabTeethDiagram}
        standaloneTreatmentDialog={props.params.standaloneTreatmentDialog}
        onOpenStockDialog={props.params.onOpenStockDialog}
        onPrefetchEquipmentStockDialog={
          props.params.onPrefetchEquipmentStockDialog
        }
      />
    );
  }

  if (props.activeTab === 'visit-history' && props.canShowClinicalPanels) {
    return (
      <TabVisitHistory
        patientDetail={props.params.patientDetail}
        tabVisitHistory={props.params.tabVisitHistory}
      />
    );
  }

  if (props.activeTab === 'invoices') {
    return (
      <TabInvoices patientInvoicesTable={props.params.patientInvoicesTable} />
    );
  }

  if (props.activeTab === 'prescriptions') {
    return (
      <TabPrescriptions prescriptionsTable={props.params.prescriptionsTable} />
    );
  }

  return (
    <TabPatientInformation page={props.params.patientInformationPage} />
  );
}

function PatientTabsComponent(props: PatientTabsProps) {
  const patientTabs = usePatientTabs(props);

  return (
    <div
      className={cn(
        'flex flex-col h-full overflow-hidden',
        !patientTabs.isTeethDiagram && 'px-4'
      )}
    >
      {patientTabs.shouldShowTabSelector && (
        <Tabs
          tabs={patientTabs.tabs}
          activeTab={patientTabs.activeTab}
          onTabChange={patientTabs.handleTabChange}
          showAllTab={false}
          noNegativeMargin={patientTabs.isTeethDiagram}
        />
      )}
      <div className="flex flex-col flex-1 min-h-0">
        <PatientTabContent
          params={props}
          activeTab={patientTabs.activeTab}
          canShowClinicalPanels={patientTabs.canShowClinicalPanels}
        />
      </div>
    </div>
  );
}

export const PatientTabs = memo(PatientTabsComponent, arePatientTabsPropsEqual);

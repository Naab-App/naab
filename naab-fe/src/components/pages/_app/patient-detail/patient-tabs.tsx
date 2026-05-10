import { type ReactNode, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { type Tab, Tabs } from '@/components/common/custom-tabs';
import { TabInvoices } from '@/components/pages/_app/patient-detail/tab-invoices';
import { TabPatientInformation } from '@/components/pages/_app/patient-detail/tab-patient-information/tab-patient-information';
import { TabPrescriptions } from '@/components/pages/_app/patient-detail/tab-prescriptions/tab-prescriptions';
import { TabTeethDiagram } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/tab-teeth-diagram';
import { TabVisitHistory } from '@/components/pages/_app/patient-detail/tab-visit-history';
import type {
  PatientDetailHook,
  PatientDetailTab
} from '@/hooks/pages/_app/patient-detail';
import { canAccessPatientDetailTab } from '@/hooks/pages/_app/patient-detail/patient-detail-permissions';
import type { PatientInvoicesPageHook } from '@/hooks/pages/_app/patient-detail/patient-invoices-page';
import type { PrescriptionsTableHook } from '@/hooks/pages/_app/patient-detail/prescriptions-table';
import type { StandaloneTreatmentDialogHook } from '@/hooks/pages/_app/patient-detail/standalone-treatment-dialog';
import type { TabPatientInformationPageHook } from '@/hooks/pages/_app/patient-detail/tab-patient-information';
import type { TabTeethDiagramHook } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram';
import type { TabVisitHistoryHook } from '@/hooks/pages/_app/patient-detail/tab-visit-history';
import { useUserPreferencesStore } from '@/stores/user-preferences';

interface PatientTabsProps {
  patientDetail: PatientDetailHook;
  patientInformationPage: TabPatientInformationPageHook;
  tabTeethDiagram: TabTeethDiagramHook;
  tabVisitHistory: TabVisitHistoryHook;
  patientInvoicesPage: PatientInvoicesPageHook;
  prescriptionsTable: PrescriptionsTableHook;
  standaloneTreatmentDialog: StandaloneTreatmentDialogHook;
  onOpenStockDialog: () => void;
}

export function PatientTabs(props: PatientTabsProps) {
  const { t } = useTranslation();
  const useVisits = useUserPreferencesStore((s) => s.appearance.useVisits);
  const isTeethDiagram = props.patientDetail.activeTab === 'teeth-diagram';
  const tabs: Tab[] = useMemo(() => {
    const allTabs: Tab[] = [
      {
        label: t('patientDetail.tabs.patientInformation'),
        value: 'patient-information'
      },
      { label: t('patientDetail.tabs.invoices'), value: 'invoices' },
      {
        label: t('patientDetail.tabs.visitHistory'),
        value: 'visit-history'
      },
      {
        label: t('patientDetail.tabs.teethDiagram'),
        value: 'teeth-diagram'
      },
      {
        label: t('patientDetail.tabs.prescriptions'),
        value: 'prescriptions'
      }
    ];

    const access = props.patientDetail.tabAccessRights;
    let filteredTabs = allTabs.filter((tab) =>
      canAccessPatientDetailTab(tab.value as PatientDetailTab, access)
    );

    if (!useVisits) {
      filteredTabs = filteredTabs.filter(
        (tab) => tab.value !== 'visit-history'
      );
    }

    return filteredTabs;
  }, [props.patientDetail.tabAccessRights, t, useVisits]);

  const canShowClinicalPanels =
    useVisits && props.patientDetail.tabAccessRights.canViewClinical;
  const shouldShowTabSelector =
    tabs.length !== 1 || tabs[0]?.value !== 'patient-information';

  const handleTabChange = (value: string) => {
    props.patientDetail.setActiveTab(value as PatientDetailTab);
  };
  const patientInformationTab = (
    <TabPatientInformation page={props.patientInformationPage} />
  );

  const tabContentByValue: Record<PatientDetailTab, ReactNode> = {
    'patient-information': patientInformationTab,
    'teeth-diagram': canShowClinicalPanels ? (
      <TabTeethDiagram
        tabTeethDiagram={props.tabTeethDiagram}
        standaloneTreatmentDialog={props.standaloneTreatmentDialog}
        onOpenStockDialog={props.onOpenStockDialog}
      />
    ) : (
      patientInformationTab
    ),
    'visit-history': canShowClinicalPanels ? (
      <TabVisitHistory
        patientDetail={props.patientDetail}
        tabVisitHistory={props.tabVisitHistory}
      />
    ) : (
      patientInformationTab
    ),
    invoices: <TabInvoices patientInvoicesPage={props.patientInvoicesPage} />,
    prescriptions: (
      <TabPrescriptions prescriptionsTable={props.prescriptionsTable} />
    )
  };

  return (
    <div
      className={
        isTeethDiagram
          ? 'flex flex-col h-full overflow-hidden'
          : 'flex flex-col h-full overflow-hidden px-4'
      }
    >
      {shouldShowTabSelector && (
        <Tabs
          tabs={tabs}
          activeTab={props.patientDetail.activeTab}
          onTabChange={handleTabChange}
          showAllTab={false}
          noNegativeMargin={isTeethDiagram}
        />
      )}
      <div className="flex flex-col flex-1 min-h-0">
        {tabContentByValue[props.patientDetail.activeTab] ??
          patientInformationTab}
      </div>
    </div>
  );
}

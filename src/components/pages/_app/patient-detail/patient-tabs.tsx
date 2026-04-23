import { useMemo } from 'react';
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
    if (!useVisits) {
      return allTabs.filter((tab) => tab.value !== 'visit-history');
    }

    return allTabs;
  }, [t, useVisits]);
  const handleTabChange = (value: string) => {
    props.patientDetail.setActiveTab(value as PatientDetailTab);
  };
  const renderTabContent = () => {
    switch (props.patientDetail.activeTab) {
      case 'patient-information':
        return <TabPatientInformation page={props.patientInformationPage} />;
      case 'teeth-diagram':
        return (
          <TabTeethDiagram
            tabTeethDiagram={props.tabTeethDiagram}
            standaloneTreatmentDialog={props.standaloneTreatmentDialog}
            onOpenStockDialog={props.onOpenStockDialog}
          />
        );
      case 'visit-history':
        if (!useVisits) {
          return <TabPatientInformation page={props.patientInformationPage} />;
        }

        return (
          <TabVisitHistory
            patientDetail={props.patientDetail}
            tabVisitHistory={props.tabVisitHistory}
          />
        );
      case 'invoices':
        return <TabInvoices patientInvoicesPage={props.patientInvoicesPage} />;
      case 'prescriptions':
        return (
          <TabPrescriptions prescriptionsTable={props.prescriptionsTable} />
        );
      default:
        return <TabPatientInformation page={props.patientInformationPage} />;
    }
  };

  return (
    <div
      className={
        isTeethDiagram
          ? 'flex flex-col h-full overflow-hidden'
          : 'flex flex-col h-full overflow-hidden px-4'
      }
    >
      <Tabs
        tabs={tabs}
        activeTab={props.patientDetail.activeTab}
        onTabChange={handleTabChange}
        showAllTab={false}
        noNegativeMargin={isTeethDiagram}
      />
      <div className="flex flex-col flex-1 min-h-0">{renderTabContent()}</div>
    </div>
  );
}

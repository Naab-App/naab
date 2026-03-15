import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { type Tab, Tabs } from '@/components/common/custom-tabs';
import {
  PatientInformationSkeleton,
  PatientTeethDiagramSkeleton,
  PatientVisitHistorySkeleton
} from '@/components/pages/_app/patient-detail/patient-detail-skeletons';
import { TabInvoices } from '@/components/pages/_app/patient-detail/tab-invoices';
import { TabPatientInformation } from '@/components/pages/_app/patient-detail/tab-patient-information/tab-patient-information';
import { TabPrescriptions } from '@/components/pages/_app/patient-detail/tab-prescriptions/tab-prescriptions';
import { TabTeethDiagram } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/tab-teeth-diagram';
import { TabVisitHistory } from '@/components/pages/_app/patient-detail/tab-visit-history';
import type {
  PatientDetailHook,
  PatientDetailTab
} from '@/hooks/pages/_app/patient-detail';
import { useUserPreferencesStore } from '@/stores/user-preferences';

interface PatientTabsProps {
  patientDetail: PatientDetailHook;
  showInitialSkeleton?: boolean;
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
    if (props.showInitialSkeleton) {
      switch (props.patientDetail.activeTab) {
        case 'patient-information':
          return <PatientInformationSkeleton />;
        case 'teeth-diagram':
          return <PatientTeethDiagramSkeleton />;
        case 'visit-history':
          return <PatientVisitHistorySkeleton />;
        case 'invoices':
          return (
            <TabInvoices
              patientDetail={props.patientDetail}
              showInitialSkeleton
            />
          );
        case 'prescriptions':
          return (
            <TabPrescriptions
              patientDetail={props.patientDetail}
              showInitialSkeleton
            />
          );
        default:
          return <PatientInformationSkeleton />;
      }
    }

    switch (props.patientDetail.activeTab) {
      case 'patient-information':
        return <TabPatientInformation patientDetail={props.patientDetail} />;
      case 'teeth-diagram':
        return <TabTeethDiagram patientDetail={props.patientDetail} />;
      case 'visit-history':
        if (!useVisits) {
          return <TabPatientInformation patientDetail={props.patientDetail} />;
        }

        return <TabVisitHistory patientDetail={props.patientDetail} />;
      case 'invoices':
        return <TabInvoices patientDetail={props.patientDetail} />;
      case 'prescriptions':
        return <TabPrescriptions patientDetail={props.patientDetail} />;
      default:
        return <TabPatientInformation patientDetail={props.patientDetail} />;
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
        onTabPrefetch={props.patientDetail.prefetchTab}
        showAllTab={false}
        noNegativeMargin={isTeethDiagram}
      />
      <div className="flex flex-col flex-1 min-h-0">{renderTabContent()}</div>
    </div>
  );
}

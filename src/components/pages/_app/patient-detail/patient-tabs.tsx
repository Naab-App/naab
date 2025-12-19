import { useTranslation } from 'react-i18next';

import { Tabs, type Tab } from '@/components/common/tabs';
import type { PatientDetailHook, PatientDetailTab } from '@/hooks/pages/_app/patient-detail';
import { TabPatientInformation } from './tab-patient-information';
import { TabAppointmentHistory } from './tab-appointment-history';
import { TabNextTreatment } from './tab-next-treatment';
import { TabMedicalRecord } from './tab-medical-record';

interface PatientTabsProps {
  patientDetail: PatientDetailHook;
}

interface PatientTabsComponentProps {
  props: PatientTabsProps;
}

export function PatientTabs(props: PatientTabsComponentProps) {
  const tabsProps = props.props;
  const { t } = useTranslation();

  const tabs: Tab[] = [
    { label: t('patientDetail.tabs.patientInformation'), value: 'patient-information' },
    { label: t('patientDetail.tabs.appointmentHistory'), value: 'appointment-history' },
    { label: t('patientDetail.tabs.nextTreatment'), value: 'next-treatment' },
    { label: t('patientDetail.tabs.medicalRecord'), value: 'medical-record' }
  ];

  const handleTabChange = (value: string) => {
    tabsProps.patientDetail.setActiveTab(value as PatientDetailTab);
  };

  const commonTabsProps = {
    tabs,
    activeTab: tabsProps.patientDetail.activeTab,
    onTabChange: handleTabChange,
    showAllTab: false
  };

  const renderTabContent = () => {
    switch (tabsProps.patientDetail.activeTab) {
      case 'patient-information':
        return <TabPatientInformation props={{ patientDetail: tabsProps.patientDetail }} />;
      case 'appointment-history':
        return <TabAppointmentHistory props={{ patientDetail: tabsProps.patientDetail }} />;
      case 'next-treatment':
        return <TabNextTreatment props={{ patientDetail: tabsProps.patientDetail }} />;
      case 'medical-record':
        return <TabMedicalRecord props={{ patientDetail: tabsProps.patientDetail }} />;
      default:
        return <TabPatientInformation props={{ patientDetail: tabsProps.patientDetail }} />;
    }
  };

  return (
    <div className="flex flex-col">
      <Tabs props={commonTabsProps} />
      <div className="p-6">
        {renderTabContent()}
      </div>
    </div>
  );
}

